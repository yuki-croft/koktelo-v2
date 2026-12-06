-- ============================================================================
-- Koktelo 시연 데이터 (2026-12-06): 회원 10명 · 글 50개(레시피 22 · 질문 28) · 댓글 · 좋아요 · 문의 8건
-- 01-reset-all.sql 실행 → 서버를 켜서 V1~V17 적용 → 이 파일을 Supabase SQL Editor에서 Run.
-- 시연 회원은 로그인용이 아니라 글쓴이 역할만 한다: 비밀번호는 아무도 모르는 무작위 값의 BCrypt(pgcrypto)라
-- 저장소에 비밀번호가 남지 않는다. 로그인은 마스터 계정으로 한다.
-- 서버가 켜져 있으면 AI 작업이 이어서 처리한다: 여론 분류(10분마다), 문의 자동 답변 · 민원 통계 분류,
-- 욕설 2차 점검(03:00 · 15:00).
-- 레시피 사진은 SQL로 넣을 수 없어(MongoDB GridFS) 서버가 채운다: KOKTELO_DEMO_PHOTOS=true로 한 번 띄운다(1-Pager 024).
-- 다시 실행하면 같은 이메일이 있어 실패한다(중복 방지). 다시 채우려면 01부터.
-- ============================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

INSERT INTO koktelo.users (email, password_hash, nickname, role, status, terms_agreed_at, terms_version, created_at, updated_at) VALUES
  ('demo01@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '라임러버', 'member', 'active', now() - interval '40 days', '2026-12-04', now() - interval '40 days', now() - interval '40 days'),
  ('demo02@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '진토닉매니아', 'member', 'active', now() - interval '38 days', '2026-12-04', now() - interval '38 days', now() - interval '38 days'),
  ('demo03@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '홈바초보', 'member', 'active', now() - interval '36 days', '2026-12-04', now() - interval '36 days', now() - interval '36 days'),
  ('demo04@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '모히토요정', 'member', 'active', now() - interval '34 days', '2026-12-04', now() - interval '34 days', now() - interval '34 days'),
  ('demo05@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '위스키한잔', 'member', 'active', now() - interval '32 days', '2026-12-04', now() - interval '32 days', now() - interval '32 days'),
  ('demo06@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '논알콜파', 'member', 'active', now() - interval '30 days', '2026-12-04', now() - interval '30 days', now() - interval '30 days'),
  ('demo07@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '바텐더지망생', 'member', 'active', now() - interval '28 days', '2026-12-04', now() - interval '28 days', now() - interval '28 days'),
  ('demo08@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '주말칵테일', 'member', 'active', now() - interval '26 days', '2026-12-04', now() - interval '26 days', now() - interval '26 days'),
  ('demo09@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '시트러스', 'member', 'active', now() - interval '24 days', '2026-12-04', now() - interval '24 days', now() - interval '24 days'),
  ('demo10@koktelo.test', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 10)), '네그로니단', 'member', 'active', now() - interval '22 days', '2026-12-04', now() - interval '22 days', now() - interval '22 days');

CREATE TEMP TABLE seed_posts (n INT PRIMARY KEY, post_id BIGINT) ON COMMIT DROP;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '진저 하이볼, 생강 좋아하면 강추', '진저에일로 만드는 하이볼인데 레몬즙 조금 넣으면 훨씬 깔끔해요. 고기 먹을 때 최고.', now() - interval '712 hours', now() - interval '712 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '라임러버'
  RETURNING id)
INSERT INTO seed_posts SELECT 1, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '진저 하이볼', 2, 9.0, '얼음 채운 잔에 위스키를 붓는다
진저에일로 채운다
레몬즙을 살짝 더하고 젓는다' FROM seed_posts WHERE n = 1;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'whiskey', 45, 'ml'), (1, 'ginger-ale', 120, 'ml'), (2, 'lemon-juice', 5, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 1;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '데킬라 선라이즈, 층 예쁘게 내기', '그레나딘을 마지막에 숟가락 등으로 천천히 흘려 넣으면 노을처럼 층이 생겨요. 사진 찍기 좋아요.', now() - interval '706 hours', now() - interval '706 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '시트러스'
  RETURNING id)
INSERT INTO seed_posts SELECT 2, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '선셋 데킬라', 2, 13.0, '얼음 채운 잔에 데킬라와 오렌지 주스를 붓는다
저어서 섞는다
그레나딘을 잔 가장자리로 천천히 흘려 넣는다' FROM seed_posts WHERE n = 2;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'tequila', 45, 'ml'), (1, 'orange-juice', 120, 'ml'), (2, 'grenadine', 15, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 2;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '다크 럼 앤 진저, 겨울에 잘 어울려요', '다크 럼의 카라멜 향이 진저에일이랑 정말 잘 맞아요. 라임 꼭 넣으세요.', now() - interval '689 hours', now() - interval '689 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '모히토요정'
  RETURNING id)
INSERT INTO seed_posts SELECT 3, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '다크 앤 진저', 2, 10.0, '얼음 채운 잔에 다크 럼을 붓는다
진저에일로 채운다
라임을 짜 넣고 젓는다' FROM seed_posts WHERE n = 3;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'dark-rum', 45, 'ml'), (1, 'ginger-ale', 120, 'ml'), (2, 'lime-juice', 10, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 3;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '네그로니 1:1:1 대신 이렇게 해 보세요', '정석은 1:1:1인데 진을 조금 늘리면 쓴맛이 정리돼서 처음 마시는 분들도 좋아해요. 오렌지 필 꼭 짜 주세요.', now() - interval '666 hours', now() - interval '666 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '네그로니단'
  RETURNING id)
INSERT INTO seed_posts SELECT 4, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '진 포워드 네그로니', 1, 26.0, '믹싱 글라스에 얼음과 재료를 모두 넣는다
20초 정도 저어 차갑게 만든다
얼음 넣은 올드패션드 잔에 걸러 따른다' FROM seed_posts WHERE n = 4;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'gin', 40, 'ml'), (1, 'campari', 25, 'ml'), (2, 'sweet-vermouth', 25, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 4;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '논알콜 칵테일 메뉴가 더 많아졌으면 좋겠어요', '도감에서 무알코올 필터로 보면 생각보다 적더라고요. 술 못 마시는 사람도 즐길 수 있게 레시피가 더 늘었으면 해요.', now() - interval '650 hours', now() - interval '650 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '논알콜파'
  RETURNING id)
INSERT INTO seed_posts SELECT 5, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '댓글 알림이 바로바로 와서 좋아요', '질문 올리면 금방 답이 달리고 알림도 와서 대화하기 편해요.', now() - interval '620 hours', now() - interval '620 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '바텐더지망생'
  RETURNING id)
INSERT INTO seed_posts SELECT 6, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '버번이랑 위스키 차이가 뭔가요?', '버번도 위스키라고 들었는데 레시피에서 둘을 구분하는 이유가 궁금해요.', now() - interval '617 hours', now() - interval '617 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '위스키한잔'
  RETURNING id)
