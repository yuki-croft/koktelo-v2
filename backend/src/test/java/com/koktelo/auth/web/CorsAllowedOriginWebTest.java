package com.koktelo.auth.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.ProfileService;
import com.koktelo.user.web.MeController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** SOP/CORS 시연: 허용한 출처의 프리플라이트만 CORS 헤더를 받는다. Bearer 헤더(Authorization)를 허용한다. */
@WebMvcTest(value = MeController.class, properties = "koktelo.cors.allowed-origins=http://localhost:3100")
@WebSecurityTestSupport
class CorsAllowedOriginWebTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ProfileService profileService;

    @Test
    void allowedOriginPreflightGetsCorsHeaders() throws Exception {
        mockMvc.perform(options("/api/v1/cocktails")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3100")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Content-Type, Authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:3100"))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
    }

    @Test
    void otherOriginIsRejected() throws Exception {
        mockMvc.perform(options("/api/v1/cocktails")
                        .header(HttpHeaders.ORIGIN, "http://evil.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }
}
