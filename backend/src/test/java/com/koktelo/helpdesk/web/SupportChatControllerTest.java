package com.koktelo.helpdesk.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.dto.ChatDtos.ChatDetail;
import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import com.koktelo.helpdesk.dto.ChatDtos.ChatSummary;
import com.koktelo.helpdesk.service.ChatService;
import com.koktelo.helpdesk.service.ChatStreamService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** /support/chats HTTP 계약: JWT, 생성 · 목록 · 상세 모양, 메시지 검증, 스트림 전 409, SSE 형식, 운영팀 넘기기. */
@WebMvcTest(SupportChatController.class)
@WebSecurityTestSupport
class SupportChatControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ChatService chatService;

    @MockitoBean
    private ChatStreamService streamService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void requiresLogin() throws Exception {
        mockMvc.perform(get("/api/v1/support/chats")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/support/chats/3/messages").contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"hi\"}")).andExpect(status().isUnauthorized());
    }

    @Test
    void createListAndDetailShapes() throws Exception {
        given(chatService.create(7L)).willReturn(3L);
        given(chatService.list(7L, 0, 20)).willReturn(new PageResponse<>(List.of(new ChatSummary("3", "비밀번호 문의",
                null, "재설정 메일을…", "2026-12-04T01:00:00Z")), 0, 20, 1, 1));
        given(chatService.detail(7L, 3L)).willReturn(new ChatDetail("3", "비밀번호 문의", "12", List.of(
                new ChatMessage("10", "user", "비밀번호를 잊었어요", "2026-12-04T01:00:00Z"),
                new ChatMessage("11", "assistant", "재설정 메일을 보내 보세요.", "2026-12-04T01:00:00.001Z"))));

        mockMvc.perform(post("/api/v1/support/chats").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("3"));
        mockMvc.perform(get("/api/v1/support/chats").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(jsonPath("$.items[0].lastMessage").value("재설정 메일을…"))
                .andExpect(jsonPath("$.items[0].ticketId").hasJsonPath());
        mockMvc.perform(get("/api/v1/support/chats/3").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(jsonPath("$.ticketId").value("12"))
                .andExpect(jsonPath("$.messages[1].role").value("assistant"));
    }

    @Test
    void messageIsValidatedBeforeStreaming() throws Exception {
        send("{\"content\":\"   \"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("content"));
        send("{\"content\":\"" + "가".repeat(2001) + "\"}").andExpect(status().isBadRequest());
        send("{\"content\":\"질문\",\"requestId\":\"invalid\"}").andExpect(status().isBadRequest());
        verify(streamService, never()).start(anyLong(), anyLong(), anyString(), any());
    }

    @Test
    void busyOrEscalatedChatIsJsonErrorNotStream() throws Exception {
        given(streamService.start(7L, 3L, "안녕", null)).willThrow(new ApiException(ErrorCode.CHAT_BUSY));

        send("{\"content\":\" 안녕 \"}")
                .andExpect(status().isConflict())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, startsWith("application/problem+json")))
                .andExpect(jsonPath("$.code").value("CHAT_BUSY"));
    }

    @Test
    void streamsServerSentEvents() throws Exception {
        SseEmitter emitter = new SseEmitter(5_000L);
        emitter.send(SseEmitter.event().name("thinking").data(Map.of(), MediaType.APPLICATION_JSON));
        emitter.send(SseEmitter.event().name("delta").data(Map.of("text", "안녕하세요"), MediaType.APPLICATION_JSON));
        emitter.send(SseEmitter.event().name("done").data(Map.of("messageId", "11"), MediaType.APPLICATION_JSON));
        emitter.complete();
        given(streamService.start(7L, 3L, "안녕", null)).willReturn(emitter);

        MvcResult started = send("{\"content\":\"안녕\"}").andExpect(request().asyncStarted()).andReturn();

        String body = mockMvc.perform(asyncDispatch(started))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, startsWith("text/event-stream")))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        assertThat(body).contains("event:thinking", "event:delta\ndata:{\"text\":\"안녕하세요\"}", "event:done");
        assertThat(body.indexOf("event:thinking")).isLessThan(body.indexOf("event:delta"));
    }

    @Test
    void escalationReturnsTicketId() throws Exception {
        given(chatService.escalate(7L, 3L)).willReturn(12L);
        given(chatService.escalate(7L, 4L)).willThrow(new ApiException(ErrorCode.CHAT_EMPTY));

        mockMvc.perform(post("/api/v1/support/chats/3/escalate").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ticketId").value("12"));
        mockMvc.perform(post("/api/v1/support/chats/4/escalate").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CHAT_EMPTY"));
    }

    private ResultActions send(String json) throws Exception {
        return mockMvc.perform(post("/api/v1/support/chats/3/messages").header(HttpHeaders.AUTHORIZATION, bearer)
                .accept(MediaType.TEXT_EVENT_STREAM, MediaType.APPLICATION_JSON, MediaType.APPLICATION_PROBLEM_JSON)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
