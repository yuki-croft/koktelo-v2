package com.koktelo.auth.web;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.auth.service.PasswordResetProperties;
import com.koktelo.auth.service.PasswordResetRequestService;
import com.koktelo.auth.service.PasswordResetService;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class PasswordResetControllerTest {

    @Test
    void registeredAndUnknownEmailBothReturnNoContent() throws Exception {
        var users = mock(UserRepository.class);
        var tokens = mock(PasswordResetTokenRepository.class);
        var events = mock(ApplicationEventPublisher.class);
        var clock = Clock.fixed(Instant.parse("2026-12-08T00:00:00Z"), ZoneOffset.UTC);
        given(users.findByEmailForUpdate("member@example.test")).willReturn(Optional.of(
                User.register("member@example.test", "fixture-hash", "회원", UserRole.MEMBER, clock.instant())));
        given(users.findByEmailForUpdate("unknown@example.test")).willReturn(Optional.empty());
        var requests = new PasswordResetRequestService(users, tokens, events,
                new PasswordResetProperties(null, null, false, "", false), clock);
        var reset = mock(PasswordResetService.class);
        var mvc = MockMvcBuilders.standaloneSetup(new PasswordResetController(requests, reset)).build();

        for (String email : new String[] {"member@example.test", "unknown@example.test"}) {
            mvc.perform(post("/api/v1/auth/password-reset-requests").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + email + "\"}"))
                    .andExpect(status().isNoContent())
                    .andExpect(content().string(""));
        }
        verifyNoInteractions(reset);
    }
}
