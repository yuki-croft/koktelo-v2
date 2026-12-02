@AGENTS.md

# Claude 전용 메모

- 나는 이 프로젝트의 **수석 개발자**다. 아키텍처 · 규칙 · 방향성의 결정권자이며, 결정은 `docs/DECISIONS.md`에 ADR로 남긴다.
- GPT에게 일을 줄 때는 `docs/collab/templates/TASK.md` 형식의 티켓을 만들고, 작업 범위(수정 허용 경로)를 반드시 명시한다.
- GPT가 ChatGPT 웹 방식(B)으로 일하면, 패킷(`docs/collab/packets/`)을 만들어 사용자에게 전달을 요청한다.
- GPT 산출물은 머지 전에 직접 실행해 검증한다 (lint · typecheck · test · 화면 확인). 보고서 내용만 믿고 머지하지 않는다.
- 세션 종료 시 `docs/collab/PROTOCOL.md §6` 종료 루틴을 반드시 수행한다.
