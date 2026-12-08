package com.koktelo.admin.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageDefaults;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.BoardResponse;
import com.koktelo.community.dto.ModerationDtos;
import com.koktelo.community.dto.ModerationDtos.AdminReport;
import com.koktelo.community.dto.ModerationDtos.AdminReportDetail;
import com.koktelo.community.dto.ModerationDtos.BoardCreateInput;
import com.koktelo.community.dto.ModerationDtos.BoardInput;
import com.koktelo.community.dto.ModerationDtos.HiddenInput;
import com.koktelo.community.dto.ModerationDtos.ManagedPost;
import com.koktelo.community.dto.ModerationDtos.ReportStateInput;
import com.koktelo.community.service.BoardAdminService;
import com.koktelo.community.service.CommunityModerationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 /admin/posts · /admin/reports · /admin/boards. 관리자 권한은 SecurityConfig 경로 규칙이 판정한다(1-Pager 010 A1). */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminCommunityController {

    private final CommunityModerationService moderationService;
    private final BoardAdminService boardService;

    public AdminCommunityController(CommunityModerationService moderationService, BoardAdminService boardService) {
        this.moderationService = moderationService;
        this.boardService = boardService;
    }

    @GetMapping("/posts")
    public PageResponse<ManagedPost> posts(@Valid @ModelAttribute AdminQuery query) {
        return moderationService.posts(query.q(), query.pageOrDefault(), query.sizeOrDefault());
    }

    @PatchMapping("/posts/{id}")
    public ResponseEntity<Void> hide(@PathVariable Long id, @Valid @RequestBody HiddenInput input) {
        moderationService.setHidden(id, input.hidden());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports")
    public PageResponse<AdminReport> reports(@Valid @ModelAttribute AdminQuery query) {
        return moderationService.reports(query.stateOrNull(), query.pageOrDefault(), query.sizeOrDefault());
    }

    @GetMapping("/reports/{id}")
    public AdminReportDetail reportDetail(@PathVariable Long id) {
        return moderationService.reportDetail(id);
    }

    @PatchMapping("/reports/{id}")
    public ResponseEntity<Void> changeReport(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable Long id,
            @Valid @RequestBody ReportStateInput input) {
        moderationService.changeReportState(admin.getId(), id, input.state());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/boards")
    public List<BoardResponse> boards() {
        return boardService.boards();
    }

    @PostMapping("/boards")
    public ResponseEntity<BoardResponse> createBoard(@Valid @RequestBody BoardCreateInput input) {
        BoardResponse created = boardService.create(input);
        return ResponseEntity.created(URI.create("/api/v1/admin/boards/" + created.key())).body(created);
    }

    @PatchMapping("/boards/{key}")
    public ResponseEntity<Void> updateBoard(@PathVariable String key, @Valid @RequestBody BoardInput input) {
        boardService.update(key, input.name(), input.description(), input.enabled());
        return ResponseEntity.noContent().build();
    }

    /** 관리자 목록 공통 쿼리: q(검색어) · state(신고 상태) · page · size. 빈 문자열 state는 전체다. */
    public record AdminQuery(
            @Size(max = 100, message = "검색어는 100자 이하로 입력해 주세요.")
            String q,
            @Pattern(regexp = "|" + ModerationDtos.REPORT_STATES, message = "알 수 없는 신고 상태예요.")
            String state,
            @Min(value = 0, message = "page는 0 이상이어야 해요.")
            Integer page,
            @Min(value = 1, message = "size는 1 이상이어야 해요.")
            @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
            Integer size) {

        String stateOrNull() {
            return state == null || state.isBlank() ? null : state;
        }

        int pageOrDefault() {
            return page == null ? 0 : page;
        }

        int sizeOrDefault() {
            return size == null ? PageDefaults.SIZE : size;
        }
    }
}
