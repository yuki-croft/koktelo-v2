package com.koktelo.user.web;

import com.koktelo.auth.dto.AuthRequests;
import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.user.dto.MeResponse;
import com.koktelo.user.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 본인 계정 API(JWT). 즐겨찾기 · 내 글 · 알림은 각 기능에서 추가한다. */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {

    private final ProfileService profileService;

    public MeController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @PatchMapping("/profile")
    public MeResponse updateProfile(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody AuthRequests.ProfileUpdate body) {
        return profileService.changeNickname(user.getId(), body.nickname());
    }

    @PatchMapping("/marketing")
    public MeResponse updateMarketing(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody AuthRequests.MarketingUpdate body) {
        return profileService.changeMarketing(user.getId(), body.agreed());
    }
}
