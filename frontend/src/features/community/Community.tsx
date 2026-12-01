import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import journalCover from '../../assets/reference-negroni.jpg'
import { Glass } from '../../design/glass/Glass'
import { FilterMenu } from '../../design/waterline/FilterMenu'
import { withParams } from '../../shared/api/client'
import { useResource, useSession } from '../../shared/api/queries'
import type { Board, ManagedBoard, Page, PostSummary } from '../../shared/api/types'
import { useListLocation } from '../../shared/location'
import { boards, dateText } from '../../shared/text'
import { AsyncData, Paging, Photo, State } from '../../shared/ui'

export function Community() {
  const { params, page, update, setPage } = useListLocation()
  const requestedBoard: Board = params.get('board') === 'questions' ? 'questions' : 'recipes'
  const boardConfig = useResource<ManagedBoard[]>('/boards')
  const visible = boardConfig.data?.filter((board) => board.enabled) ?? [
    { key: 'recipes' as const, name: boards.recipes },
    { key: 'questions' as const, name: boards.questions },
  ]
  const board = visible.find((item) => item.key === requestedBoard)?.key ?? visible[0]?.key
  const sort = params.get('sort') === 'popular' ? 'popular' : 'latest'
  const user = useSession()
  const result = useResource<Page<PostSummary>>(
    withParams('/posts', { board, page, size: 12, sort }),
    Boolean(board),
  )
  const writePath = `/community/write?board=${board}`
  const writeLink = user.data ? writePath : withParams('/login', { returnTo: writePath })
  const lead = result.data?.items[0]

  return (
    <div className="k-screen k-screen--community">
      <div className="wl-sectionhead">
        <h1>바 저널</h1>
        {board && (
          <Glass as={Link} variant="action" className="wl-action" to={writeLink}>
            글쓰기 <ArrowUpRight size={15} aria-hidden />
          </Glass>
        )}
      </div>
      <div className="wl-journal">
        <div>
          {board && (
            <div className="wl-journal-tools" role="group" aria-label="게시판 필터">
              <FilterMenu
                label="게시판"
                value={board}
                options={visible.map(({ key, name }) => ({
                  value: key,
                  label: name,
                }))}
                onChange={(next) => update('board', next === 'recipes' ? '' : next)}
              />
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
          )}
          {lead ? (
            <PostCard post={lead} featured />
          ) : (
            <div className="wl-story" aria-hidden>
              <Photo src={journalCover} className="wl-picture" alt="" lazy={false} />
            </div>
          )}
        </div>
        <section className="wl-journal-feed" aria-label="커뮤니티 게시글">
          {!board ? (
            <State title="지금 열려 있는 게시판이 없어요" />
          ) : (
            <AsyncData result={result} label="게시글을">
              {(data) =>
                data.items.length ? (
                  <>
                    {data.items.slice(1).map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                    <Paging page={data} onPage={setPage} />
                  </>
                ) : (
                  <State
                    title="아직 게시글이 없어요"
                    action={
                      <Link className="button button-glass" to={writeLink}>
                        첫 글 쓰기
                      </Link>
                    }
                  />
                )
              }
            </AsyncData>
          )}
        </section>
      </div>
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
          {boards[post.board]} · {featured ? post.author.nickname : dateText(post.createdAt)}
        </small>
        <h2>
          {post.title} <ArrowUpRight size={15} aria-hidden />
        </h2>
        {!featured && <p>{post.excerpt}</p>}
      </Link>
    </article>
  )
}
