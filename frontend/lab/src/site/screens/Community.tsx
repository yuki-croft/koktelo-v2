import { ArrowLeft, Camera, Heart, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { findCocktail } from '../../data/cocktails'
import { BOARDS, COMMENTS, findPost, POSTS, type Board } from '../../data/community'
import { CocktailCard, DemoForm, PostRow, Screen, SectionHead } from '../kit'
import { usePageLayout } from '../usePageLayout'

/**
 * 커뮤니티 — 구조 셋 (site/layout.ts)
 *   feed     이번 주 칼럼 → 게시판 탭 → 글 목록
 *   split    왼쪽 게시판 목록 고정, 오른쪽 칼럼과 글
 *   columns  탭 없이 게시판마다 한 열씩 나란히
 */
export function CommunityScreen() {
  const layout = usePageLayout('community')
  const [board, setBoard] = useState<Board | '전체'>('전체')
  const column = POSTS.find((p) => p.board === '칼럼')
  const list = POSTS.filter((p) => board === '전체' || p.board === board)

  const head = (
    <header className="k-page-head">
      <h1 className="k-page-title">커뮤니티</h1>
      <p className="k-page-sub">레시피 · 질문 · 전문가 칼럼</p>
      <Link className="k-btn" data-tone="primary" to="/community/write">
        글쓰기
      </Link>
    </header>
  )
  const columnSection = column && (
    <section className="k-section k-section--column">
      <SectionHead no="01" title="이번 주 칼럼" />
      <Link className="k-column" to={`/community/posts/${column.id}`}>
        <span className="k-column-title">{column.title}</span>
        <span className="k-column-excerpt">{column.excerpt}</span>
        <span className="k-column-author">
          {column.author} <span className="k-badge">전문가</span>
        </span>
      </Link>
    </section>
  )
  const tabs = (
    <div className="k-tabs" role="tablist" aria-label="게시판" aria-orientation={layout === 'split' ? 'vertical' : 'horizontal'}>
      {(['전체', ...BOARDS] as const).map((b) => (
        <button key={b} type="button" role="tab" className="k-tab" aria-selected={board === b} onClick={() => setBoard(b)}>
          {b}
          {layout === 'split' && <span className="k-tab-sub">{b === '전체' ? POSTS.length : POSTS.filter((p) => p.board === b).length}</span>}
        </button>
      ))}
    </div>
  )
  const posts = (
    <div className="k-posts" role="tabpanel" aria-label={`${board} 글`}>
      {list.map((p) => (
        <PostRow key={p.id} post={p} />
      ))}
    </div>
  )

  if (layout === 'columns') {
    return (
      <Screen name="community" layout={layout}>
        {head}
        <div className="k-board-columns">
          {BOARDS.map((b) => (
            <section key={b} className="k-board-column" aria-label={`${b} 게시판`}>
              <h2 className="k-section-title">{b}</h2>
              <div className="k-posts">
                {POSTS.filter((p) => p.board === b).map((p) => (
                  <PostRow key={p.id} post={p} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </Screen>
    )
  }

  if (layout === 'split') {
    return (
      <Screen name="community" layout={layout}>
        {head}
        <nav className="k-board-nav" aria-label="게시판 고르기">
          {tabs}
        </nav>
        <div className="k-board-main">
          {board === '전체' && columnSection}
          <section className="k-section k-section--board">{posts}</section>
        </div>
      </Screen>
    )
  }

  return (
    <Screen name="community" layout={layout}>
      {head}
      {columnSection}
      <section className="k-section k-section--board">
        {tabs}
        {posts}
      </section>
    </Screen>
  )
}

/** 게시글 — single(본문 → 칵테일 → 댓글) · aside(본문 옆에 칵테일과 댓글) */
export function PostScreen() {
  const layout = usePageLayout('post')
  const { id } = useParams()
  const post = findPost(id)
  const cocktail = post.cocktail ? findCocktail(post.cocktail) : null
  const [liked, setLiked] = useState(false)
  return (
    <Screen name="post" layout={layout}>
      <Link className="k-back" to="/community">
        <ArrowLeft aria-hidden="true" size={18} /> 커뮤니티
      </Link>
      <article className="k-article">
        <span className="k-eyebrow">{post.board}</span>
        <h1 className="k-article-title">{post.title}</h1>
        <p className="k-article-meta">
          <span className="k-post-author" data-role={post.role}>
            {post.author}
            {post.role === '전문가' && <span className="k-badge">전문가</span>}
          </span>
          <span>{post.ago}</span>
        </p>
        <div className="k-article-body">
          {post.body.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
        <button type="button" className="k-btn" data-tone="quiet" aria-pressed={liked} onClick={() => setLiked((v) => !v)}>
          <Heart aria-hidden="true" size={18} /> 좋아요 {post.likes + (liked ? 1 : 0)}
        </button>
      </article>
      {cocktail && (
        <section className="k-section k-section--linked">
          <SectionHead title="이 글의 칵테일" />
          <div className="k-grid k-grid--single">
            <CocktailCard cocktail={cocktail} index={0} />
          </div>
        </section>
      )}
      <section className="k-section k-section--comments">
        <SectionHead title={`댓글 ${COMMENTS.length}`} />
        <ul className="k-comments">
          {COMMENTS.map((c) => (
            <li key={c.text} className="k-comment">
              <span className="k-post-author" data-role={c.role}>
                {c.author}
                {c.role === '전문가' && <span className="k-badge">전문가</span>}
              </span>
              <p>{c.text}</p>
              <span className="k-dim">{c.ago}</span>
            </li>
          ))}
        </ul>
        <DemoForm className="k-form k-form--inline">
          <label className="k-field">
            <span className="k-field-label">댓글</span>
            <input placeholder="댓글을 남겨 주세요" />
          </label>
          <button type="submit" className="k-btn" data-tone="primary">
            등록
          </button>
        </DemoForm>
      </section>
    </Screen>
  )
}

interface Row {
  key: number
  name: string
  amount: string
}

/** 글쓰기 — single(양식만) · aside(양식 옆에 올라갈 모양 그대로 미리보기) */
export function WriteScreen() {
  const layout = usePageLayout('write')
  const [board, setBoard] = useState<Board>('레시피')
  const [title, setTitle] = useState('유자청으로 만든 겨울 사워')
  const [body, setBody] = useState('시럽 대신 유자청 한 숟갈. 위스키 사워의 비율을 그대로 두고 단맛만 바꿨다.')
  const [rows, setRows] = useState<Row[]>([
    { key: 1, name: '버번 위스키', amount: '50 ml' },
    { key: 2, name: '레몬즙', amount: '20 ml' },
  ])
  return (
    <Screen name="write" layout={layout}>
      <header className="k-page-head">
        <h1 className="k-page-title">글쓰기</h1>
        <p className="k-page-sub">화면만 보는 시험 사이트 — 저장되지 않아요</p>
      </header>
      <DemoForm className="k-form">
        <div className="k-segment" role="group" aria-label="게시판">
          {BOARDS.filter((b) => b !== '칼럼').map((b) => (
            <button key={b} type="button" aria-pressed={board === b} onClick={() => setBoard(b)}>
              {b}
            </button>
          ))}
        </div>
        <label className="k-field">
          <span className="k-field-label">제목</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="k-field">
          <span className="k-field-label">내용</span>
          <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        {board === '레시피' && (
          <fieldset className="k-fieldset">
            <legend className="k-field-label">재료</legend>
            {rows.map((r, i) => (
              <div key={r.key} className="k-recipe-row">
                <label className="k-field">
                  <span className="k-sr">재료 {i + 1} 이름</span>
                  <input
                    value={r.name}
                    onChange={(e) => {
                      const name = e.target.value
                      setRows((list) => list.map((x) => (x.key === r.key ? { ...x, name } : x)))
                    }}
                  />
                </label>
                <label className="k-field k-field--short">
                  <span className="k-sr">재료 {i + 1} 양</span>
                  <input
                    value={r.amount}
                    onChange={(e) => {
                      const amount = e.target.value
                      setRows((list) => list.map((x) => (x.key === r.key ? { ...x, amount } : x)))
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="k-icon-btn"
                  aria-label={`재료 ${i + 1} 빼기`}
                  onClick={() => setRows((list) => list.filter((x) => x.key !== r.key))}
                >
                  <Minus aria-hidden="true" size={18} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="k-btn"
              data-tone="text"
              onClick={() => setRows((list) => [...list, { key: Date.now(), name: '', amount: '' }])}
            >
              <Plus aria-hidden="true" size={18} /> 재료 추가
            </button>
          </fieldset>
        )}
        <button type="button" className="k-attach">
          <Camera aria-hidden="true" size={20} /> 사진 1장 붙이기
        </button>
        <div className="k-actions">
          <button type="submit" className="k-btn" data-tone="primary">
            올리기
          </button>
          <Link className="k-btn" data-tone="quiet" to="/community">
            취소
          </Link>
        </div>
      </DemoForm>
      {layout === 'aside' && (
        <aside className="k-write-preview" aria-label="미리보기">
          <p className="k-eyebrow">미리보기 · {board}</p>
          <article className="k-article">
            <h2 className="k-article-title">{title || '제목 없음'}</h2>
            <p className="k-article-meta">
              <span className="k-post-author">나</span>
              <span>방금</span>
            </p>
            <div className="k-article-body">
              <p>{body || '내용을 쓰면 여기에 그대로 보입니다.'}</p>
              {board === '레시피' && rows.length > 0 && (
                <ul className="k-ingredients">
                  {rows.map((r) => (
                    <li key={r.key}>
                      <span className="k-ing-name">{r.name || '재료'}</span>
                      <span className="k-ing-amount">{r.amount}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        </aside>
      )}
    </Screen>
  )
}
