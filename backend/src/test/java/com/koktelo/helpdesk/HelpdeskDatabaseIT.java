package com.koktelo.helpdesk;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.auth.service.AuthService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.helpdesk.ai.TicketReplyWriter;
import com.koktelo.helpdesk.repository.TicketAiStore;
import com.koktelo.helpdesk.service.AdminSupportService;
import com.koktelo.helpdesk.service.SupportStatsService;
import com.koktelo.helpdesk.service.ChatService;
import com.koktelo.helpdesk.ai.OpinionResult;
import com.koktelo.helpdesk.ai.OpinionWriter;
import com.koktelo.helpdesk.repository.OpinionStore;
import com.koktelo.helpdesk.service.SupportTicketService;
import com.koktelo.notification.service.NotificationService;
import com.koktelo.user.domain.User;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * 실제 SQL로 문의 접수 → 선점(임대) → AI 답변 저장 · 알림 → 상세를 확인한다. EXAONE은 부르지 않는다
 * (테스트 설정에서 작업자가 꺼져 있고, 답변 저장은 TicketReplyWriter를 직접 호출한다).
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class HelpdeskDatabaseIT {

    private static final Duration LEASE = Duration.ofMinutes(2);

    @Autowired
    private AuthService authService;

    @Autowired
    private SupportTicketService ticketService;

    @Autowired
    private TicketAiStore aiStore;

    @Autowired
    private TicketReplyWriter writer;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AdminSupportService adminSupportService;

    @Autowired
    private OpinionStore opinionStore;

    @Autowired
    private OpinionWriter opinionWriter;

    @Autowired
    private SupportStatsService statsService;

    @Autowired
    private ChatService chatService;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void ticketAutoReplyLifecycle() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User author = authService.signup("hd-" + suffix + "@example.com", "hd_" + suffix, "secret123");
        User other = authService.signup("ho-" + suffix + "@example.com", "ho_" + suffix, "secret123");
        Long ticketId = ticketService.create(author.getId(), "로그인 문의", "비밀번호를 잊었어요");

        assertThat(ticketService.detail(ticketId, author.getId()).aiReplyState()).isEqualTo("pending");
        assertThat(ticketService.list(author.getId(), 0, 20).totalElements()).isEqualTo(1);
        assertThatThrownBy(() -> ticketService.detail(ticketId, other.getId())).isInstanceOf(ApiException.class);

        Instant now = Instant.now();
        var claim = aiStore.claim(ticketId, now, LEASE, 3).orElseThrow();
        assertThat(aiStore.claim(ticketId, now, LEASE, 3)).isEmpty();
        writer.complete(claim, "재설정 메일을 보내 보세요.", now);
        writer.complete(claim, "중복 답변", now);

        var detail = ticketService.detail(ticketId, author.getId());
        assertThat(detail.aiReplyState()).isEqualTo("complete");
        assertThat(detail.comments()).singleElement()
                .satisfies(c -> assertThat(c.body()).isEqualTo("재설정 메일을 보내 보세요."));
        var notes = notificationService.list(author.getId(), 0, 20);
        assertThat(notes.totalElements()).isEqualTo(1);
        assertThat(notes.items().get(0).targetPath()).isEqualTo("/support/" + ticketId);
    }

    @Test
    void staffReplyNotifiesAndStateCanReopen() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User author = authService.signup("ha-" + suffix + "@example.com", "ha_" + suffix, "secret123");
        User staff = authService.signup("hs-" + suffix + "@example.com", "hs_" + suffix, "secret123");
        Long ticketId = ticketService.create(author.getId(), "환불 문의", "결제가 두 번 됐어요");

        assertThat(adminSupportService.list("open", new KstDateRange(null, null), 0, 100).items())
                .anySatisfy(t -> assertThat(t.id()).isEqualTo(String.valueOf(ticketId)));
        adminSupportService.reply(staff.getId(), ticketId, "확인 후 처리할게요.");
        adminSupportService.changeState(ticketId, "resolved");
        adminSupportService.changeState(ticketId, "open");

        var detail = ticketService.detail(ticketId, author.getId());
        assertThat(detail.state()).isEqualTo("open");
        assertThat(detail.aiReplyState()).isEqualTo("pending");
        assertThat(detail.comments()).singleElement().satisfies(c -> assertThat(c.source()).isEqualTo("staff"));
        assertThat(notificationService.list(author.getId(), 0, 20).items().get(0).description())
                .isEqualTo("운영팀이 '환불 문의' 문의에 답변했어요.");
    }

    @Test
    void groupingFeedsStatisticsAndEvidence() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User author = authService.signup("hg-" + suffix + "@example.com", "hg_" + suffix, "secret123");
        Long first = ticketService.create(author.getId(), "앱 오류 " + suffix, "튕겨요");
        Long second = ticketService.create(author.getId(), "앱 멈춤 " + suffix, "멈춰요");
        Instant now = Instant.now();
        long unclassifiedBefore = statsService.statistics(new KstDateRange(null, null)).unclassifiedCount();

        String title = "앱 안정성 " + suffix;
        opinionWriter.apply(new OpinionResult(java.util.List.of(
                new OpinionResult.Assignment(first, java.util.Set.of(), java.util.List.of(
                        new OpinionResult.NewGroup(title, "앱이 꺼진다는 의견"))),
                new OpinionResult.Assignment(second, java.util.Set.of(), java.util.List.of(
                        new OpinionResult.NewGroup(title, "중복 제목"))))), now);

        var stats = statsService.statistics(new KstDateRange(null, null));
        var group = stats.groups().stream().filter(g -> g.title().equals(title)).findFirst().orElseThrow();
        assertThat(group.ticketCount()).isEqualTo(2);
        assertThat(stats.unclassifiedCount()).isEqualTo(unclassifiedBefore - 2);
        assertThat(statsService.groupTickets(Long.valueOf(group.id()), new KstDateRange(null, null), 0, 20).items())
                .extracting(t -> t.id()).containsExactly(String.valueOf(second), String.valueOf(first));
        assertThat(opinionStore.groupsForPrompt(1000)).anySatisfy(g -> assertThat(g.title()).isEqualTo(title));
    }

    @Test
    void chatTurnsThenEscalationCreatesTicketAndLocksChat() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User user = authService.signup("hc-" + suffix + "@example.com", "hc_" + suffix, "secret123");
        Long chatId = chatService.create(user.getId());
        assertThat(chatService.list(user.getId(), 0, 20).totalElements()).isZero();

        chatService.saveTurn(user.getId(), chatId, "결제가 두 번 됐어요", "운영팀 확인이 필요해요.", null);
        assertThat(chatService.list(user.getId(), 0, 20).items()).singleElement()
                .satisfies(c -> assertThat(c.title()).isEqualTo("결제가 두 번 됐어요"));

        Long ticketId = chatService.escalate(user.getId(), chatId);
        var ticket = ticketService.detail(ticketId, user.getId());
        assertThat(ticket.aiReplyState()).isEqualTo("complete");
        assertThat(ticket.body()).isEqualTo("사용자: 결제가 두 번 됐어요\n\nAI 상담사: 운영팀 확인이 필요해요.");
        assertThat(chatService.detail(user.getId(), chatId).ticketId()).isEqualTo(String.valueOf(ticketId));
        assertThatThrownBy(() -> chatService.historyForNewQuestion(user.getId(), chatId))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void sameRequestIdSavesOnce() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User user = authService.signup("turn-" + suffix + "@example.test", "turn_" + suffix, "secret123");
        Long chatId = chatService.create(user.getId());
        UUID requestId = UUID.randomUUID();

        var saved = chatService.saveTurn(user.getId(), chatId, "첫 질문", "첫 답", requestId);
        assertThatThrownBy(() -> chatService.saveTurn(user.getId(), chatId, "첫 질문", "중복 답", requestId))
                .isInstanceOf(DuplicateKeyException.class);

        assertThat(chatService.findSavedTurn(user.getId(), chatId, requestId)).contains(saved);
        assertThat(chatService.detail(user.getId(), chatId).messages()).satisfiesExactly(
                question -> assertThat(question.role()).isEqualTo("user"),
                answer -> {
                    assertThat(answer.role()).isEqualTo("assistant");
                    assertThat(answer.content()).isEqualTo("첫 답");
                });
    }
}
