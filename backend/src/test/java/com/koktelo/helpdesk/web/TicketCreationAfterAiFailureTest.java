package com.koktelo.helpdesk.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.admin.web.AdminSupportController;
import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.helpdesk.ai.AiProperties;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneClient;
import com.koktelo.helpdesk.ai.TicketCreatedEvent;
import com.koktelo.helpdesk.ai.TicketReplyWorker;
import com.koktelo.helpdesk.ai.TicketReplyWriter;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.repository.AdminTicketStore;
import com.koktelo.helpdesk.repository.TicketAiStore;
import com.koktelo.helpdesk.repository.TicketStore;
import com.koktelo.helpdesk.service.AdminSupportService;
import com.koktelo.helpdesk.service.SupportTicketService;
import com.koktelo.notification.repository.NotificationStore;
import com.koktelo.support.TestUsers;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class TicketCreationAfterAiFailureTest {

    @Test
    void directTicketIsCreatedAndListedWhenAutomaticReplyFails() throws Exception {
        var clock = Clock.fixed(Instant.parse("2026-12-08T00:00:00Z"), ZoneOffset.UTC);
        var store = mock(TicketStore.class);
        var adminStore = mock(AdminTicketStore.class);
        var aiStore = mock(TicketAiStore.class);
        var writer = mock(TicketReplyWriter.class);
        var exaone = mock(ExaoneClient.class);
        var properties = new AiProperties(null, null, null, null, null, 3, null, true);
        var worker = new TicketReplyWorker(aiStore, writer, exaone, properties, clock);
        var tickets = new ArrayList<TicketSummary>();
        String title = "직접 문의";
        String body = "운영팀에 문의해요.";
        given(store.create(7L, title, body)).willAnswer(call -> {
            tickets.add(new TicketSummary("12", title, "open", "pending", clock.instant().toString()));
            return 12L;
        });
        given(aiStore.claim(eq(12L), eq(clock.instant()), any(), anyInt()))
                .willReturn(Optional.of(new TicketAiStore.Claim(12L, 7L, title, body, 1)));
        given(exaone.reply(title, body)).willThrow(new AiReplyException("exaone_unavailable", false));
        given(adminStore.count(null, null, null)).willAnswer(call -> (long) tickets.size());
        given(adminStore.page(null, null, null, 0, 20)).willAnswer(call -> List.copyOf(tickets));
        var support = new SupportTicketService(store, event -> {
            assertThat(tickets).hasSize(1);
            worker.onTicketCreated((TicketCreatedEvent) event);
        });
        var admin = new AdminSupportService(store, adminStore, mock(NotificationStore.class), clock);
        var mvc = MockMvcBuilders.standaloneSetup(new SupportTicketController(support), new AdminSupportController(admin))
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .build();
        var user = TestUsers.activeMember(mock(UserRepository.class), 7L);
        var principal = AuthenticatedUser.from(user, clock.instant());
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null,
                principal.getAuthorities()));
        SecurityContextHolder.setContext(context);
        try {
            mvc.perform(post("/api/v1/support/tickets").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"title\":\"" + title + "\",\"body\":\"" + body + "\"}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id").value("12"));
            verify(exaone).reply(title, body);
            verify(writer).fail(12L, clock.instant());
            mvc.perform(get("/api/v1/admin/support/tickets"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[0].id").value("12"));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
