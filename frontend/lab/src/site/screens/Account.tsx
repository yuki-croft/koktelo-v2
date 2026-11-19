import { Camera, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { COCKTAILS, findCocktail } from '../../data/cocktails'
import { ME } from '../../data/community'
import { CardGrid, DemoForm, Photo, Screen, SectionHead } from '../kit'
import { usePageLayout } from '../usePageLayout'

type Mode = 'photo' | 'bar' | 'words'
const MODES: { key: Mode; label: string; sub: string }[] = [
  { key: 'photo', label: '사진 분위기', sub: '사진 한 장의 분위기로' },
  { key: 'bar', label: '내 재료', sub: '지금 가진 재료로' },
  { key: 'words', label: '말로 찾기', sub: '지금 기분을 한 문장으로' },
]
const ALL_INGREDIENTS = ['진', '화이트 럼', '테킬라', '버번 위스키', '보드카', '캄파리', '스위트 베르무트', '라임즙', '레몬즙', '설탕 시럽', '소다수', '민트']
const PROMPTS = ['비 오는 밤에 혼자 천천히', '여름 오후, 가볍고 상쾌하게', '쌉쌀한 식전주']

/**
 * 추천 — 구조 셋 (site/layout.ts)
 *   tabs   탭으로 한 방법씩, 아래 결과
 *   steps  세 방법을 1 · 2 · 3으로 한 페이지에 차례로, 결과는 맨 아래
 *   split  왼쪽 세로 방법 목록, 오른쪽 입력과 결과
 */
export function RecommendScreen() {
  const layout = usePageLayout('recommend')
  const [mode, setMode] = useState<Mode>('photo')
  const [have, setHave] = useState<string[]>(['진', '캄파리', '스위트 베르무트', '라임즙'])
  const [words, setWords] = useState(PROMPTS[0] ?? '')
  const matches = COCKTAILS.map((c) => {
    const needed = c.ingredients.filter((i) => i.ml !== undefined).map((i) => i.name)
    const hit = needed.filter((n) => have.includes(n)).length
    return { c, missing: needed.length - hit }
  })
    .filter((m) => m.missing <= 1)
    .sort((a, b) => a.missing - b.missing)
    .map((m) => m.c)
  // 한 페이지 차례 구조에서는 재료가 가장 구체적인 결과라 재료 기준으로 보여 준다
  const resultMode: Mode = layout === 'steps' ? 'bar' : mode
  const results = resultMode === 'bar' ? matches : ['negroni', 'old-fashioned', 'boulevardier'].map((s) => findCocktail(s))

  const panels: Record<Mode, ReactNode> = {
    photo: (
      <div className="k-drop">
        <Camera aria-hidden="true" size={28} />
        <p className="k-drop-title">사진 한 장을 올리면 그 분위기에 맞는 잔을 찾아요</p>
        <p className="k-dim">시연: 아래 결과는 준비된 세트입니다</p>
        <button type="button" className="k-btn" data-tone="primary">
          사진 고르기
        </button>
      </div>
    ),
    bar: (
      <div className="k-chips" role="group" aria-label="가진 재료">
        {ALL_INGREDIENTS.map((name) => (
          <button
            key={name}
            type="button"
            className="k-chip"
            aria-pressed={have.includes(name)}
            onClick={() => setHave((list) => (list.includes(name) ? list.filter((x) => x !== name) : [...list, name]))}
          >
            {name}
          </button>
        ))}
      </div>
    ),
    words: (
      <DemoForm className="k-form">
        <label className="k-field">
          <span className="k-field-label">지금 어떤 한 잔이 필요해요?</span>
          <textarea rows={2} value={words} onChange={(e) => setWords(e.target.value)} />
        </label>
        <div className="k-chips" role="group" aria-label="예시 문장">
          {PROMPTS.map((p) => (
            <button key={p} type="button" className="k-chip" aria-pressed={words === p} onClick={() => setWords(p)}>
              {p}
            </button>
          ))}
        </div>
      </DemoForm>
    ),
  }

  const resultSection = (
    <section className="k-section k-section--results">
      <SectionHead
        title={resultMode === 'bar' ? `지금 만들 수 있는 ${results.length}잔` : '이런 잔은 어때요'}
        sub={resultMode === 'bar' ? '재료가 하나 모자란 잔까지 보여 줍니다' : undefined}
      />
      {results.length > 0 ? <CardGrid items={results} className="k-grid--row" /> : <p className="k-empty">재료를 몇 가지 더 골라 보세요.</p>}
    </section>
  )

  return (
    <Screen name="recommend" layout={layout}>
      <header className="k-page-head">
        <h1 className="k-page-title">추천</h1>
        <p className="k-page-sub">사진의 분위기, 가진 재료, 지금 기분으로 고르기</p>
      </header>
      {layout === 'steps' ? (
        <>
          {MODES.map((m, i) => (
            <section key={m.key} className="k-section k-section--method">
              <SectionHead no={String(i + 1).padStart(2, '0')} title={m.label} sub={m.sub} />
              {panels[m.key]}
            </section>
          ))}
          {resultSection}
        </>
      ) : (
        <>
          <div className="k-tabs" role="tablist" aria-label="추천 방법" aria-orientation={layout === 'split' ? 'vertical' : 'horizontal'}>
            {MODES.map((m) => (
              <button key={m.key} type="button" role="tab" className="k-tab" aria-selected={mode === m.key} onClick={() => setMode(m.key)}>
                {m.label}
                {layout === 'split' && <span className="k-tab-sub">{m.sub}</span>}
              </button>
            ))}
          </div>
          <div className="k-recommend-body">
            <div className="k-panel" role="tabpanel" aria-label={MODES.find((m) => m.key === mode)?.label}>
              {panels[mode]}
            </div>
            {resultSection}
          </div>
        </>
      )}
    </Screen>
  )
}

/** 마이 — stack(위아래 차례) · aside(왼쪽 프로필 고정, 오른쪽 내용) */
export function MeScreen() {
  const layout = usePageLayout('me')
  const favorites = ME.favorites.map((s) => findCocktail(s))
  return (
    <Screen name="me" layout={layout}>
      <header className="k-profile">
        <span className="k-avatar" aria-hidden="true">
          {ME.name.slice(0, 1)}
        </span>
        <div>
          <h1 className="k-page-title">{ME.name}</h1>
          <p className="k-page-sub">
            {ME.role} 회원 · {ME.since}부터
          </p>
        </div>
        <dl className="k-facts">
          <div>
            <dt>글</dt>
            <dd>{ME.stats.posts}</dd>
          </div>
          <div>
            <dt>리뷰</dt>
            <dd>{ME.stats.reviews}</dd>
          </div>
          <div>
            <dt>즐겨찾기</dt>
            <dd>{ME.stats.favorites}</dd>
          </div>
        </dl>
      </header>
      <section className="k-section k-section--bar">
        <SectionHead no="01" title="내 바" sub={`재료 ${ME.bar.length}가지`} more={{ to: '/recommend', label: '이 재료로 추천' }} />
        <div className="k-tags">
          {ME.bar.map((b) => (
            <span key={b} className="k-tag">
              {b}
            </span>
          ))}
        </div>
      </section>
      <section className="k-section k-section--favorites">
        <SectionHead no="02" title="즐겨찾기" />
        <CardGrid items={favorites} className="k-grid--row" />
      </section>
      <section className="k-section k-section--settings">
        <SectionHead no="03" title="설정" />
        <ul className="k-settings">
          <li>
            <span>디자인 · 화면 테마 · 품질</span>
            <Link to="/design">디자인 페이지에서 바꾸기</Link>
          </li>
          <li>
            <Link to="/login">로그아웃</Link>
          </li>
        </ul>
      </section>
    </Screen>
  )
}

/** 로그인 — center(가운데 한 칸) · split(칵테일 사진 · 양식 2단) */
export function LoginScreen() {
  const layout = usePageLayout('login')
  const hero = findCocktail('negroni')
  return (
    <Screen name="login" layout={layout}>
      {layout === 'split' && <Photo className="k-auth-photo" src={hero.photo} alt="" eager />}
      <div className="k-auth">
        <Sparkles aria-hidden="true" size={28} className="k-auth-mark" />
        <h1 className="k-page-title">콕텔로에 로그인</h1>
        <p className="k-page-sub">시험 사이트 — 아무 값이나 넣어도 들어가지 않아요</p>
        <DemoForm className="k-form">
          <label className="k-field">
            <span className="k-field-label">이메일</span>
            <input type="email" autoComplete="off" placeholder="name@example.com" />
          </label>
          <label className="k-field">
            <span className="k-field-label">비밀번호</span>
            <input type="password" autoComplete="off" />
          </label>
          <button type="submit" className="k-btn" data-tone="primary">
            로그인
          </button>
          <Link className="k-btn" data-tone="text" to="/">
            둘러보기만 할게요
          </Link>
        </DemoForm>
      </div>
    </Screen>
  )
}
