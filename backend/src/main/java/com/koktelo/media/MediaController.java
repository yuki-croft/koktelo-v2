package com.koktelo.media;

import com.koktelo.auth.security.AuthenticatedUser;
import java.time.Duration;
import java.util.Map;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * 사진 API(1-Pager 020). 업로드는 로그인 필요, 조회는 공개(숨김 · 삭제 글의 사진 제외).
 * 조회는 GridFS 조각을 그대로 흘려 보낸다(스트리밍). 같은 ID의 내용은 바뀌지 않으므로 하루 동안 캐시한다.
 */
@RestController
@RequestMapping("/api/v1")
public class MediaController {

    static final Duration CACHE = Duration.ofDays(1);

    private final MediaService media;

    public MediaController(MediaService media) {
        this.media = media;
    }

    @PostMapping(path = "/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> upload(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam("image") MultipartFile image) {
        Long id = media.upload(user.getId(), image);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("mediaId", String.valueOf(id)));
    }

    @GetMapping("/media/{mediaId:\\d+}")
    public ResponseEntity<InputStreamResource> show(@PathVariable Long mediaId) {
        MediaService.Opened opened = media.open(mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(opened.contentType()))
                .contentLength(opened.photo().length())
                .cacheControl(CacheControl.maxAge(CACHE).cachePublic())
                .eTag("m" + mediaId)
                .body(new InputStreamResource(opened.photo().content()));
    }
}
