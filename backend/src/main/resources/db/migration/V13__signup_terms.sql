-- 회원가입 약관 동의(1-Pager 017): 필수 1개(서비스 이용약관 · 개인정보 수집 이용) + 선택 1개(마케팅 정보 수신).
-- 동의한 시각과 약관 판을 남긴다. 이 마이그레이션 전에 가입한 계정은 비어 있다.
ALTER TABLE koktelo.users
    ADD COLUMN terms_agreed_at     TIMESTAMPTZ,
    ADD COLUMN terms_version       VARCHAR(20),
    ADD COLUMN marketing_agreed_at TIMESTAMPTZ;
