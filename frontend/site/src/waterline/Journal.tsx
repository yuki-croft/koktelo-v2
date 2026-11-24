import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { ArrowUpRight, Eye, Heart, PenLine } from 'lucide-react'
import { BOARDS, COMMENTS, POSTS, ME, findPost } from '../data/community'
import { findCocktail } from '../data/cocktails'
import { Screen } from '../common/kit'
import { ChoiceRail, DrinkLink, FilePhoto, Picture } from './kit'
import { FilterMenu } from './FilterMenu'
import { useLibrary } from './library'
import { IngredientName, IngredientText } from './IngredientGuide'
import { useTheme, type ThemeContextValue } from '@ds/theme/ThemeContext'
import { useQuality, type QualityContextValue } from '@ds/quality/QualityContext'
type ThemePref = ThemeContextValue['pref']
type QualityPref = QualityContextValue['pref']

function PostHeading({ id, title }: { id: number; title: string }) {
  return (
    <h2 className="wl-post-heading">
      <IngredientText>{title}</IngredientText>
      <Link className="wl-stretched-link" to={`/community/posts/${id}`} aria-label={title}>
        <ArrowUpRight size={16} aria-hidden />
      </Link>
    </h2>
  )
}

export function Community() {
  const [board, setBoard] = useState('전체')
  const entries = POSTS.filter((p) => board === '전체' || p.board === board)
  const [lead, ...rest] = entries
  return (
    <Screen name="community">
      <div className="wl-sectionhead">
        <h1>바 저널</h1>
        <Glass as={Link} variant="action" className="wl-action" to="/community/write">
          글쓰기 ↗
        </Glass>
      </div>
      <div className="wl-journal">
        <div>
          <FilterMenu
            label="게시판"
            value={board}
            options={['전체', ...BOARDS]}
            onChange={setBoard}
          />
          {lead && (
            <div key={board} className="wl-story wl-linked-card wl-enter">
              <Picture c={findCocktail(lead.cocktail)} />
              <small>
                {lead.board} · {lead.author}
              </small>
              <PostHeading id={lead.id} title={lead.title} />
            </div>
          )}
        </div>
        <section key={board} className="wl-enter">
          {rest.map((p) => (
            <div key={p.id} className="wl-entry wl-linked-card">
              <small>
                {p.board} · {p.ago}
              </small>
              <PostHeading id={p.id} title={p.title} />
              <p>
                <IngredientText>{p.excerpt}</IngredientText>
              </p>
            </div>
          ))}
        </section>
      </div>
    </Screen>
  )
}
export function Post() {
  const { id } = useParams()
  return <Article key={id} id={id} />
}
function Article({ id }: { id?: string }) {
  const p = findPost(id),
    c = findCocktail(p.cocktail)
  const [liked, setLiked] = useState(false),
    [text, setText] = useState(''),
    [comments, setComments] = useState<string[]>([])
  return (
    <Screen name="post">
      <Link className="wl-link-action" to="/community">
        ← 바 저널
      </Link>
      <div className="wl-detail">
        <aside>
          <Picture c={c}>
            <Glass
              as="button"
              variant="control"
              className="wl-bookmark"
              aria-label="좋아요"
              aria-pressed={liked}
              onClick={() => setLiked(!liked)}
            >
              <Heart fill={liked ? 'currentColor' : 'none'} />
            </Glass>
          </Picture>
          <DrinkLink c={c} />
        </aside>
        <article>
          <small>
            {p.board} · {p.author} · {p.ago}
          </small>
          <h1>
            <IngredientText>{p.title}</IngredientText>
          </h1>
          {p.body.map((t) => (
            <p key={t}>
              <IngredientText>{t}</IngredientText>
            </p>
          ))}
          <small aria-live="polite">좋아요 {p.likes + Number(liked)}</small>
          <h2>댓글</h2>
          {(p.id === 1 ? COMMENTS : []).map((r) => (
            <p className="wl-comment" key={r.author}>
              <strong>{r.author}</strong>
              <IngredientText>{r.text}</IngredientText>
            </p>
          ))}
          {comments.map((t, i) => (
            <p key={i} className="wl-comment">
              <strong>나</strong>
              <IngredientText>{t}</IngredientText>
            </p>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (text.trim()) {
                setComments([...comments, text.trim()])
                setText('')
              }
            }}
          >
            <label>
              시연 댓글
              <input required value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <Glass as="button" variant="action" className="wl-action" type="submit">
              추가
            </Glass>
          </form>
        </article>
      </div>
    </Screen>
  )
}
export function Write() {
  const [preview, setPreview] = useState(false),
    [title, setTitle] = useState(''),
    [body, setBody] = useState(''),
    [board, setBoard] = useState('레시피'),
    [photo, setPhoto] = useState(''),
    [ingredients, setIngredients] = useState(''),
    [boardOpen, setBoardOpen] = useState(false),
    [done, setDone] = useState(false)
  return (
    <Screen name="write">
      <div className="wl-sectionhead">
        <h1>글쓰기</h1>
        <Link className="wl-link-action" to="/community">
          저널로 ↗
        </Link>
      </div>
      <div className="wl-desk">
        <aside>
          <small>바 저널</small>
          <h2>
            <IngredientText>{title || '새 기록'}</IngredientText>
          </h2>
          <p>
            {board} · {ME.name}
          </p>
          <ChoiceRail
            appearance="editor"
            label="편집 모드"
            items={['작성', '미리보기']}
            icons={[PenLine, Eye]}
            selected={preview ? '미리보기' : '작성'}
            refract={!boardOpen}
            onSelect={(item) => setPreview(item === '미리보기')}
          />
        </aside>
        <form
          className="wl-enter"
          hidden={preview}
          onChange={() => setDone(false)}
          onSubmit={(e) => {
            e.preventDefault()
            setDone(true)
          }}
        >
          <FilterMenu
            label="게시판"
            value={board}
            options={BOARDS.filter((x) => x !== '칼럼')}
            refract={false}
            onOpenChange={setBoardOpen}
            onChange={(v) => {
              setBoard(v)
              setDone(false)
            }}
          />
          <label>
            제목
            <input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            본문
            <textarea rows={5} required value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          {board === '레시피' && (
            <label>
              재료와 분량
              <textarea
                rows={2}
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
              />
            </label>
          )}
          <FilePhoto onFile={setPhoto} />
          <Glass as="button" variant="action" className="wl-action" type="submit">
            등록 시연
          </Glass>
          <p role="status">{done ? '등록 화면을 확인했어요. 글은 공개되지 않아요.' : ''}</p>
        </form>
        {preview && (
          <article className="wl-proof wl-enter">
            <small>미리보기 · {board}</small>
            <h2>
              <IngredientText>{title || '제목 없음'}</IngredientText>
            </h2>
            {photo && <img src={photo} alt="첨부 사진" />}
            <p>
              <IngredientText>{body || '작성한 내용이 여기에 표시돼요.'}</IngredientText>
            </p>
            {board === '레시피' && ingredients && (
              <p>
                <IngredientText>{ingredients}</IngredientText>
              </p>
            )}
          </article>
        )}
      </div>
    </Screen>
  )
}
const THEME_CHOICES: [string, ThemePref][] = [
  ['시스템', 'system'],
  ['라이트', 'light'],
  ['다크', 'dark'],
]
/** 모드는 리퀴드(맑은 유리 · 굴절) · 틴트(짙은 흰 유리 · 굴절 없음) 둘. 틴트 = 품질 standard */
const QUALITY_CHOICES: [string, QualityPref][] = [
  ['자동', 'auto'],
  ['리퀴드', 'liquid'],
  ['틴트', 'standard'],
]
function labelOf<T extends string>(choices: [string, T][], value: T): string {
  return choices.find(([, v]) => v === value)?.[0] ?? choices[0]![0]
}
function valueOf<T extends string>(choices: [string, T][], label: string): T {
  return choices.find(([l]) => l === label)?.[1] ?? choices[0]![1]
}
/** 화면 설정 — 테마(라이트 · 다크)와 유리 모드. 이 브라우저에 저장된다 */
function ScreenSettings() {
  const theme = useTheme()
  const quality = useQuality()
  return (
    <section className="wl-settings" aria-labelledby="wl-settings-title">
      <h2 id="wl-settings-title">화면 설정</h2>
      <ChoiceRail
        appearance="library"
        label="테마"
        items={THEME_CHOICES.map(([l]) => l)}
        selected={labelOf(THEME_CHOICES, theme.pref)}
        refract={false}
        onSelect={(l) => theme.setPref(valueOf(THEME_CHOICES, l))}
      />
      <ChoiceRail
        appearance="library"
        label="유리 모드"
        items={QUALITY_CHOICES.map(([l]) => l)}
        selected={labelOf(QUALITY_CHOICES, quality.pref)}
        refract={false}
        onSelect={(l) => quality.setPref(valueOf(QUALITY_CHOICES, l))}
      />
    </section>
  )
}
export function Me() {
  const { saved } = useLibrary()
  const [tab, setTab] = useState('저장한 잔')
  return (
    <Screen name="me">
      <div className="wl-profile">
        <small>내 바 · {ME.since}부터</small>
        <h1>{ME.name}</h1>
        <ChoiceRail
          appearance="library"
          label="내 바 보기"
          items={['저장한 잔', '보유 재료']}
          selected={tab}
          onSelect={setTab}
        />
      </div>
      {tab === '저장한 잔' ? (
        <section key={tab} className="wl-enter">
          <h2>저장한 잔 {saved.length}</h2>
          <div className="wl-shelf">
            {saved.map((s) => (
              <DrinkLink key={s} c={findCocktail(s)} />
            ))}
          </div>
          {!saved.length && (
            <Link className="wl-link-action" to="/cocktails">
              도감에서 잔 고르기 ↗
            </Link>
          )}
        </section>
      ) : (
        <section key={tab} className="wl-enter">
          <h2>보유 재료</h2>
          <ul className="wl-pantry">
            {ME.bar.map((i) => (
              <li key={i}>
                <IngredientName name={i} />
              </li>
            ))}
          </ul>
          <Link className="wl-link-action" to="/recommend">
            이 재료로 찾기 ↗
          </Link>
        </section>
      )}
      <ScreenSettings />
    </Screen>
  )
}
export function Login() {
  const [sent, setSent] = useState(false)
  return (
    <Screen name="login">
      <div className="wl-login">
        <Picture c={findCocktail('dry-martini')} />
        <Glass variant="sheet" className="wl-sign">
          <h1>로그인</h1>
          <p>디자인 시연에는 예시 계정을 사용해요.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setSent(true)
            }}
          >
            <label>
              이메일
              <input type="email" defaultValue="guest@example.com" required autoComplete="off" />
            </label>
            <label>
              비밀번호
              <input type="password" required defaultValue="sampleonly" autoComplete="off" />
            </label>
            <Glass as="button" variant="action" className="wl-action" type="submit">
              로그인 시연
            </Glass>
          </form>
          <div role="status">
            {sent && (
              <Link className="wl-link-action" to="/me">
                시연 프로필 열기 ↗
              </Link>
            )}
          </div>
          <Link className="wl-link-action" to="/">
            둘러보기
          </Link>
        </Glass>
      </div>
    </Screen>
  )
}
