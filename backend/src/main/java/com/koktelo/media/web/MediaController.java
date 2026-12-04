package com.koktelo.media.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.media.service.MediaService;
import com.koktelo.media.service.MediaService.MediaContent;
import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.util.Map;
import org.springframework.http.CacheControl;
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

/** 계약 POST /uploads(JWT)와 이미지 공개 경로 GET /media/:id(공개 글 이미지만, 1-Pager 015). */
@RestController
@RequestMapping("/api/v1")
public class MediaController {

    private final MediaService mediaService;

    public MediaController(MediaService mediaService) {
        this.mediaService = mediaService;
    }

    @PostMapping("/uploads")
    public ResponseEntity<Map<String, String>> upload(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam("image") MultipartFile image) {
        Long mediaId = mediaService.upload(user.getId(), bytes(image));
        return ResponseEntity.created(URI.create("/api/v1/media/" + mediaId))
                .body(Map.of("mediaId", String.valueOf(mediaId)));
    }

    @GetMapping("/media/{id}")
    public ResponseEntity<byte[]> media(@PathVariable Long id) {
        MediaContent content = mediaService.load(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(content.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                .body(content.bytes());
    }

    private static byte[] bytes(MultipartFile image) {
        try {
            return image.getBytes();
        } catch (IOException e) {
            throw new ApiException(ErrorCode.MEDIA_INVALID);
        }
    }
}
