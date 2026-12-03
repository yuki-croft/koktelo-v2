"""ERD dot 생성. 적용됨(V1~V3)과 예정을 색으로 구분한다."""
APPLIED, PLANNED, PENDING = "#DCEBFF", "#DFF5E1", "#EDEDED"
T = {}  # name -> (color, cluster, [(col, type, key)])
def t(name, color, cluster, cols): T[name] = (color, cluster, cols)

# 도감 (V1, V2)
t("cocktail_categories", APPLIED, "catalog", [("id","bigint","PK"),("slug","varchar(80)","UK"),("name","varchar(80)","UK"),("sort_order","int","")])
t("ingredient_categories", APPLIED, "catalog", [("id","bigint","PK"),("slug","varchar(80)","UK"),("name","varchar(80)","UK"),("sort_order","int","")])
t("ingredients", APPLIED, "catalog", [("id","bigint","PK"),("slug","varchar(180)","UK"),("name_ko","varchar(160)",""),("name_en","varchar(160)","UK"),("category_id","bigint","FK"),("is_alcoholic","boolean",""),("abv","numeric(5,2)",""),("image_url","varchar(500)",""),("description","text",""),("created_at / updated_at","timestamptz","")])
t("cocktails", APPLIED, "catalog", [("id","bigint","PK"),("slug","varchar(220)","UK"),("source","official | community",""),("external_id","varchar(40)","UK"),("name_ko / name_en","varchar(200)",""),("category_id","bigint","FK"),("glass_ko","varchar(80)",""),("is_alcoholic","boolean",""),("abv","numeric(5,2)",""),("abv_estimated","boolean",""),("description","text",""),("instructions_ko / _en","text","*"),("image_url","varchar(500)",""),("recipe_post_id","bigint","FK UK"),("created_at / updated_at","timestamptz","")])
t("cocktail_ingredients", APPLIED, "catalog", [("cocktail_id","bigint","PK FK"),("sort_order","int","PK"),("ingredient_id","bigint","FK"),("measure","varchar(120)",""),("measure_en","varchar(120)","")])

# 회원 (V3)
t("users", APPLIED, "account", [("id","bigint","PK"),("email","varchar(254)","UK"),("password_hash","varchar(100)",""),("nickname","varchar(20)","UK*"),("role","member | admin | master",""),("status","active | suspended | banned",""),("suspended_until","timestamptz",""),("created_at / updated_at","timestamptz","")])
t("password_reset_tokens", APPLIED, "account", [("id","bigint","PK"),("user_id","bigint","FK"),("token_hash","varchar(64)","UK"),("expires_at","timestamptz",""),("used_at","timestamptz",""),("created_at","timestamptz","")])
t("refresh_tokens", APPLIED, "account", [("id","bigint","PK"),("user_id","bigint","FK"),("family_id","uuid",""),("token_hash","varchar(64)","UK"),("expires_at","timestamptz",""),("rotated_at","timestamptz",""),("revoked_at","timestamptz",""),("created_at","timestamptz","")])
t("moderation_actions", PLANNED, "account", [("id","bigint","PK"),("target_user_id","bigint","FK"),("actor_id","bigint","FK"),("action","suspend | ban | restore | grant_admin | revoke_admin",""),("reason","varchar(240)",""),("suspended_until","timestamptz",""),("created_at","timestamptz","")])

# 즐겨찾기
t("favorite_cocktails", PLANNED, "favorite", [("user_id","bigint","PK FK"),("cocktail_id","bigint","PK FK"),("created_at","timestamptz","")])
t("favorite_recipes", PLANNED, "favorite", [("user_id","bigint","PK FK"),("post_id","bigint","PK FK"),("created_at","timestamptz","")])

# 커뮤니티
t("boards", PLANNED, "community", [("id","bigint","PK"),("key","recipes | questions","UK"),("name","varchar(40)",""),("description","varchar(160)",""),("enabled","boolean",""),("sort_order","int","")])
t("posts", PLANNED, "community", [("id","bigint","PK"),("board_id","bigint","FK"),("author_id","bigint","FK"),("title","varchar(120)",""),("body","text",""),("image_media_id","bigint","FK"),("hidden","boolean",""),("like_count","int",""),("comment_count","int",""),("deleted_at","timestamptz",""),("created_at / updated_at","timestamptz","")])
t("post_recipes", PLANNED, "community", [("post_id","bigint","PK FK"),("name","varchar(80)",""),("category_id","bigint","FK"),("abv","numeric(5,2)",""),("instructions","text (줄 = 단계)","")])
t("post_recipe_ingredients", PLANNED, "community", [("post_id","bigint","PK FK"),("sort_order","int","PK"),("ingredient_id","bigint","FK"),("amount","numeric(8,2) > 0",""),("unit","varchar(12)","")])
t("comments", PLANNED, "community", [("id","bigint","PK"),("post_id","bigint","FK"),("author_id","bigint","FK"),("body","varchar(1000)",""),("deleted_at","timestamptz",""),("created_at / updated_at","timestamptz","")])
t("post_likes", PLANNED, "community", [("user_id","bigint","PK FK"),("post_id","bigint","PK FK"),("created_at","timestamptz","")])
t("media", PLANNED, "community", [("id","bigint","PK"),("uploader_id","bigint","FK"),("storage_key","varchar(300)","UK"),("content_type","varchar(50)",""),("size_bytes","int",""),("created_at","timestamptz","")])
t("reports", PLANNED, "community", [("id","bigint","PK"),("post_id","bigint","FK"),("reporter_id","bigint","FK"),("reason","varchar(500)",""),("state","open | dismissed | actioned",""),("handled_by","bigint","FK"),("handled_at","timestamptz",""),("created_at","timestamptz","")])

