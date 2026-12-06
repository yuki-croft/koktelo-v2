import { Link } from 'react-router'
import { segment, withParams } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type { BoardOpinions, Page, SentimentCount, TopicPost } from '../../shared/api/types'
import { boardName, useBoards } from '../../shared/boards'
import { useListLocation } from '../../shared/location'
import { dateText, numberText } from '../../shared/text'
import { AsyncData, PageHeading, Paging, State } from '../../shared/ui'
import { sentimentLabel, sentimentShare } from './sentimentShare'

/** 관리자 · 게시판 여론 통계(1-Pager 023): AI가 묶은 화제와 글 분위기 */

type Update = (key: string, value: string) => void
type Topic = BoardOpinions['topics'][number]

export function AdminOpinions() {
  const { params, page, update, setPage } = useListLocation()
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const topic = params.get('topic')
  const stats = useResource<BoardOpinions>(withParams('/admin/community/opinions', { from, to }))
  const chosen = stats.data?.topics.find((item) => item.id === topic)

  return (
    <div className="admin-screen">
      <PageHeading title="여론 통계" description="기간 내 게시글을 AI가 화제별로 묶고, 글마다 분위기를 매겨 보여 줍니다." />
      <OpinionPeriod from={from} to={to} update={update} />
      <AsyncData result={stats} label="여론 통계를">
        {(data) => (
          <>
            <OpinionMetrics data={data} />
            <TopicList data={data} topic={topic} update={update} />
            {chosen && <TopicPosts topic={chosen} from={from} to={to} page={page} setPage={setPage} />}
          </>
        )}
      </AsyncData>
    </div>
  )
}

function OpinionPeriod({ from, to, update }: { from: string; to: string; update: Update }) {
  return (
    <div className="admin-filters">
      <label className="field">
        시작일
        <input type="date" max={to || undefined} value={from} onChange={(event) => update('from', event.target.value)} />
      </label>
      <label className="field">
        종료일
        <input type="date" min={from || undefined} value={to} onChange={(event) => update('to', event.target.value)} />
      </label>
    </div>
  )
}

function OpinionMetrics({ data }: { data: BoardOpinions }) {
  const share = sentimentShare(data.sentiment)
  return (
    <>
      <div className="metrics">
        <div>
          전체 게시글<strong>{numberText(data.totalPosts)}개</strong>
        </div>
        <div>
          화제<strong>{numberText(data.topics.length)}개</strong>
        </div>
        <div>
          분석 대기<strong>{numberText(data.unclassifiedCount)}개</strong>
        </div>
      </div>
      <section className="stats-sheet">
        <h2>전체 분위기</h2>
        {share.rated ? <SentimentBar counts={data.sentiment} /> : <p className="muted">아직 분위기를 매긴 글이 없어요.</p>}
      </section>
    </>
  )
}

function SentimentBar({ counts }: { counts: SentimentCount }) {
  const share = sentimentShare(counts)
  const parts = (['positive', 'neutral', 'negative'] as const).filter((key) => share[key] > 0)
  return (
    <div className="sentiment">
      <div className="sentiment-bar" role="img" aria-label={parts.map((key) => `${sentimentLabel[key]} ${share[key]}%`).join(', ')}>
        {parts.map((key) => (
          <span key={key} data-tone={key} style={{ flexGrow: share[key] }} />
        ))}
      </div>
      <ul className="sentiment-legend">
        {(['positive', 'neutral', 'negative'] as const).map((key) => (
          <li key={key} data-tone={key}>
            {sentimentLabel[key]} <strong>{share[key]}%</strong> <small>{numberText(counts[key])}개</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

function TopicList({ data, topic, update }: { data: BoardOpinions; topic: string | null; update: Update }) {
  return (
    <section className="stats-sheet">
      <h2>화제별 여론</h2>
      {data.topics.length ? (
        <ul className="group-list">
          {data.topics.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={topic === item.id}
                onClick={() => update('topic', topic === item.id ? '' : item.id)}
              >
                <div>
                  <strong>{item.title}</strong>
                  <span>{numberText(item.postCount)}개</span>
                </div>
                <p>{item.summary}</p>
                <SentimentBar counts={item} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <State title="아직 분석된 화제가 없어요" description="AI가 새 글을 10분마다 묶어요." />
      )}
      <p className="muted stats-note">한 글이 여러 화제에 들어갈 수 있어요.</p>
    </section>
  )
}

type TopicPostsProps = { topic: Topic; from: string; to: string; page: number; setPage: (page: number) => void }

function TopicPosts({ topic, from, to, page, setPage }: TopicPostsProps) {
  const { list: boards } = useBoards()
  const posts = useResource<Page<TopicPost>>(
    withParams(`/admin/community/opinions/topics/${segment(topic.id)}/posts`, { from, to, page, size: 12 }),
  )
  return (
    <section className="stats-sheet">
      <h2>{topic.title} · 관련 글</h2>
      <AsyncData result={posts} label="관련 글을">
        {(data) => (
          <>
            <ul className="record-list">
              {data.items.map((post) => (
                <li key={post.id}>
                  <Link to={`/community/posts/${segment(post.id)}`}>
                    <strong>{post.title}</strong>
                    <small>
                      {boardName(boards, post.board)} · {post.authorNickname} · {dateText(post.createdAt)}
                      {post.sentiment ? ` · ${sentimentLabel[post.sentiment]}` : ''}
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
    </section>
  )
}
