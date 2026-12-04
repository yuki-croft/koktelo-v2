package com.koktelo.media.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 구글 드라이브 저장소 설정(1-Pager 015 A1). 값은 환경변수 GOOGLE_DRIVE_*로만 받고 toString에서 감춘다.
 * folderId가 비어 있으면 드라이브 최상위에 저장한다(설정 스크립트가 앱 전용 폴더를 만들어 준다).
 */
@ConfigurationProperties("koktelo.media.drive")
public record GoogleDriveProperties(
        String clientId,
        String clientSecret,
        String refreshToken,
        String folderId,
        String tokenUrl,
        String apiUrl,
        String uploadUrl) {

    public GoogleDriveProperties {
        tokenUrl = blankTo(tokenUrl, "https://oauth2.googleapis.com/token");
        apiUrl = blankTo(apiUrl, "https://www.googleapis.com/drive/v3");
        uploadUrl = blankTo(uploadUrl, "https://www.googleapis.com/upload/drive/v3");
    }

    public boolean configured() {
        return notBlank(clientId) && notBlank(clientSecret) && notBlank(refreshToken);
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }

    private static String blankTo(String value, String fallback) {
        return notBlank(value) ? value.strip() : fallback;
    }

    @Override
    public String toString() {
        return "GoogleDriveProperties[configured=" + configured() + ", folderId=" + (notBlank(folderId) ? "set" : "none")
                + "]";
    }
}
