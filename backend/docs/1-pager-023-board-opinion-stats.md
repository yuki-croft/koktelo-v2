# 1-Pager 023: 게시판 여론 통계

- 작성일: 2026-12-06
- 상태: 진행
- 근거: 2026-12-06 사용자 요청 "민원 통계와 비슷하게 게시판의 여론을 AI가 알려주는 여론 통계 기능". 민원 통계(1-Pager 013)와 같은 구조를 따른다.

## 1. 무엇을 보여 주나

관리자 화면 **여론 통계**: 기간(한국 날짜, 양 끝 포함) 안의 게시글을 AI가 묶은 **화제(주제)** 별로 보여 주고, 글마다 매긴 **분위기(긍정 · 중립 · 부정)** 비율을 함께 보여 준다. 화제를 누르면 근거 글 목록이 나온다.

## 2. 대안

| | A. 민원 통계와 같은 구조, 따로 저장 (선택) | B. 민원 통계 테이블 재사용 | C. 조회할 때마다 AI 요약 |
|---|---|---|---|
| 방식 | `board_topics` · `post_topic_links` + `posts.sentiment`. 10분마다 미분류 글 20개를 묶어 한 번 호출 | `opinion_groups`에 글도 넣고 종류 열 추가 | 통계 화면을 열 때 기간 글 전체를 AI에 보냄 |
| 장점 | 민원과 섞이지 않음, 같은 코드 패턴이라 설명 · 유지가 쉬움, 글 하나당 AI 1회 이하 | 테이블 수 적음 | 항상 최신 |
| 단점 | 테이블 2개 · 열 4개 추가 | 문의 FK 구조와 맞지 않아 제약이 깨짐, 통계 쿼리가 복잡 | 느리고(수십 초) 비용이 조회 수에 비례, 같은 기간도 결과가 매번 다름 |

## 3. 설계

- **V17:** `board_topics(id, title, summary)`, `post_topic_links(post_id, topic_id)` (글 삭제 시 함께 삭제), `posts.sentiment`(positive · neutral · negative), `posts.opinion_attempts` · `opinion_updated_at`(선점 · 재시도 3회).
- **분류 작업 `PostOpinionClassifier`:** 10분마다 숨김 · 삭제되지 않았고 아직 화제가 없는 글을 오래된 순으로 20개 선점(FOR UPDATE SKIP LOCKED + 10분 임대)하고, 기존 화제 50개와 함께 EXAONE에 보낸다. 답 `{"assignments":[{"postId":1,"topicIds":[3],"newTopics":[{"title","summary"}],"sentiment":"positive"}]}`에서 보낸 글 · 아는 화제 ID만 받아들인다. 입력은 JSON으로 넣어 글 속 지시문과 섞이지 않게 한다. 로그에 글 내용 · 화제 제목은 남기지 않는다.
- **Vercel:** 앱 안 10분 주기가 쉬는 컨테이너에서 돌지 않을 수 있어, 하루 2번 부르는 점검 API(1-Pager 022)가 욕설 점검 뒤 분류를 최대 3묶음(60개) 돌린다.
- **API(관리자 · 마스터):** `GET /api/v1/admin/community/opinions?from&to` → `{ totalPosts, unclassifiedCount, sentiment{positive,neutral,negative}, topics[{id,title,summary,postCount,positive,neutral,negative}] }`, `GET /api/v1/admin/community/opinions/topics/{id}/posts?from&to&page&size` → 근거 글 페이지.
- **프론트:** 관리자 메뉴 "여론 통계"(`/admin/community/opinions`). 민원 통계 화면과 같은 기간 필터 · 지표 · 그룹 목록 모양에 분위기 막대를 더한다.

## 4. 검증

- 단위: `PostOpinionResultTest`(형식 오류 · 모르는 ID · 분위기 값 거르기), `PostOpinionClassifierTest`(선점 없음 · 성공 저장 · 실패 로그), 컨트롤러 웹 테스트(권한 · 응답 형식).
- PC: 글이 있는 상태로 서버를 켜고 10분 뒤(또는 점검 API 호출 뒤) 여론 통계 화면에 화제 · 분위기가 보이는지 확인한다.
