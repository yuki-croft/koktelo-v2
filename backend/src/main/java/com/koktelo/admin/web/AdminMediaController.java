package com.koktelo.admin.web;

import com.koktelo.media.MediaService;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/media")
public class AdminMediaController {

    private final MediaService media;

    public AdminMediaController(MediaService media) {
        this.media = media;
    }

    @GetMapping("/{mediaId}")
    public ResponseEntity<InputStreamResource> show(@PathVariable Long mediaId) {
        MediaService.Opened opened = media.openForAdmin(mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(opened.contentType()))
                .contentLength(opened.photo().length())
                .cacheControl(CacheControl.noStore())
                .body(new InputStreamResource(opened.photo().content()));
    }
}