INSERT INTO seed_posts SELECT 7, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '피나콜라다 코코넛밀크 버전', '크림 오브 코코넛 구하기 어려워서 코코넛밀크로 했는데 오히려 덜 달아서 좋네요. 블렌더 필수예요.', now() - interval '613 hours', now() - interval '613 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '모히토요정'
  RETURNING id)
INSERT INTO seed_posts SELECT 8, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '코코넛밀크 피나콜라다', 4, 11.0, '블렌더에 얼음 한 컵과 재료를 넣는다
부드러워질 때까지 간다
큰 잔에 담고 파인애플로 장식한다' FROM seed_posts WHERE n = 8;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'light-rum', 45, 'ml'), (1, 'pineapple-juice', 90, 'ml'), (2, 'coconut-milk', 45, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 8;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '위스키 사워 (달걀흰자 없이)', '달걀흰자가 부담스러워서 빼고 만들었는데 충분히 맛있어요. 레몬은 꼭 생즙으로!', now() - interval '607 hours', now() - interval '607 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '위스키한잔'
  RETURNING id)
INSERT INTO seed_posts SELECT 9, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '위스키 사워', 1, 15.0, '셰이커에 얼음과 재료를 모두 넣는다
10초 흔든다
얼음 넣은 잔에 걸러 따른다' FROM seed_posts WHERE n = 9;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'bourbon', 50, 'ml'), (1, 'lemon-juice', 25, 'ml'), (2, 'sugar-syrup', 15, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 9;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '도감 사진이 너무 예뻐서 매일 구경해요', '칵테일 사진이랑 설명이 잘 정리돼 있어서 공부하기 좋아요. 즐겨찾기 기능도 잘 쓰고 있습니다.', now() - interval '544 hours', now() - interval '544 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '바텐더지망생'
  RETURNING id)
INSERT INTO seed_posts SELECT 10, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '칵테일 잔 꼭 종류별로 있어야 하나요?', '마티니 잔, 쿠페, 하이볼 잔 다 사야 할까요? 공간이 부족해서요.', now() - interval '543 hours', now() - interval '543 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '시트러스'
  RETURNING id)
INSERT INTO seed_posts SELECT 11, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '토닉워터 브랜드 추천해 주세요', '마트 토닉은 너무 달아서요. 진토닉용으로 깔끔한 토닉 있을까요?', now() - interval '519 hours', now() - interval '519 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '진토닉매니아'
  RETURNING id)
INSERT INTO seed_posts SELECT 12, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '크랜베리 보드카 소다, 가볍게 한 잔', '칼로리 신경 쓰이는 날 만드는 레시피. 단맛이 거의 없고 상큼해요.', now() - interval '518 hours', now() - interval '518 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '바텐더지망생'
  RETURNING id)
INSERT INTO seed_posts SELECT 13, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '크랜베리 소다', 2, 7.0, '얼음 채운 잔에 보드카를 붓는다
크랜베리 주스와 소다수를 반반 채운다
라임을 짜 넣는다' FROM seed_posts WHERE n = 13;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'vodka', 40, 'ml'), (1, 'cranberry-juice', 60, 'ml'), (2, 'soda-water', 60, 'ml'), (3, 'lime', 1, '개')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 13;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '진 종류별 차이가 궁금해요 (런던 드라이 vs 올드 톰)', '라벨에 써 있는 진 종류가 맛에서 어떻게 다른지 알려 주실 분!', now() - interval '498 hours', now() - interval '498 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '진토닉매니아'
  RETURNING id)
INSERT INTO seed_posts SELECT 14, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '논알콜 신데렐라 목테일', '파티에서 반응 제일 좋았던 목테일이에요. 과일 주스 세 가지만 있으면 돼요.', now() - interval '445 hours', now() - interval '445 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '논알콜파'
  RETURNING id)
INSERT INTO seed_posts SELECT 15, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '신데렐라', 9, 0, '셰이커에 얼음과 주스를 모두 넣는다
가볍게 흔든다
잔에 따르고 소다수를 조금 올린다' FROM seed_posts WHERE n = 15;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'orange-juice', 60, 'ml'), (1, 'pineapple-juice', 60, 'ml'), (2, 'lemon-juice', 20, 'ml'), (3, 'soda-water', 30, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 15;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '초보도 실패 없는 위스키 하이볼', '하이볼은 얼음이 반이에요. 잔도 미리 차갑게! 탄산 빠지지 않게 위아래로 한 번만 저어요.', now() - interval '411 hours', now() - interval '411 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '홈바초보'
  RETURNING id)
