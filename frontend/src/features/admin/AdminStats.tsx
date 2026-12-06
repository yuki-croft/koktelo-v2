import { segment, withParams } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type { Page, SupportStatistics, TicketSummary } from '../../shared/api/types'
import { useListLocation } from '../../shared/location'
import { numberText } from '../../shared/text'
import { AsyncData, PageHeading, Paging, State } from '../../shared/ui'
import { TicketRows } from '../support/Support'

/** 관리자 · 민원 통계 화면 */

type Update = (key: string, value: string) => void
type Group = SupportStatistics['groups'][number]

export function SupportStats() {
  const { params, page, update, setPage } = useListLocation()
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const group = params.get('group')
  const stats = useResource<SupportStatistics>(withParams('/admin/support/stats', { from, to }))
  const chosen = stats.data?.groups.find((item) => item.id === group)

  return (
    <div className="admin-screen">
      <PageHeading title="민원 통계" description="기간 내 문의를 비슷한 의견끼리 묶어 살펴봅니다." />
      <StatsPeriod from={from} to={to} update={update} />
      <AsyncData result={stats} label="민원 통계를">
        {(data) => (
          <>
            <StatsMetrics data={data} />
            <GroupList data={data} group={group} update={update} />
            {chosen && <GroupEvidence group={chosen} from={from} to={to} page={page} setPage={setPage} />}
          </>
        )}
      </AsyncData>
    </div>
  )
}

function StatsPeriod({ from, to, update }: { from: string; to: string; update: Update }) {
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

function StatsMetrics({ data }: { data: SupportStatistics }) {
  return (
    <div className="metrics">
      <div>
        전체 문의<strong>{numberText(data.totalTickets)}건</strong>
      </div>
      <div>
        의견 그룹<strong>{numberText(data.groups.length)}개</strong>
      </div>
      <div>
        분류 대기<strong>{numberText(data.unclassifiedCount)}건</strong>
      </div>
    </div>
  )
}

function GroupList({ data, group, update }: { data: SupportStatistics; group: string | null; update: Update }) {
  return (
    <section className="stats-sheet">
      <h2>의견별 문의</h2>
      {data.groups.length ? (
        <ul className="group-list">
          {data.groups.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={group === item.id}
                onClick={() => update('group', group === item.id ? '' : item.id)}
              >
                <div>
                  <strong>{item.title}</strong>
                  <span>{numberText(item.ticketCount)}건</span>
                </div>
                <p>{item.summary}</p>
                {data.totalTickets > 0 && (
                  <meter
                    value={Math.min(data.totalTickets, item.ticketCount)}
                    max={data.totalTickets}
                    aria-label={`${item.title} 문의 건수`}
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <State title="아직 분류된 의견이 없어요" />
      )}
      <p className="muted stats-note">여러 의견이 담긴 문의는 두 개 이상의 그룹에 포함될 수 있어요.</p>
    </section>
  )
}

type EvidenceProps = { group: Group; from: string; to: string; page: number; setPage: (page: number) => void }

function GroupEvidence({ group, from, to, page, setPage }: EvidenceProps) {
  const evidence = useResource<Page<TicketSummary>>(
    withParams(`/admin/support/stats/groups/${segment(group.id)}/tickets`, { from, to, page, size: 12 }),
  )
  return (
    <section className="stats-sheet">
      <h2>{group.title} · 관련 문의</h2>
      <AsyncData result={evidence} label="관련 문의를">
        {(data) => (
          <>
            <TicketRows tickets={data.items} prefix="/admin/support" />
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
    </section>
  )
}
