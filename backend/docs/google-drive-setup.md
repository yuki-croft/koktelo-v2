# 구글 드라이브 업로드 저장소 설정(1회)

이미지 업로드는 본인 구글 계정의 드라이브에 저장한다(1-Pager 015). 아래를 한 번만 하면 된다.
값(클라이언트 보안 비밀 · 갱신 토큰)은 `backend/.env`와 배포 환경변수에만 넣고, 채팅 · 저장소 · 문서에 붙여 넣지 않는다.

## 1. Google Cloud 프로젝트와 Drive API

1. https://console.cloud.google.com 에 사진을 저장할 구글 계정으로 로그인한다.
2. 위쪽 프로젝트 선택 → **새 프로젝트**(예: `koktelo`)를 만든다.
3. **API 및 서비스 → 라이브러리**에서 `Google Drive API`를 찾아 **사용**을 누른다.

## 2. OAuth 동의 화면(브랜딩 · 대상)

1. **API 및 서비스 → OAuth 동의 화면**(또는 Google 인증 플랫폼)으로 간다.
2. 앱 이름(예: `Koktelo`), 사용자 지원 이메일, 개발자 연락처를 넣고 **대상 = 외부**로 만든다.
3. **데이터 액세스(범위)**에 `https://www.googleapis.com/auth/drive.file`을 추가한다(이 앱이 만든 파일만 접근).
4. **게시 상태를 "프로덕션"으로 바꾼다(앱 게시).** "테스트" 상태로 두면 갱신 토큰이 7일 뒤 만료돼 업로드가 멈춘다.
   - `drive.file`만 쓰면 보통 별도 검증 없이 게시할 수 있다. 로그인 때 "확인되지 않은 앱" 경고가 나오면 **고급 → 이동**으로 진행한다(본인 앱).

## 3. OAuth 클라이언트(데스크톱 앱)

1. **사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID**.
2. 애플리케이션 유형 **데스크톱 앱**으로 만든다.
3. 화면의 **클라이언트 ID**와 **클라이언트 보안 비밀번호**를 메모장에 잠시 옮겨 둔다(다음 단계에서만 사용).

## 4. 설정 스크립트 실행(갱신 토큰 · 폴더)

PowerShell에서:

```powershell
cd $HOME\Desktop\koktelo-v2\backend
python tools\google_drive\setup_drive.py --client-id "<클라이언트 ID>" --client-secret "<보안 비밀번호>" --write-env
```

- 브라우저가 열리면 같은 구글 계정으로 로그인하고 권한을 허용한다.
- 끝나면 `backend/.env` 끝에 `GOOGLE_DRIVE_CLIENT_ID` · `GOOGLE_DRIVE_CLIENT_SECRET` · `GOOGLE_DRIVE_REFRESH_TOKEN` · `GOOGLE_DRIVE_FOLDER_ID` 4줄이 붙고, 드라이브에 `koktelo-media` 폴더가 생긴다.
- `.env`에 같은 이름이 이미 있으면 예전 줄을 지운다.

## 5. 확인

1. 서버를 다시 켠다(`.\gradlew21.bat bootRun *> bootrun.log`).
2. 사이트에서 사진을 붙여 글을 쓰고, 글 목록 · 상세에 사진이 보이는지 본다.
3. 드라이브 `koktelo-media` 폴더에 `koktelo-<번호>.jpg` 같은 파일이 생겼는지 본다.

## 주의

- `koktelo-media` 폴더의 파일을 직접 지우면 사이트 사진이 깨진다. 글에서 빠진 사진은 서버가 24시간 뒤 알아서 지운다.
- 업로드가 갑자기 "지금은 이미지를 올릴 수 없어요"가 되면 `bootrun.log`에서 `drive_token_http_400`을 찾는다. 갱신 토큰이 만료 · 취소된 것이므로 4단계를 다시 실행한다.
- 배포(버셀)에서는 같은 4개 값을 프로젝트 환경변수에 넣는다.