INSERT INTO seed_posts SELECT 16, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '기본 하이볼', 2, 8.0, '잔에 얼음을 가득 채워 차갑게 만든다
위스키를 붓고 소다수로 채운다
바 스푼으로 한 번만 위아래로 젓는다' FROM seed_posts WHERE n = 16;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'whiskey', 45, 'ml'), (1, 'soda-water', 150, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 16;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '모히토 민트가 자꾸 써지는데 이유가 뭘까요?', '민트를 열심히 빻았더니 쓴맛이 나요. 다들 어떻게 하시나요?', now() - interval '396 hours', now() - interval '396 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '모히토요정'
  RETURNING id)
INSERT INTO seed_posts SELECT 17, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '코스모폴리탄 집에서 바처럼', '크랜베리 주스는 무가당으로! 단 주스 쓰면 너무 달아져요. 셰이커 없으면 텀블러로도 충분합니다.', now() - interval '363 hours', now() - interval '363 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '바텐더지망생'
  RETURNING id)
INSERT INTO seed_posts SELECT 18, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '홈 코스모폴리탄', 2, 18.0, '셰이커에 얼음과 모든 재료를 넣는다
10초 세게 흔든다
차갑게 둔 마티니 잔에 걸러 따른다' FROM seed_posts WHERE n = 18;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'vodka', 40, 'ml'), (1, 'triple-sec', 15, 'ml'), (2, 'cranberry-juice', 30, 'ml'), (3, 'lime-juice', 10, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 18;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '홈바 술 보관 어떻게 하세요?', '베르무트는 냉장 보관해야 한다던데 다른 리큐어들도 그런가요?', now() - interval '356 hours', now() - interval '356 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '위스키한잔'
  RETURNING id)
INSERT INTO seed_posts SELECT 19, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '바텐더 자격증 준비하시는 분 계신가요?', '조주기능사 실기 연습하고 있는데 같이 정보 나눌 분 찾아요.', now() - interval '349 hours', now() - interval '349 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '주말칵테일'
  RETURNING id)
INSERT INTO seed_posts SELECT 20, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '임산부도 마실 수 있는 목테일 추천 부탁드려요', '아내가 임신 중이라 같이 마실 무알코올 음료를 찾고 있어요. 달지 않은 걸로요.', now() - interval '343 hours', now() - interval '343 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '논알콜파'
  RETURNING id)
INSERT INTO seed_posts SELECT 21, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '에스프레소 마티니 거품 내는 법', '포인트는 진짜 세게 흔드는 것! 에스프레소는 뜨거울 때 바로 넣어야 거품이 잘 올라와요.', now() - interval '337 hours', now() - interval '337 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '주말칵테일'
  RETURNING id)
INSERT INTO seed_posts SELECT 22, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '에스프레소 마티니', 2, 16.0, '에스프레소를 내린다
셰이커에 얼음과 모든 재료를 넣고 15초 세게 흔든다
마티니 잔에 걸러 따르고 원두 3알을 올린다' FROM seed_posts WHERE n = 22;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'vodka', 40, 'ml'), (1, 'coffee-liqueur', 20, 'ml'), (2, 'espresso', 30, 'ml'), (3, 'sugar-syrup', 5, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 22;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '위스키 하이볼 비율 다들 몇 대 몇으로 하세요?', '저는 1:3인데 좀 진한 것 같기도 하고요. 여러분 비율이 궁금해요.', now() - interval '336 hours', now() - interval '336 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '위스키한잔'
  RETURNING id)
INSERT INTO seed_posts SELECT 23, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '커뮤니티 덕분에 칵테일 취미 생겼어요', '처음엔 진토닉밖에 몰랐는데 여기서 레시피 보고 따라 하다 보니 벌써 열 가지는 만들 수 있게 됐어요.', now() - interval '330 hours', now() - interval '330 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '모히토요정'
  RETURNING id)
INSERT INTO seed_posts SELECT 24, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '검색할 때 재료로도 찾을 수 있으면 좋겠어요', '집에 있는 재료로 만들 수 있는 칵테일을 찾고 싶은데 이름으로만 검색돼서 불편해요.', now() - interval '312 hours', now() - interval '312 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '시트러스'
  RETURNING id)
INSERT INTO seed_posts SELECT 25, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '논알콜 버진 모히토 (운전하는 날 필수)', '술 못 마시는 친구들 오면 이거 만들어 줘요. 럼만 빼면 끝이 아니라 라임을 조금 더 넣어야 밍밍하지 않아요.', now() - interval '308 hours', now() - interval '308 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '논알콜파'
  RETURNING id)
INSERT INTO seed_posts SELECT 26, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '버진 모히토', 9, 0, '민트, 라임즙, 설탕 시럽을 잔에서 살짝 누른다
얼음을 채운다
소다수로 가득 채우고 젓는다' FROM seed_posts WHERE n = 26;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'mint', 10, '개'), (1, 'lime-juice', 30, 'ml'), (2, 'sugar-syrup', 20, 'ml'), (3, 'soda-water', 150, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 26;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '주말에 만든 에스프레소 마티니 대성공!', '레시피 게시판에 올라온 비율대로 했더니 거품까지 완벽했어요. 다들 감사합니다!', now() - interval '306 hours', now() - interval '306 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '시트러스'
  RETURNING id)
INSERT INTO seed_posts SELECT 27, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '라임 대신 레몬 써도 되나요?', '라임이 비싸서 레몬으로 대체하고 싶은데 맛이 많이 달라질까요?', now() - interval '305 hours', now() - interval '305 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '라임러버'
  RETURNING id)
INSERT INTO seed_posts SELECT 28, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '모바일에서 레시피 보기 편해졌네요', '하단 바 바뀌고 나서 한 손으로 넘겨 보기 훨씬 편해요. 업데이트 감사합니다!', now() - interval '298 hours', now() - interval '298 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '모히토요정'
  RETURNING id)
