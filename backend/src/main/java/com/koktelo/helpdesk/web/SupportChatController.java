package com.koktelo.helpdesk.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageQuery;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.IdResponse;
import com.koktelo.helpdesk.dto.ChatDtos.ChatDetail;
import com.koktelo.helpdesk.dto.ChatDtos.ChatMessageInput;
import com.koktelo.helpdesk.dto.ChatDtos.ChatSummary;
import com.koktelo.helpdesk.dto.ChatDtos.EscalationResponse;
import com.koktelo.helpdesk.service.ChatService;
import com.koktelo.helpdesk.service.ChatStreamService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * AI 채팅 상담 /support/chats(JWT, 작성자 본인만, 1-Pager 014). 메시지 전송은 text/event-stream으로 답한다.
 * produces를 고정하지 않아, 스트림을 열기 전 오류(400 · 404 · 409)는 일반 problem+json으로 나간다.
 */
@RestController
@RequestMapping("/api/v1/support/chats")
public class SupportChatController {

    private final ChatService chatService;
    private final ChatStreamService streamService;

    public SupportChatController(ChatService chatService, ChatStreamService streamService) {
        this.chatService = chatService;
        this.streamService = streamService;
    }

    @GetMapping
    public PageResponse<ChatSummary> list(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @ModelAttribute PageQuery query) {
        return chatService.list(user.getId(), query.pageOrDefault(), query.sizeOrDefault());
    }

    @PostMapping
    public ResponseEntity<IdResponse> create(@AuthenticationPrincipal AuthenticatedUser user) {
        Long id = chatService.create(user.getId());
        return ResponseEntity.created(URI.create("/api/v1/support/chats/" + id))
                .body(new IdResponse(String.valueOf(id)));
    }

    @GetMapping("/{id}")
    public ChatDetail detail(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return chatService.detail(user.getId(), id);
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<SseEmitter> send(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id,
            @Valid @RequestBody ChatMessageInput input) {
        return ResponseEntity.ok()
                .header("X-Accel-Buffering", "no")
                .body(streamService.start(user.getId(), id, input.content(), input.requestId()));
    }

    @PostMapping("/{id}/escalate")
    public ResponseEntity<EscalationResponse> escalate(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        Long ticketId = chatService.escalate(user.getId(), id);
        return ResponseEntity.created(URI.create("/api/v1/support/tickets/" + ticketId))
                .body(new EscalationResponse(String.valueOf(ticketId)));
    }
}
