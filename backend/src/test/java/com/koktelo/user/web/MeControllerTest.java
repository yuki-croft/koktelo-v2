package com.koktelo.user.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.ProfileService;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@WebMvcTest(MeController.class)
@WebSecurityTestSupport
@Import(ProfileService.class)
class MeControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private AccessTokenIssuer tokens;

    @MockitoBean
    private UserRepository users;

    @Test
    void marketingConsentCanBeWithdrawnAndGrantedAgain() throws Exception {
        var user = TestUsers.activeMember(users, 7L);
        user.agreeTerms("2026-12-04", true, Instant.parse("2026-12-04T00:00:00Z"));
        String token = tokens.issue(user);

        update(token, "{\"agreed\":false}").andExpect(status().isOk())
                .andExpect(jsonPath("$.marketingAgreed").value(false));
        update(token, "{\"agreed\":true}").andExpect(status().isOk())
                .andExpect(jsonPath("$.marketingAgreed").value(true));
    }

    @Test
    void marketingChangeRequiresLogin() throws Exception {
        mvc.perform(patch("/api/v1/me/marketing").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"agreed\":true}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void marketingChangeRequiresAgreed() throws Exception {
        var user = TestUsers.activeMember(users, 7L);
        update(tokens.issue(user), "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("agreed"));
    }

    private ResultActions update(String token, String body) throws Exception {
        return mvc.perform(patch("/api/v1/me/marketing").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