INSERT INTO seed_posts SELECT 29, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '아메리카노 칵테일 (커피 아님 주의)', '캄파리 입문용으로 좋아요. 네그로니가 너무 세다면 이걸로 시작해 보세요. 쌉싸름하고 가벼워요.', now() - interval '290 hours', now() - interval '290 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '네그로니단'
  RETURNING id)
INSERT INTO seed_posts SELECT 30, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '아메리카노', 1, 9.0, '얼음 채운 잔에 캄파리와 스위트 베르무트를 붓는다
소다수로 채운다
오렌지 조각을 올린다' FROM seed_posts WHERE n = 30;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'campari', 30, 'ml'), (1, 'sweet-vermouth', 30, 'ml'), (2, 'soda-water', 90, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 30;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '트로피컬 펀치 (파티용 대량)', '10인분 기준으로 만들어요. 럼 양은 취향껏 줄여도 돼요. 과일 썰어 넣으면 비주얼 최고.', now() - interval '270 hours', now() - interval '270 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '라임러버'
  RETURNING id)
INSERT INTO seed_posts SELECT 31, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '트로피컬 펀치', 4, 8.0, '큰 볼에 주스와 럼을 붓는다
그레나딘으로 색을 낸다
얼음과 과일을 넣고 소다수로 마무리한다' FROM seed_posts WHERE n = 31;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'light-rum', 300, 'ml'), (1, 'pineapple-juice', 600, 'ml'), (2, 'orange-juice', 600, 'ml'), (3, 'grenadine', 60, 'ml'), (4, 'soda-water', 500, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 31;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '여름 파티 칵테일 메뉴 짜는 중이에요', '10명 정도 오는데 펀치 하나랑 하이볼 정도 생각 중이에요. 더 추천해 주실 메뉴 있나요?', now() - interval '261 hours', now() - interval '261 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '라임러버'
  RETURNING id)
INSERT INTO seed_posts SELECT 32, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '얼음 어디서 사세요? 집 얼음은 금방 녹아요', '집 냉동실 얼음은 칵테일이 금방 밍밍해져요. 큰 얼음 만드는 팁 있을까요?', now() - interval '254 hours', now() - interval '254 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '홈바초보'
  RETURNING id)
INSERT INTO seed_posts SELECT 33, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '셰이킹이랑 스터링 차이가 맛에서 크게 나나요?', '책에는 투명한 술은 젓고 주스 들어가면 흔들라는데, 실제로 맛 차이가 체감되시나요?', now() - interval '216 hours', now() - interval '216 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '주말칵테일'
  RETURNING id)
INSERT INTO seed_posts SELECT 34, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '화이트 러시안, 디저트 대신', '커피 리큐어랑 크림만 있으면 되는 간단 레시피. 크림을 마지막에 띄우면 예뻐요.', now() - interval '214 hours', now() - interval '214 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '시트러스'
  RETURNING id)
INSERT INTO seed_posts SELECT 35, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '화이트 러시안', 2, 18.0, '얼음 채운 잔에 보드카와 커피 리큐어를 붓는다
크림을 숟가락으로 천천히 띄운다
마시기 전에 저어 섞는다' FROM seed_posts WHERE n = 35;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'vodka', 40, 'ml'), (1, 'coffee-liqueur', 20, 'ml'), (2, 'cream', 30, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 35;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '캄파리 너무 써요… 입문용 비터 추천', '네그로니 도전했다가 실패했어요. 덜 쓴 비터 리큐어 있을까요?', now() - interval '204 hours', now() - interval '204 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '네그로니단'
  RETURNING id)
INSERT INTO seed_posts SELECT 36, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '불바디에 (버번 네그로니)', '진 대신 버번을 쓰면 훨씬 부드럽고 달큰해져요. 겨울 밤에 딱이에요.', now() - interval '183 hours', now() - interval '183 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '네그로니단'
  RETURNING id)
INSERT INTO seed_posts SELECT 37, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '불바디에', 1, 27.0, '믹싱 글라스에 얼음과 재료를 넣는다
충분히 젓는다
큰 얼음 넣은 잔에 따르고 오렌지 필을 올린다' FROM seed_posts WHERE n = 37;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'bourbon', 40, 'ml'), (1, 'campari', 25, 'ml'), (2, 'sweet-vermouth', 25, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 37;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '마가리타 소금 테두리 쉽게 하는 법', '라임 조각으로 잔 테두리를 문지르고 접시에 소금 깔아서 돌리면 끝! 반만 묻히면 취향대로 마실 수 있어요.', now() - interval '183 hours', now() - interval '183 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '주말칵테일'
  RETURNING id)
INSERT INTO seed_posts SELECT 38, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '클래식 마가리타', 1, 20.0, '잔 테두리에 라임을 바르고 소금을 묻힌다
셰이커에 얼음과 재료를 넣고 흔든다
잔에 걸러 따른다' FROM seed_posts WHERE n = 38;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'tequila', 45, 'ml'), (1, 'triple-sec', 20, 'ml'), (2, 'lime-juice', 20, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 38;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '집에서 만드는 깔끔한 진토닉', '진토닉은 결국 토닉 맛이더라고요. 탄산 강한 토닉으로 바꾸니 완전 달라졌어요. 라임 대신 레몬 껍질도 추천합니다.', now() - interval '180 hours', now() - interval '180 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '진토닉매니아'
  RETURNING id)
INSERT INTO seed_posts SELECT 39, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '클린 진토닉', 1, 10.0, '하이볼 잔에 얼음을 가득 채운다
진을 붓고 차가운 토닉워터로 채운다
라임 조각을 짜 넣고 한 번만 젓는다' FROM seed_posts WHERE n = 39;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'gin', 45, 'ml'), (1, 'tonic-water', 120, 'ml'), (2, 'lime', 1, '개')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 39;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '진토닉에 오이 넣어 보셨어요?', '핸드릭스 광고 보고 오이 넣어 봤는데 생각보다 잘 어울려서 놀랐어요.', now() - interval '162 hours', now() - interval '162 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '진토닉매니아'
  RETURNING id)
