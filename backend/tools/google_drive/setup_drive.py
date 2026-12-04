"""구글 드라이브 업로드 저장소 1회 설정(1-Pager 015 A1). 표준 라이브러리만 쓴다.

하는 일:
  1. 브라우저로 구글 로그인 · 권한 동의(범위: drive.file = 이 앱이 만든 파일만)
  2. 갱신 토큰 발급(로컬 127.0.0.1 콜백, PKCE)
  3. 앱 전용 폴더 'koktelo-media' 생성
  4. backend/.env에 넣을 GOOGLE_DRIVE_* 4줄 출력(--write-env면 .env 끝에 덧붙임)

사용법(backend 폴더에서):
  python tools/google_drive/setup_drive.py --client-id <ID> --client-secret <SECRET> [--write-env]

값(시크릿 · 토큰)은 이 컴퓨터 화면과 .env에만 남는다. 채팅이나 저장소에 붙여 넣지 않는다.
"""

import argparse
import base64
import hashlib
import http.server
import json
import os
import secrets
import sys
import threading
import urllib.parse
import urllib.request
import webbrowser

AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
FILES_URL = "https://www.googleapis.com/drive/v3/files?fields=id"
SCOPE = "https://www.googleapis.com/auth/drive.file"
FOLDER_NAME = "koktelo-media"


def main() -> int:
    parser = argparse.ArgumentParser(description="콕텔로 구글 드라이브 저장소 설정")
    parser.add_argument("--client-id", required=True, help="OAuth 클라이언트 ID(데스크톱 앱)")
    parser.add_argument("--client-secret", required=True, help="OAuth 클라이언트 보안 비밀")
    parser.add_argument("--port", type=int, default=8765, help="로컬 콜백 포트(기본 8765)")
    parser.add_argument("--write-env", action="store_true", help="결과를 backend/.env 끝에 덧붙인다")
    args = parser.parse_args()

    redirect_uri = f"http://127.0.0.1:{args.port}"
    code = authorize(args.client_id, redirect_uri, args.port)
    tokens = exchange(args.client_id, args.client_secret, redirect_uri, code)
    refresh_token = tokens.get("refresh_token")
    if not refresh_token:
        print("갱신 토큰을 받지 못했습니다. https://myaccount.google.com/permissions 에서 앱 권한을 지운 뒤 다시 실행하세요.")
        return 1
    folder_id = create_folder(tokens["access_token"])

    lines = [
        f"GOOGLE_DRIVE_CLIENT_ID={args.client_id}",
        f"GOOGLE_DRIVE_CLIENT_SECRET={args.client_secret}",
        f"GOOGLE_DRIVE_REFRESH_TOKEN={refresh_token}",
        f"GOOGLE_DRIVE_FOLDER_ID={folder_id}",
    ]
    if args.write_env:
        env_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
        with open(env_path, "a", encoding="utf-8") as env:
            env.write("\n# 구글 드라이브 저장소(setup_drive.py)\n" + "\n".join(lines) + "\n")
        print(f"완료: {os.path.abspath(env_path)} 끝에 4줄을 덧붙였습니다. 같은 이름의 이전 값이 있으면 지워 주세요.")
    else:
        print("\n아래 4줄을 backend/.env에 넣으세요(남에게 보여 주지 마세요):\n")
        print("\n".join(lines))
    print(f"\n드라이브에 '{FOLDER_NAME}' 폴더가 만들어졌습니다. 이 폴더의 파일을 직접 지우면 사이트 사진이 깨집니다.")
    return 0


def authorize(client_id: str, redirect_uri: str, port: int) -> str:
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    state = secrets.token_urlsafe(16)
    authorize.verifier = verifier
    query = urllib.parse.urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": SCOPE,
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    })
    result: dict = {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802 (표준 라이브러리 이름)
            params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if params.get("state", [""])[0] != state:
                self._reply("상태 값이 맞지 않습니다. 창을 닫고 다시 실행하세요.")
                return
            result["code"] = params.get("code", [""])[0]
            result["error"] = params.get("error", [""])[0]
            self._reply("설정이 끝났습니다. 이 창을 닫고 터미널로 돌아가세요." if result["code"] else "동의가 취소됐습니다.")

        def _reply(self, text: str):
            body = f"<html><body style='font-family:sans-serif'><p>{text}</p></body></html>".encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):  # 콜백 주소(코드 포함)를 콘솔에 남기지 않는다.
            pass

    server = http.server.HTTPServer(("127.0.0.1", port), Handler)
    thread = threading.Thread(target=server.handle_request, daemon=True)
    thread.start()
    url = f"{AUTH_URL}?{query}"
    print("브라우저에서 구글 로그인 창을 엽니다. 열리지 않으면 아래 주소를 복사해 여세요:\n" + url + "\n")
    webbrowser.open(url)
    thread.join(timeout=300)
    server.server_close()
    if not result.get("code"):
        sys.exit(f"인증 코드를 받지 못했습니다({result.get('error') or '시간 초과'}).")
    return result["code"]


def exchange(client_id: str, client_secret: str, redirect_uri: str, code: str) -> dict:
    data = urllib.parse.urlencode({
        "client_id": client_id,
        "client_secret": client_secret,
        "code": code,
        "code_verifier": authorize.verifier,
        "grant_type": "authorization_code",
        "redirect_uri": redirect_uri,
    }).encode()
    return post_json(TOKEN_URL, data, {"Content-Type": "application/x-www-form-urlencoded"})


def create_folder(access_token: str) -> str:
    body = json.dumps({"name": FOLDER_NAME, "mimeType": "application/vnd.google-apps.folder"}).encode()
    headers = {"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"}
    return post_json(FILES_URL, body, headers)["id"]


def post_json(url: str, data: bytes, headers: dict) -> dict:
    request = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")[:300]
        sys.exit(f"구글 요청 실패(HTTP {error.code}): {detail}")


if __name__ == "__main__":
    sys.exit(main())