# 고객 지원 · 알림
t("support_tickets", PLANNED, "support", [("id","bigint","PK"),("author_id","bigint","FK"),("title","varchar(120)",""),("body","text",""),("state","open | in_progress | resolved",""),("ai_reply_state","pending | complete | failed",""),("ai_attempts / ai_updated_at","int / timestamptz",""),("created_at / updated_at","timestamptz","")])
t("ticket_comments", PLANNED, "support", [("id","bigint","PK"),("ticket_id","bigint","FK"),("source","ai | staff",""),("staff_id","bigint","FK"),("body","text",""),("created_at","timestamptz","")])
t("opinion_groups", PLANNED, "support", [("id","bigint","PK"),("title","varchar(120)",""),("summary","text",""),("created_at / updated_at","timestamptz","")])
t("ticket_opinion_links", PLANNED, "support", [("ticket_id","bigint","PK FK"),("group_id","bigint","PK FK"),("created_at","timestamptz","")])
t("notifications", PLANNED, "support", [("id","bigint","PK"),("user_id","bigint","FK"),("type","comment | ticket_reply",""),("title","varchar(120)",""),("description","varchar(300)",""),("target_path","varchar(300)",""),("read_at","timestamptz",""),("created_at","timestamptz","")])

# 관계 (자식, 부모, 라벨) — 자식 N : 부모 1
R = [
 ("ingredients","ingredient_categories",""),("cocktails","cocktail_categories",""),
 ("cocktail_ingredients","cocktails",""),("cocktail_ingredients","ingredients",""),
 ("cocktails","posts","recipe_post_id (0..1)"),
 ("password_reset_tokens","users",""),("refresh_tokens","users",""),
 ("moderation_actions","users","target / actor"),
 ("favorite_cocktails","users",""),("favorite_cocktails","cocktails",""),
 ("favorite_recipes","users",""),("favorite_recipes","posts",""),
 ("posts","boards",""),("posts","users","author"),("posts","media","image"),
 ("post_recipes","posts","1:1"),("post_recipes","cocktail_categories",""),
 ("post_recipe_ingredients","post_recipes",""),("post_recipe_ingredients","ingredients",""),
 ("comments","posts",""),("comments","users",""),
 ("post_likes","posts",""),("post_likes","users",""),
 ("media","users","uploader"),
 ("reports","posts",""),("reports","users","reporter / handler"),
 ("support_tickets","users","author"),("ticket_comments","support_tickets",""),("ticket_comments","users","staff"),
 ("ticket_opinion_links","support_tickets",""),("ticket_opinion_links","opinion_groups",""),
 ("notifications","users",""),
]
CL = {"catalog":"도감 · V1 · V2","account":"회원 · 계정 · V3 · V4 · V8","favorite":"즐겨찾기 · V6","community":"커뮤니티 · V5","support":"고객 지원 · 알림 · V7"}
def nid(n): return n.split(" ")[0]
def esc(s): return s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
out=['digraph ERD {','graph [rankdir=LR, splines=ortho, nodesep=0.5, ranksep=1.1, fontname="Noto Sans CJK KR", fontsize=22, pad=0.4, bgcolor="white", labelloc=t, label=<<b>콕텔로 DB 구조 (koktelo 스키마)</b><br/><font point-size="14">파랑 = V1~V4(Supabase 적용) · 초록 = V5~V8(마이그레이션 작성, API 미구현) · 모든 테이블 RLS 사용<br/>PK 기본키 · FK 외래키 · UK 유일 · 선 끝 갈퀴 = 여러 개(N), 막대 = 하나(1) · UK* = lower(nickname) 유일 · instructions_ko * = 공식 칵테일만 필수(유저 레시피는 post_recipes 사용)</font>>];',
 'node [shape=plain, fontname="Noto Sans CJK KR", fontsize=11];','edge [color="#555555", arrowhead=crow, arrowtail=tee, dir=both, fontname="Noto Sans CJK KR", fontsize=10, fontcolor="#444444"];']
for c,label in CL.items():
    out.append(f'subgraph cluster_{c} {{ label=<<b>{label}</b>>; fontsize=16; style="rounded,dashed"; color="#999999";')
    for n,(color,cl,cols) in T.items():
        if cl!=c: continue
        rows="".join(f'<tr><td align="left">{esc(k)}</td><td align="left"><font color="#555555">{esc(ty)}</font></td><td align="left">{('<b>'+esc(key)+'</b>') if key else ' '}</td></tr>' for k,ty,key in cols)
        out.append(f'"{nid(n)}" [label=<<table border="1" cellborder="0" cellspacing="0" cellpadding="4" bgcolor="white"><tr><td colspan="3" bgcolor="{color}"><b>{esc(n)}</b></td></tr>{rows}</table>>];')
    out.append('}')
for a,b,l in R:
    out.append(f'"{b}" -> "{a}" [xlabel="{l}"];' if l else f'"{b}" -> "{a}";')
pass
out.append('}')
open('erd.dot','w',encoding='utf-8').write("\n".join(out))
print(len(T),"tables",len(R),"relations")