INSERT INTO seed_posts SELECT 40, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '상큼한 라임 모히토 황금 비율 공유해요', '몇 번 실패하고 찾은 비율이에요. 민트는 세게 짓이기지 말고 살짝 눌러야 쓴맛이 안 나요. 여름에 손님 오면 이거 하나로 끝!', now() - interval '148 hours', now() - interval '148 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '라임러버'
  RETURNING id)
INSERT INTO seed_posts SELECT 41, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '라임 모히토', 2, 12.5, '민트와 라임, 설탕 시럽을 잔에 넣고 살짝 눌러 향을 낸다
얼음을 가득 채우고 화이트 럼을 붓는다
소다수로 채우고 가볍게 젓는다' FROM seed_posts WHERE n = 41;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'light-rum', 45, 'ml'), (1, 'lime-juice', 20, 'ml'), (2, 'sugar-syrup', 15, 'ml'), (3, 'mint', 8, '개'), (4, 'soda-water', 90, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 41;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '셰이커 뚜껑이 안 열려요 ㅠㅠ', '흔들고 나니까 뚜껑이 꽉 끼어서 안 열려요. 다들 이럴 때 어떻게 하세요?', now() - interval '142 hours', now() - interval '142 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '홈바초보'
  RETURNING id)
INSERT INTO seed_posts SELECT 42, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '도수 표시가 레시피마다 달라서 헷갈려요', '같은 칵테일인데 글마다 도수가 달라요. 계산 기준이 통일됐으면 좋겠어요.', now() - interval '65 hours', now() - interval '65 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '네그로니단'
  RETURNING id)
INSERT INTO seed_posts SELECT 43, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '레시피에 사진 올리는 게 자꾸 실패해요', '사진 고르고 저장하면 가끔 오류가 나요. 다른 분들도 그러신가요?', now() - interval '59 hours', now() - interval '59 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '주말칵테일'
  RETURNING id)
INSERT INTO seed_posts SELECT 44, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '버번 올드패션드, 각설탕 없이 시럽으로', '각설탕 녹이는 게 귀찮아서 시럽으로 바꿨는데 맛 차이가 거의 없어요. 비터스 2대시가 핵심입니다.', now() - interval '47 hours', now() - interval '47 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '위스키한잔'
  RETURNING id)
INSERT INTO seed_posts SELECT 45, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '시럽 올드패션드', 1, 32.0, '잔에 설탕 시럽과 비터스를 넣는다
큰 얼음 하나를 넣고 버번을 붓는다
30초 저은 뒤 오렌지 필로 향을 입힌다' FROM seed_posts WHERE n = 45;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'bourbon', 60, 'ml'), (1, 'sugar-syrup', 7, 'ml'), (2, 'angostura-bitters', 2, 'dash')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 45;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '무알코올 진 써 보신 분?', '요즘 무알코올 진이 나오던데 진토닉 맛이 나는지 궁금해요.', now() - interval '31 hours', now() - interval '31 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '논알콜파'
  RETURNING id)
INSERT INTO seed_posts SELECT 46, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '홈바 처음 시작하는데 뭐부터 사야 할까요?', '셰이커, 지거, 바 스푼 정도만 사면 될까요? 술은 진이랑 럼부터 살까 하는데 추천 부탁드려요.', now() - interval '28 hours', now() - interval '28 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '홈바초보'
  RETURNING id)
INSERT INTO seed_posts SELECT 47, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, 'AI 상담으로 레시피 물어봤는데 꽤 정확하네요', '냉장고 재료 말했더니 만들 수 있는 칵테일을 알려 줘서 신기했어요.', now() - interval '26 hours', now() - interval '26 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'questions' AND u.nickname = '바텐더지망생'
  RETURNING id)
INSERT INTO seed_posts SELECT 48, id FROM p;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '레몬 사워 하이볼 (편의점 재료로)', '편의점에서 산 레몬즙이랑 소다수로도 이 정도 맛이 나요. 자취생 추천!', now() - interval '18 hours', now() - interval '18 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '홈바초보'
  RETURNING id)
INSERT INTO seed_posts SELECT 49, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '레몬 사워 하이볼', 2, 7.5, '얼음 채운 잔에 보드카와 레몬즙, 시럽을 넣는다
소다수로 채운다
가볍게 젓는다' FROM seed_posts WHERE n = 49;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'vodka', 40, 'ml'), (1, 'lemon-juice', 20, 'ml'), (2, 'sugar-syrup', 10, 'ml'), (3, 'soda-water', 120, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 49;

WITH p AS (
  INSERT INTO koktelo.posts (board_id, author_id, title, body, created_at, updated_at)
  SELECT b.id, u.id, '드라이 마티니, 베르무트 얼마나 넣으세요?', '저는 진 6 : 베르무트 1이 제일 좋더라고요. 올리브 대신 레몬 트위스트 쓰면 향이 확 살아요.', now() - interval '3 hours', now() - interval '3 hours'
  FROM koktelo.boards b, koktelo.users u WHERE b.key = 'recipes' AND u.nickname = '진토닉매니아'
  RETURNING id)
INSERT INTO seed_posts SELECT 50, id FROM p;
INSERT INTO koktelo.post_recipes (post_id, name, category_id, abv, instructions)
SELECT post_id, '드라이 마티니 6:1', 1, 30.0, '믹싱 글라스에 얼음, 진, 드라이 베르무트를 넣는다
30초 저어 충분히 차갑게 한다
마티니 잔에 걸러 레몬 껍질로 향을 낸다' FROM seed_posts WHERE n = 50;
INSERT INTO koktelo.post_recipe_ingredients (post_id, sort_order, ingredient_id, amount, unit)
SELECT s.post_id, v.ord, i.id, v.amount, v.unit FROM seed_posts s
CROSS JOIN (VALUES (0, 'gin', 60, 'ml'), (1, 'dry-vermouth', 10, 'ml')) AS v(ord, slug, amount, unit)
JOIN koktelo.ingredients i ON i.slug = v.slug WHERE s.n = 50;

