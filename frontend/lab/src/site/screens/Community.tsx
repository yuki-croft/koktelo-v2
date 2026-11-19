import { ArrowLeft, Camera, Heart, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { findCocktail } from '../../data/cocktails'
import { BOARDS, COMMENTS, findPost, POSTS, type Board } from '../../data/community'
import { CocktailCard, PostRow, Screen, SectionHead, DemoForm } from '../kit'

export function CommunityScreen() {
  const [board, setBoard] = useState<Board | '전체'>('전체')
  const column = POSTS.find((p) => p.board === '칼럼')
  const list = POSTS.filter((p) => board === '전체' || p.board === board)
  return (
    <Screen name="community">
      <header className="k-page-head">
        <h1 className="k-page-title">커뮤니티</h1>
        <p className="k-page-sub">레시피 · 질문 · 전문가 칼럼</p>
        <Link className="k-btn" data-tone="primary" to="/community/write">
          글쓰기
        </Link>
      </header>
      {column && (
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
      )}
      <section className="k-section k-section--board">
        <div className="k-tabs" role="tablist" aria-label="게시판">
          {(['전체', ...BOARDS] as const).map((b) => (
            <button key={b} type="button" role="tab" className="k-tab" aria-selected={board === b} onClick={() => setBoard(b)}>
              {b}
            </button>
          ))}
        </div>
        <div className="k-posts" role="tabpanel" aria-label={`${board} 글`}>
          {list.map((p) => (
            <PostRow key={p.id} post={p} />
          ))}
        </div>
      </section>
    </Screen>
  )
}

export function PostScreen() {
  const { id } = useParams()
  const post = findPost(id)
  const cocktail = post.cocktail ? findCocktail(post.cocktail) : null
  const [liked, setLiked] = useState(false)
  return (
    <Screen name="post">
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

export function WriteScreen() {
  const [board, setBoard] = useState<Board>('레시피')
  const [rows, setRows] = useState<Row[]>([
    { key: 1, name: '버번 위스키', amount: '50 ml' },
    { key: 2, name: '레몬즙', amount: '20 ml' },
  ])
  return (
    <Screen name="write">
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
          <input defaultValue="유자청으로 만든 겨울 사워" />
        </label>
        <label className="k-field">
          <span className="k-field-label">내용</span>
          <textarea rows={5} defaultValue="시럽 대신 유자청 한 숟갈. 위스키 사워의 비율을 그대로 두고 단맛만 바꿨다." />
        </label>
        {board === '레시피' && (
          <fieldset className="k-fieldset">
            <legend className="k-field-label">재료</legend>
            {rows.map((r, i) => (
              <div key={r.key} className="k-recipe-row">
                <label className="k-field">
                  <span className="k-sr">재료 {i + 1} 이름</span>
                  <input defaultValue={r.name} />
                </label>
                <label className="k-field k-field--short">
                  <span className="k-sr">재료 {i + 1} 양</span>
                  <input defaultValue={r.amount} />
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
    </Screen>
  )
}
