import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight } from '../../shared/icons'
import coverA from '../../assets/reference-negroni.jpg'
import coverB from '../../assets/reference-mojito.jpg'
import coverC from '../../assets/reference-dry-martini.jpg'
import coverD from '../../assets/journal-cover.jpg'
import coverE from '../../assets/ingredients-cover.jpg'
import { Glass } from '../../design/glass/Glass'
import { FilterMenu } from '../../design/waterline/FilterMenu'
import { withParams } from '../../shared/api/client'
import { useResource, useSession } from '../../shared/api/queries'
import type { ManagedBoard, Page, PostSummary } from '../../shared/api/types'
import { useBoards } from '../../shared/boards'
import { useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, Photo, State, type Resource } from '../../shared/ui'

/** 글이 없는 게시판 옆 사진: 화면을 열 때마다 무작위로 하나 (1-Pager 019) */
const EMPTY_COVERS = [coverA, coverB, coverC, coverD, coverE]

const FIRST_SIZE = 6
const MORE_SIZE = 6

/**
 * 커뮤니티 메인 — 열려 있는 게시판을 위에서 아래로 나열한다 (1-Pager 017).
 * 글쓰기 · 정렬은 화면에 하나씩만 둔다(게시판마다 같은 버튼을 반복하지 않는다). 게시판 선택은 글쓰기 화면에서 한다.
 */
export function Community() {
  const { params, update } = useListLocation()
  const boards = useBoards()
  const visible = boards.list.filter((board) => board.enabled)
  const sort = params.get('sort') === 'popular' ? 'popular' : 'latest'
  const user = useSession()
  const writePath = '/community/write'
  const writeLink = user.data ? writePath : withParams('/login', { returnTo: writePath })

  return (
    <div className="k-screen k-screen--community">
      {/* 큰 '커뮤니티' 제목은 하단 독 · 탭 이름과 겹쳐 숨기고, 정렬 · 글쓰기를 한 줄에 둔다 (1-Pager 019) */}
      <h1 className="sr-only">커뮤니티</h1>
      {visible.length > 0 && (
        <div className="wl-community-bar">
          <div className="wl-journal-tools" role="group" aria-label="게시글 정렬">
            <FilterMenu
              label="정렬"
              value={sort}
              options={[
                { value: 'latest', label: '최신순' },
                { value: 'popular', label: '인기순' },
              ]}
              onChange={(next) => update('sort', next === 'latest' ? '' : next)}
            />
          </div>
          <Glass as={Link} variant="action" className="wl-action" to={writeLink}>
            글쓰기 <ArrowUpRight size={18} aria-hidden />
          </Glass>
        </div>
      )}
      {visible.length === 0 ? (
        <State title="지금 열려 있는 게시판이 없어요" />
      ) : (
        visible.map((board) => <BoardSection key={board.key} board={board} sort={sort} />)
      )}
    </div>
  )
}

function BoardSection({ board, sort }: { board: ManagedBoard; sort: 'latest' | 'popular' }) {
  const [size, setSize] = useState(FIRST_SIZE)
  const result = useResource<Page<PostSummary>>(
    withParams('/posts', { board: board.key, page: 0, size, sort }),
  )
  const titleId = `board-${board.key}`
  const lead = result.data?.items[0]
  const [cover] = useState(() => EMPTY_COVERS[Math.floor(Math.random() * EMPTY_COVERS.length)] ?? coverA)

  return (
    <section className="wl-board" aria-labelledby={titleId}>
      <header className="wl-board-head">
        <h2 id={titleId}>{board.name}</h2>
        {board.description && <p>{board.description}</p>}
        {result.data && <small>글 {result.data.totalElements}개</small>}
      </header>
      <div className="wl-journal">
        <div>
          {lead ? (
            <PostCard post={lead} featured />
          ) : (
            <div className="wl-story" aria-hidden>
              <Photo src={cover} className="wl-picture" alt="" lazy={false} />
            </div>
          )}
        </div>
        <BoardFeed result={result} boardName={board.name} onMore={() => setSize(Math.min(100, size + MORE_SIZE))} />
      </div>
    </section>
  )
}

function BoardFeed({
  result,
  boardName,
  onMore,
}: {
  result: Resource<Page<PostSummary>>
  boardName: string
  onMore: () => void
}) {
  return (
    <div className="wl-journal-feed">
      <AsyncData result={result} label="게시글을">
        {(data) =>
          data.items.length ? (
            <>
              {data.items.slice(1).map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
              {data.totalElements > data.items.length && (
                <button type="button" className="button button-glass wl-board-more" onClick={onMore}>
                  {boardName} 글 더 보기
                </button>
              )}
            </>
          ) : (
            <State
              title="아직 게시글이 없어요"
              description="위의 글쓰기에서 이 게시판을 골라 첫 글을 남겨 보세요."
            />
          )
        }
      </AsyncData>
    </div>
  )
}

function PostCard({ post, featured = false }: { post: PostSummary; featured?: boolean }) {
  const path = `/community/posts/${encodeURIComponent(post.id)}`
  return (
    <article className={featured ? 'wl-story wl-post-card' : 'wl-entry wl-post-card'}>
      <Link to={path}>
        {featured && <Photo src={post.imageUrl} alt="" className="wl-picture" lazy={false} />}
        <small>
          {post.author.nickname} · {dateText(post.createdAt)}
        </small>
        <h3>
          {post.title} <ArrowUpRight size={18} aria-hidden />
        </h3>
        {!featured && <p>{post.excerpt}</p>}
      </Link>
    </article>
  )
}