-- 댓글: 글마다 0~4개, 글 분위기에 맞춘 문장. 글쓴이 본인은 빼고 고른다.
INSERT INTO koktelo.comments (post_id, author_id, body, created_at, updated_at)
SELECT s.post_id, u.id, v.body, now() - make_interval(hours => v.h), now() - make_interval(hours => v.h)
FROM (VALUES
  (1, '진토닉매니아', '비율 공유 감사합니다 👍', 160),
  (3, '주말칵테일', '이 레시피 즐겨찾기 했어요', 267),
  (3, '위스키한잔', '비율 공유 감사합니다 👍', 102),
  (3, '네그로니단', '저도 해 봤는데 정말 맛있어요!', 148),
  (3, '홈바초보', '이 레시피 즐겨찾기 했어요', 464),
  (4, '위스키한잔', '사진 보니까 마시고 싶네요', 539),
  (5, '진토닉매니아', '저도 같은 문제 겪었어요', 258),
  (7, '시트러스', '취향 차이라 몇 번 시도해 보시는 게 좋아요', 375),
  (7, '네그로니단', '레시피 게시판에 비슷한 글 있었어요', 355),
  (7, '진토닉매니아', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 557),
  (7, '모히토요정', '레시피 게시판에 비슷한 글 있었어요', 115),
  (9, '진토닉매니아', '사진 보니까 마시고 싶네요', 523),
  (9, '진토닉매니아', '저도 해 봤는데 정말 맛있어요!', 512),
  (10, '네그로니단', '주말에 바로 따라 해 볼게요', 442),
  (10, '모히토요정', '이 레시피 즐겨찾기 했어요', 430),
  (10, '모히토요정', '비율 공유 감사합니다 👍', 189),
  (10, '위스키한잔', '이 레시피 즐겨찾기 했어요', 515),
  (11, '바텐더지망생', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 46),
  (11, '모히토요정', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 52),
  (11, '바텐더지망생', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 454),
  (11, '주말칵테일', '취향 차이라 몇 번 시도해 보시는 게 좋아요', 501),
  (12, '모히토요정', '레시피 게시판에 비슷한 글 있었어요', 110),
  (12, '주말칵테일', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 172),
  (12, '네그로니단', '취향 차이라 몇 번 시도해 보시는 게 좋아요', 36),
  (13, '네그로니단', '저도 해 봤는데 정말 맛있어요!', 512),
  (13, '시트러스', '사진 보니까 마시고 싶네요', 400),
  (13, '라임러버', '주말에 바로 따라 해 볼게요', 421),
  (14, '시트러스', '좋은 질문이네요, 저도 궁금했어요', 66),
  (16, '모히토요정', '이 레시피 즐겨찾기 했어요', 203),
  (16, '바텐더지망생', '저도 해 봤는데 정말 맛있어요!', 141),
  (16, '진토닉매니아', '이 레시피 즐겨찾기 했어요', 178),
  (16, '네그로니단', '비율 공유 감사합니다 👍', 362),
  (17, '논알콜파', '취향 차이라 몇 번 시도해 보시는 게 좋아요', 144),
  (17, '논알콜파', '레시피 게시판에 비슷한 글 있었어요', 345),
  (18, '라임러버', '사진 보니까 마시고 싶네요', 42),
  (18, '모히토요정', '비율 공유 감사합니다 👍', 56),
  (18, '시트러스', '주말에 바로 따라 해 볼게요', 141),
  (19, '홈바초보', '좋은 질문이네요, 저도 궁금했어요', 237),
  (19, '논알콜파', '마트보다 주류 전문점이 종류가 많아요', 20),
  (19, '모히토요정', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 177),
  (19, '주말칵테일', '좋은 질문이네요, 저도 궁금했어요', 99),
  (21, '주말칵테일', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 67),
  (21, '주말칵테일', '취향 차이라 몇 번 시도해 보시는 게 좋아요', 61),
  (22, '논알콜파', '이 레시피 즐겨찾기 했어요', 193),
  (22, '진토닉매니아', '이 레시피 즐겨찾기 했어요', 63),
  (22, '홈바초보', '사진 보니까 마시고 싶네요', 267),
  (23, '논알콜파', '마트보다 주류 전문점이 종류가 많아요', 173),
  (23, '홈바초보', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 94),
  (24, '주말칵테일', '이 레시피 즐겨찾기 했어요', 82),
  (24, '라임러버', '비율 공유 감사합니다 👍', 81),
  (24, '논알콜파', '주말에 바로 따라 해 볼게요', 123),
  (25, '위스키한잔', '맞아요, 저도 그 부분이 아쉬웠어요', 240),
  (25, '주말칵테일', '의견 남겨 주셔서 공감합니다', 6),
  (25, '홈바초보', '이건 개선되면 좋겠네요', 123),
  (26, '주말칵테일', '이 레시피 즐겨찾기 했어요', 184),
  (26, '진토닉매니아', '이 레시피 즐겨찾기 했어요', 8),
  (26, '위스키한잔', '비율 공유 감사합니다 👍', 236),
  (26, '시트러스', '저도 해 봤는데 정말 맛있어요!', 193),
  (27, '홈바초보', '사진 보니까 마시고 싶네요', 58),
  (27, '홈바초보', '이 레시피 즐겨찾기 했어요', 99),
  (27, '주말칵테일', '주말에 바로 따라 해 볼게요', 290),
  (27, '위스키한잔', '저도 해 봤는데 정말 맛있어요!', 132),
  (28, '논알콜파', '마트보다 주류 전문점이 종류가 많아요', 144),
  (28, '논알콜파', '좋은 질문이네요, 저도 궁금했어요', 184),
  (28, '바텐더지망생', '마트보다 주류 전문점이 종류가 많아요', 234),
  (29, '네그로니단', '저도 해 봤는데 정말 맛있어요!', 168),
  (29, '라임러버', '주말에 바로 따라 해 볼게요', 270),
  (29, '진토닉매니아', '이 레시피 즐겨찾기 했어요', 201),
  (29, '시트러스', '이 레시피 즐겨찾기 했어요', 135),
  (31, '네그로니단', '저도 해 봤는데 정말 맛있어요!', 142),
  (31, '위스키한잔', '저도 해 봤는데 정말 맛있어요!', 187),
  (31, '논알콜파', '이 레시피 즐겨찾기 했어요', 246),
  (32, '시트러스', '좋은 질문이네요, 저도 궁금했어요', 73),
  (32, '논알콜파', '레시피 게시판에 비슷한 글 있었어요', 190),
  (32, '홈바초보', '저는 이렇게 해요: 조금 줄여서 넣어 보세요', 206),
  (32, '시트러스', '취향 차이라 몇 번 시도해 보시는 게 좋아요', 185),
  (33, '주말칵테일', '맞아요, 저도 그 부분이 아쉬웠어요', 53),
  (33, '라임러버', '맞아요, 저도 그 부분이 아쉬웠어요', 184),
  (33, '위스키한잔', '저도 같은 문제 겪었어요', 55),
  (34, '시트러스', '레시피 게시판에 비슷한 글 있었어요', 141),
  (36, '논알콜파', '이건 개선되면 좋겠네요', 42),
  (36, '모히토요정', '맞아요, 저도 그 부분이 아쉬웠어요', 160),
  (36, '논알콜파', '맞아요, 저도 그 부분이 아쉬웠어요', 94),
  (36, '주말칵테일', '맞아요, 저도 그 부분이 아쉬웠어요', 196),
  (37, '주말칵테일', '저도 해 봤는데 정말 맛있어요!', 154),
  (37, '모히토요정', '비율 공유 감사합니다 👍', 158),
  (37, '위스키한잔', '저도 해 봤는데 정말 맛있어요!', 6),
  (38, '논알콜파', '저도 해 봤는데 정말 맛있어요!', 96),
  (38, '시트러스', '주말에 바로 따라 해 볼게요', 126),
  (38, '시트러스', '주말에 바로 따라 해 볼게요', 29),
  (38, '홈바초보', '저도 해 봤는데 정말 맛있어요!', 98),
  (41, '진토닉매니아', '주말에 바로 따라 해 볼게요', 51),
  (41, '모히토요정', '사진 보니까 마시고 싶네요', 133),
  (41, '바텐더지망생', '비율 공유 감사합니다 👍', 132),
  (41, '주말칵테일', '비율 공유 감사합니다 👍', 108),
  (42, '논알콜파', '마트보다 주류 전문점이 종류가 많아요', 74),
  (43, '위스키한잔', '이건 개선되면 좋겠네요', 50),
  (43, '시트러스', '맞아요, 저도 그 부분이 아쉬웠어요', 12),
  (43, '모히토요정', '저도 같은 문제 겪었어요', 44),
  (44, '진토닉매니아', '맞아요, 저도 그 부분이 아쉬웠어요', 1),
  (45, '주말칵테일', '저도 해 봤는데 정말 맛있어요!', 6),
  (45, '라임러버', '사진 보니까 마시고 싶네요', 8),
  (46, '시트러스', '마트보다 주류 전문점이 종류가 많아요', 16),
  (47, '네그로니단', '좋은 질문이네요, 저도 궁금했어요', 4),
  (48, '네그로니단', '이 레시피 즐겨찾기 했어요', 17),
  (49, '모히토요정', '주말에 바로 따라 해 볼게요', 7),
  (49, '주말칵테일', '사진 보니까 마시고 싶네요', 15)
) AS v(n, nickname, body, h)
JOIN seed_posts s ON s.n = v.n JOIN koktelo.users u ON u.nickname = v.nickname;

