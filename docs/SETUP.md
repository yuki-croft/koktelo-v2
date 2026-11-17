# 설치 가이드 (T-0006, 사용자 담당)

> Day 1(11/17) 안에 끝내야 Day 2 데이터 작업과 Day 3 AI 작업이 막히지 않는다.
> 명령은 **PowerShell** 기준. `winget`이 안 되면 괄호 안 공식 설치 프로그램을 쓴다.

## A. 개발 노트북 (지금 이 PC)

| # | 할 일 | 명령 / 방법 | 확인 |
|---|---|---|---|
| 1 | `JAVA_HOME`을 JDK 21로 변경 (현재 JDK 17을 가리킴) | 시스템 속성 → 환경 변수 → `JAVA_HOME` = `C:\Program Files\Java\jdk-21.0.11` → 터미널 재시작 | `echo $env:JAVA_HOME` |
| 2 | PostgreSQL 17 설치 | `winget install PostgreSQL.PostgreSQL.17` (또는 postgresql.org 설치 프로그램). 설치 중 `postgres` 관리자 비밀번호를 정해 둔다 | `psql --version` (PATH에 `C:\Program Files\PostgreSQL\17\bin` 추가 필요할 수 있음) |
| 3 | DB · 사용자 생성 | 아래 SQL 실행 | `psql -U koktelo -d koktelo -c "select 1"` |
| 4 | Ollama | 설치하지 않음 — 노트북은 `ai.provider=mock` | — |
| 5 | Codex | 이미 쓰고 있는 방식(IDE 확장 / 앱 / CLI) 그대로 | — |

```powershell
psql -U postgres -c "CREATE USER koktelo WITH PASSWORD 'koktelo';"
psql -U postgres -c "CREATE DATABASE koktelo OWNER koktelo;"
psql -U postgres -c "CREATE DATABASE koktelo_test OWNER koktelo;"
```
> `koktelo` 비밀번호는 로컬 개발용이다. 데스크톱에서 외부 접속을 열지 않는 한 그대로 써도 된다.
> `pg_trgm` 확장은 Flyway 마이그레이션이 DB 소유자 권한으로 만든다 (PostgreSQL 13+에서 신뢰 확장).

## B. 실행 데스크톱 (RTX 4070)

| # | 할 일 | 명령 / 방법 | 확인 |
|---|---|---|---|
| 1 | Git | `winget install Git.Git` | `git --version` |
| 2 | JDK 21 | `winget install EclipseAdoptium.Temurin.21.JDK` → `JAVA_HOME` 확인 | `java -version` |
| 3 | Node.js 24 LTS | `winget install OpenJS.NodeJS.LTS` | `node -v` (v24.x) |
| 4 | PostgreSQL 17 + DB 생성 | A-2, A-3과 동일 | |
| 5 | NVIDIA 드라이버 최신화 | GeForce Experience / NVIDIA 앱 | `nvidia-smi` |
| 6 | Ollama | `winget install Ollama.Ollama` (또는 ollama.com) | `ollama --version` |
| 7 | 모델 받기 | `ollama pull gemma3:12b` · `ollama pull bge-m3` (합계 약 10 GB) | `ollama list` |
| 8 | GPU 사용 확인 | `ollama run gemma3:12b "안녕"` 실행 중 다른 창에서 `ollama ps` | PROCESSOR 열이 `100% GPU` |
| 9 | 코드 받기 | 사용자가 GitHub에 올린 뒤 `git clone <저장소 주소>` | |

### (선택) 노트북에서 데스크톱 Ollama 쓰기
Day 3 이후 노트북에서도 실제 AI로 테스트하고 싶을 때만.
1. 데스크톱 환경 변수 `OLLAMA_HOST` = `0.0.0.0:11434` → Ollama 재시작
2. 데스크톱 Windows 방화벽: 인바운드 TCP 11434를 **노트북 IP에서만** 허용 (Ollama에는 인증이 없으므로 전체 공개 금지)
3. 노트북 `application-local.yml`: `ai.provider: ollama`, `ai.ollama.base-url: http://<데스크톱 IP>:11434`

## C. 설치가 끝나면

`docs/collab/HANDOFF.md`의 사용자 섹션에 "노트북 DB 완료 / 데스크톱 Ollama 완료"처럼 적거나, Claude에게 알려 주세요. Claude가 연결을 확인합니다.
