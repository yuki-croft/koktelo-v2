# 1-Pager 020: 사진 DB (MongoDB Atlas, GridFS)

- 작성일: 2026-12-05
- 상태: 진행
- 근거: 2026-12-05 사용자 결정 — Atlas Flex · GridFS · 정보는 PostgreSQL, 파일은 MongoDB · 유저 글 사진만. 계약 `POST /uploads`(API-CONTRACT)

## 1. 문제

V5에 `media` 테이블(올린 사람 · 형식 · 크기 · `storage_key`)과 `posts.image_media_id`는 있지만, 파일을 받는 `POST /api/v1/uploads`와 파일을 내주는 API가 없다. 그래서 글쓰기에서 사진을 고르면 업로드가 실패하고, 글의 `imageUrl`은 항상 null이다.

## 2. 대안

| | A. GridFS (선택) | B. 문서 하나에 바이너리 | C. 객체 저장소(S3 등) + Mongo 정보 |
|---|---|---|---|
| 저장 | `photos.files`(정보) + `photos.chunks`(255KB 조각) | `photos` 문서 하나에 `BinData`(16MB 한도) | 파일은 외부, Mongo에는 주소 |
| 읽기 | 조각을 흘려 보냄(스트리밍), 메모리 적음 | 문서 전체를 메모리에 올림 | CDN 주소로 바로 |
| 장점 | MongoDB 표준 파일 방식, Spring `GridFsTemplate` 내장, 발표 설명이 쉬움 | 구조가 가장 단순 | 비용 · 속도에 가장 유리 |
| 단점 | 컬렉션이 2개 | 큰 파일에 약함 | MongoDB를 쓰겠다는 결정과 맞지 않음, 서비스가 하나 더 늘어남 |

사진 한도가 5MB라 B도 가능하지만, 사용자가 GridFS를 골랐고 스트리밍 · 확장성이 낫다.

## 3. 설계

```
브라우저 ─POST /api/v1/uploads(multipart image)→ MediaController → MediaService
   ① 크기 검사(≤5MB) ② 앞 바이트로 형식 판별(JPEG · PNG · WebP, Content-Type은 믿지 않음)
   ③ GridFS 저장(PhotoStorage) → ObjectId ④ PostgreSQL media 행 추가(storage_key = ObjectId)
   ④가 실패하면 ③을 지운다(보상 처리) → { mediaId }
브라우저 ─GET /api/v1/media/{id}→ PostgreSQL에서 키 · 형식 확인(숨김 · 삭제 글의 사진은 404) → GridFS 스트리밍
   Cache-Control: public, max-age=86400 · ETag · nosniff
```

- **역할 분담:** 관계와 권한(누가 올렸는지, 어느 글에 붙었는지, 외래 키)은 PostgreSQL에 두고, 바이트만 MongoDB에 둔다. 글을 지워도 `ON DELETE SET NULL`과 정리 작업으로 정합성을 맞춘다.
- **사진 주소:** `/api/v1/media/{mediaId}`(같은 출처). 글 목록 · 상세의 `imageUrl`, 레시피 즐겨찾기, 도감에 등록한 유저 레시피에 같은 주소를 쓴다.
- **정리 작업:** 매시간 실행해, 올린 지 24시간이 지났는데 어느 글에도 붙지 않은 사진(올리다 만 사진, 바뀐 사진)을 GridFS와 PostgreSQL에서 함께 지운다.
- **오류:** 형식이 다르면 415 `MEDIA_TYPE_UNSUPPORTED`, 5MB를 넘으면 413 `MEDIA_TOO_LARGE`, MongoDB에 연결할 수 없으면 503 `MEDIA_STORAGE_UNAVAILABLE`이다.
- **설정:** `MONGODB_URI`(Atlas 연결 문자열, 비밀값), `MONGODB_DATABASE`(기본 `koktelo`), 버킷은 `photos`. Spring Data Mongo 저장소 스캔은 끈다(JPA 저장소와 섞이지 않게).
- **보안:** 업로드는 로그인 필요, 조회는 공개(숨김 · 삭제 글의 사진 제외). 파일 이름은 쓰지 않고(UUID), 내용 형식은 서버가 판별한다. 로그에는 media ID · 크기 · 형식만 남긴다.

## 4. 검증

- 단위 테스트: `ImageTypeTest`(앞 바이트 판별), `MediaServiceTest`(크기 · 형식 거부, 보상 삭제, 숨김 사진 404).
- PC: `.env`에 `MONGODB_URI`를 넣고 서버를 다시 켠 뒤, 글쓰기에서 사진 업로드 → 목록 · 상세에 보이는지, Atlas의 `photos.files` · `photos.chunks`에 들어갔는지 확인한다.

## 5. 추가: 올리기 전 사진 줄이기 (2026-12-05)

**문제:** 휴대폰 원본(3~10MB)을 그대로 올리면 Atlas Flex의 5GB를 빨리 채우고, 조각 읽기가 늘며, Vercel의 기본 요청 한도(4.5MB)에 걸릴 수 있다.

| | A. 브라우저 Canvas로 직접 (선택) | B. 라이브러리(browser-image-compression 등) | C. 서버에서 줄이기 |
|---|---|---|---|
| 방식 | `createImageBitmap` → canvas → `toBlob(webp/jpeg)` | 같은 일을 패키지가 대신 | 받은 뒤 Java로 리사이즈 |
| 장점 | 의존성 0, 코드 100줄 안팎, 동작을 다 설명할 수 있음 | 웹 워커 등 기능이 많음 | 클라이언트와 무관 |
| 단점 | 오래된 사파리는 WebP 인코딩이 없어 JPEG로 대체 | 번들 증가, 지금 환경은 패키지 설치 불가 | 4.5MB 한도 · 전송량 문제를 못 푼다 |

**규칙:** 1MB 이하 원본은 그대로 올린다. 그보다 크면 긴 변을 1600px 이하로 줄이고 WebP(지원하지 않으면 JPEG)로 품질 0.85부터 낮춰 1MB 이하가 될 때까지 다시 만든다. 줄이다 실패하면(디코딩 불가 등) 원본을 보내고 서버 검사(5MB · 형식)에 맡긴다. 다시 인코딩하면 EXIF(위치 정보 포함)가 빠진다. 고를 수 있는 원본은 20MB까지다.
