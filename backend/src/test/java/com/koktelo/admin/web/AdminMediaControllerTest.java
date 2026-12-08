package com.koktelo.admin.web;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.media.MediaService;
import com.koktelo.media.PhotoStorage.StoredPhoto;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.io.ByteArrayInputStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AdminMediaController.class)
@WebSecurityTestSupport
class AdminMediaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer tokens;

    @MockitoBean
    private UserRepository users;

    @MockitoBean
    private MediaService media;

    @Test
    void adminCanReadHiddenPhotoWithoutCaching() throws Exception {
        TestUsers.active(users, 8L, UserRole.ADMIN);
        byte[] bytes = {1, 2, 3};
        given(media.openForAdmin(19L)).willReturn(new MediaService.Opened(
                new StoredPhoto(new ByteArrayInputStream(bytes), bytes.length), "image/png"));

        mockMvc.perform(get("/api/v1/admin/media/19").header(HttpHeaders.AUTHORIZATION, "Bearer " + tokens.issue(8L, 0)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(bytes));
    }

    @Test
    void memberCannotReadAdminPhoto() throws Exception {
        TestUsers.active(users, 7L, UserRole.MEMBER);
        mockMvc.perform(get("/api/v1/admin/media/19").header(HttpHeaders.AUTHORIZATION, "Bearer " + tokens.issue(7L, 0)))
                .andExpect(status().isForbidden());
        verifyNoInteractions(media);
    }
}
