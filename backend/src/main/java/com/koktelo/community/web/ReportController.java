package com.koktelo.community.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.community.dto.CommunityResponses.IdResponse;
import com.koktelo.community.dto.ReportInput;
import com.koktelo.community.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 POST /reports(JWT). 신고를 다시 읽는 공개 경로는 없으므로 Location 없이 201 + { id }다. */
@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping
    public ResponseEntity<IdResponse> report(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody ReportInput input) {
        Long id = reportService.report(user.getId(), input.postIdValue(), input.reason());
        return ResponseEntity.status(HttpStatus.CREATED).body(new IdResponse(String.valueOf(id)));
    }
}