INSERT INTO koktelo.post_likes (user_id, post_id)
SELECT u.id, s.post_id FROM (VALUES
  (1, '진토닉매니아'),
  (1, '홈바초보'),
  (1, '바텐더지망생'),
  (1, '주말칵테일'),
  (1, '모히토요정'),
  (2, '논알콜파'),
  (3, '진토닉매니아'),
  (4, '홈바초보'),
  (5, '시트러스'),
  (5, '주말칵테일'),
  (6, '네그로니단'),
  (6, '위스키한잔'),
  (6, '라임러버'),
  (7, '네그로니단'),
  (7, '홈바초보'),
  (9, '주말칵테일'),
  (9, '바텐더지망생'),
  (9, '진토닉매니아'),
  (13, '라임러버'),
  (13, '논알콜파'),
  (15, '진토닉매니아'),
  (15, '라임러버'),
  (15, '바텐더지망생'),
  (15, '모히토요정'),
  (15, '홈바초보'),
  (15, '시트러스'),
  (16, '주말칵테일'),
  (16, '바텐더지망생'),
  (16, '네그로니단'),
  (16, '진토닉매니아'),
  (16, '위스키한잔'),
  (17, '홈바초보'),
  (17, '네그로니단'),
  (18, '모히토요정'),
  (19, '바텐더지망생'),
  (19, '논알콜파'),
  (19, '진토닉매니아'),
  (20, '진토닉매니아'),
  (20, '모히토요정'),
  (20, '바텐더지망생'),
  (21, '진토닉매니아'),
  (21, '주말칵테일'),
  (21, '위스키한잔'),
  (23, '라임러버'),
  (25, '바텐더지망생'),
  (25, '홈바초보'),
  (26, '진토닉매니아'),
  (26, '네그로니단'),
  (27, '진토닉매니아'),
  (27, '모히토요정'),
  (28, '시트러스'),
  (28, '위스키한잔'),
  (29, '위스키한잔'),
  (29, '주말칵테일'),
  (29, '홈바초보'),
  (30, '주말칵테일'),
  (30, '바텐더지망생'),
  (30, '진토닉매니아'),
  (30, '홈바초보'),
  (30, '논알콜파'),
  (30, '시트러스'),
  (31, '논알콜파'),
  (31, '진토닉매니아'),
  (31, '시트러스'),
  (32, '위스키한잔'),
  (32, '바텐더지망생'),
  (32, '시트러스'),
  (33, '논알콜파'),
  (33, '진토닉매니아'),
  (33, '네그로니단'),
  (34, '모히토요정'),
  (34, '네그로니단'),
  (34, '논알콜파'),
  (35, '홈바초보'),
  (36, '주말칵테일'),
  (37, '주말칵테일'),
  (37, '시트러스'),
  (38, '네그로니단'),
  (38, '시트러스'),
  (38, '바텐더지망생'),
  (38, '진토닉매니아'),
  (39, '모히토요정'),
  (40, '라임러버'),
  (41, '바텐더지망생'),
  (41, '진토닉매니아'),
  (41, '시트러스'),
  (42, '논알콜파'),
  (43, '바텐더지망생'),
  (44, '진토닉매니아'),
  (44, '바텐더지망생'),
  (45, '모히토요정'),
  (45, '네그로니단'),
  (45, '바텐더지망생'),
  (45, '시트러스'),
  (45, '진토닉매니아'),
  (46, '라임러버'),
  (46, '위스키한잔'),
  (47, '네그로니단'),
  (47, '모히토요정'),
  (49, '주말칵테일'),
  (49, '바텐더지망생'),
  (49, '모히토요정'),
  (50, '주말칵테일'),
  (50, '위스키한잔'),
  (50, '바텐더지망생')
) AS v(n, nickname)
JOIN seed_posts s ON s.n = v.n JOIN koktelo.users u ON u.nickname = v.nickname
ON CONFLICT DO NOTHING;

