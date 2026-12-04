package com.koktelo.media.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.media.service.MediaService;
import com.koktelo.media.service.MediaService.MediaContent;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** POST /uploads(JWT, multipart image) · GET /media/:id(공개, 바이트 · 형식 · 캐시 헤더, 404). */
@WebMvcTest(MediaController.class)
@WebSecurityTestSupport
class MediaControllerTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private MediaService mediaService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L);
    }

    @Test
    void uploadRequiresLoginAndReturnsMediaId() throws Exception {
        MockMultipartFile image = new MockMultipartFile("image", "a.png", "image/png", PNG);
        given(mediaService.upload(eq(7L), any())).willReturn(41L);

        mockMvc.perform(multipart("/api/v1/uploads").file(image)).andExpect(status().isUnauthorized());
        mockMvc.perform(multipart("/api/v1/uploads").file(image).header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mediaId").value("41"));
    }

    @Test
    void invalidImageIs400() throws Exception {
        MockMultipartFile fake = new MockMultipartFile("image", "a.png", "image/png", "GIF89a".getBytes());
        given(mediaService.upload(eq(7L), any())).willThrow(new ApiException(ErrorCode.MEDIA_INVALID));

        mockMvc.perform(multipart("/api/v1/uploads").file(fake).header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MEDIA_INVALID"));
    }

    @Test
    void publicImageServedWithoutLogin() throws Exception {
        given(mediaService.load(6L)).willReturn(new MediaContent(PNG, "image/png"));
        given(mediaService.load(5L)).willThrow(new ApiException(ErrorCode.MEDIA_NOT_FOUND));

        mockMvc.perform(get("/api/v1/media/6"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "image/png"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=300, public"))
                .andExpect(content().bytes(PNG));
        mockMvc.perform(get("/api/v1/media/5")).andExpect(status().isNotFound());
    }
}
