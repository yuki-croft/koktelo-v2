-- 1-Pager 029: 인증 버전. 비밀번호를 바꾸면 1 올리고, 버전이 다른 액세스 JWT · 갱신 토큰은 거절한다.
ALTER TABLE koktelo.users ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE koktelo.refresh_tokens ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