-- 레시피 게시판 글은 항상 유저 레시피 도감에 있다(1-Pager 024, V18과 같은 규칙)
INSERT INTO koktelo.cocktails (slug, source, recipe_post_id, name_ko, category_id, is_alcoholic, abv, abv_estimated)
SELECT 'recipe-' || p.id, 'community', p.id, r.name, r.category_id, (r.abv IS NULL OR r.abv > 0), r.abv, r.abv_estimated
FROM koktelo.post_recipes r JOIN koktelo.posts p ON p.id = r.post_id
WHERE p.id IN (SELECT post_id FROM seed_posts)
  AND NOT EXISTS (SELECT 1 FROM koktelo.cocktails c WHERE c.recipe_post_id = p.id);

-- 글의 댓글 수 · 좋아요 수를 실제 행에 맞춘다
UPDATE koktelo.posts p SET
  comment_count = (SELECT count(*) FROM koktelo.comments c WHERE c.post_id = p.id AND c.deleted_at IS NULL),
  like_count = (SELECT count(*) FROM koktelo.post_likes l WHERE l.post_id = p.id)
WHERE p.id IN (SELECT post_id FROM seed_posts);

-- 문의 8건: 민원 통계 시연용(비슷한 의견끼리 묶이도록 겹치는 주제 포함). AI 자동 답변 대기 상태로 넣는다.
INSERT INTO koktelo.support_tickets (author_id, title, body, created_at, updated_at)
SELECT u.id, v.title, v.body, now() - make_interval(hours => v.h), now() - make_interval(hours => v.h)
FROM (VALUES
  ('홈바초보', '앱이 가끔 느려요', '도감 목록을 넘길 때 가끔 버벅여요. 사진이 많아서 그런 걸까요?', 212),
  ('논알콜파', '무알코올 레시피를 더 늘려 주세요', '술을 못 마셔서 무알코올 칵테일을 주로 보는데 종류가 적어요.', 198),
  ('주말칵테일', '사진 업로드 오류', '레시피에 사진을 올리면 가끔 실패했다는 메시지가 떠요.', 189),
  ('시트러스', '재료로 검색하고 싶어요', '집에 있는 재료로 만들 수 있는 칵테일을 찾는 기능이 있으면 좋겠어요.', 383),
  ('네그로니단', '도수 표시 기준 문의', '같은 칵테일인데 글마다 도수가 달라서 어떤 걸 믿어야 할지 모르겠어요.', 13),
  ('모히토요정', '다크 모드 너무 좋아요', '밤에 보기 편해요. 혹시 글자 크기 조절 기능도 생길까요?', 29),
  ('라임러버', '비밀번호를 바꾸고 싶어요', '설정에서 비밀번호 변경은 어디서 하나요?', 425),
  ('바텐더지망생', '앱 버벅임', '관리자분들 확인 부탁드려요. 커뮤니티 목록 스크롤이 가끔 끊겨요.', 83)
) AS v(nickname, title, body, h)
JOIN koktelo.users u ON u.nickname = v.nickname;

COMMIT;

-- 확인
SELECT (SELECT count(*) FROM koktelo.users WHERE email LIKE '%@koktelo.test') AS demo_users,
       (SELECT count(*) FROM koktelo.posts) AS posts,
       (SELECT count(*) FROM koktelo.post_recipes) AS recipes,
       (SELECT count(*) FROM koktelo.comments) AS comments,
       (SELECT count(*) FROM koktelo.post_likes) AS likes,
       (SELECT count(*) FROM koktelo.support_tickets) AS tickets,
       (SELECT count(*) FROM koktelo.cocktails WHERE source = 'community') AS community_recipes;
