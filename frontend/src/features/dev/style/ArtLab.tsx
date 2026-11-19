import { Pause, Play, RotateCcw, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { Glass } from '../../../design-system/glass/Glass'
import styles from './ArtLab.module.css'
import { photo } from './photos'

/**
 * D-012 (토론 중) — 현대미술 방향 후보 (Claude 안 C1~C4).
 * 사용자(2026-11-19): "도전적이면서 현대미술과 같은 느낌을 잘 살리는 디자인으로 후보를 만들어 … 기본적으로 리퀴드
 * 글래스 디자인을 포함하되 디자인적으로 필요없으면 제외 가능".
 * 각 후보 = 한 작가 · 운동의 원리 하나를 칵테일 상세의 실제 콘텐츠(사진 · 이름 · 재료 · 단계 · 주 행동)에 적용.
 * 색 면 금지(D-011 M-5) · 토큰 색만 · 굵기 400/500 · backdrop-filter는 design-system Glass만.
 * 칵테일 유래 · 수치는 시연용 (전해지는 이야기 수준).
 */

type Brief = {
  principle: string
  relation: string
  states: string
  dropped: string
  glass: string
  risk: string
}

function Candidate({
  id,
  no,
  title,
  artist,
  brief,
  children,
}: {
  id: string
  no: string
  title: string
  artist: string
  brief: Brief
  children: React.ReactNode
}) {
  return (
    <article className={styles.candidate} aria-labelledby={`${id}-title`} data-art={id}>
      <header className={styles.brief}>
        <p className={styles.briefNo}>{no}</p>
        <h3 id={`${id}-title`} className={styles.briefTitle}>
          {title}
        </h3>
        <p className={styles.briefArtist}>{artist}</p>
        <dl className={styles.briefList}>
          <dt>원리</dt>
          <dd>{brief.principle}</dd>
          <dt>콘텐츠 관계</dt>
          <dd>{brief.relation}</dd>
          <dt>전후 상태</dt>
          <dd>{brief.states}</dd>
          <dt>리퀴드 글래스</dt>
          <dd>{brief.glass}</dd>
          <dt>덜어낸 것</dt>
          <dd>{brief.dropped}</dd>
          <dt>실패 조건</dt>
          <dd>{brief.risk}</dd>
        </dl>
      </header>
      <div className={styles.stage}>{children}</div>
    </article>
  )
}

/* =====================================================================
 * C1 진열장 — 화이트 큐브
 * ===================================================================== */
const ROOMS = ['재료', '만드는 법', '맛'] as const

function Vitrine() {
  const raw = useId()
  const edge = `edge${raw.replace(/[^a-zA-Z0-9]/g, '')}`
  const [room, setRoom] = useState(0)
  return (
    <div className={styles.vitrine}>
      <div
        className={styles.case}
        onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
          const r = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty(
            '--sheen',
            `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`,
          )
        }}
        onPointerLeave={(e) => e.currentTarget.style.removeProperty('--sheen')}
      >
        <svg className={styles.defs} aria-hidden focusable="false">
          <filter id={edge}>
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={1} seed={2} />
            <feDisplacementMap
              in="SourceGraphic"
              scale={14}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
        <img className={styles.caseImage} src={photo(2)} alt="네그로니 — 큰 얼음 위 오렌지 껍질" />
        {/* 유리 두께 — 가장자리 띠에서만 사진이 휜다 */}
        <img
          className={styles.caseEdge}
          src={photo(2)}
          alt=""
          aria-hidden
          style={{ filter: `url(#${edge})` }}
        />
        <span className={styles.caseSheen} aria-hidden />
      </div>

      <div className={styles.wallLabel}>
        <p className={styles.labelName}>네그로니</p>
        <p className={styles.labelOrigin}>Negroni, 1919 · 피렌체</p>
        <p className={styles.labelMedium}>진, 캄파리, 스위트 베르무트, 큰 얼음 위 오렌지 껍질</p>
        <p className={styles.labelSize}>90 ml · 24%</p>
        <p className={styles.labelNote}>
          아메리카노에 소다 대신 진을 넣어 달라던 한 손님에게서 시작됐다고 전해진다.
        </p>
      </div>

      <nav className={styles.rooms} aria-label="전시실">
        {ROOMS.map((r, i) => (
          <button
            key={r}
            type="button"
            className={styles.room}
            aria-current={i === room ? 'true' : undefined}
            onClick={() => setRoom(i)}
          >
            <span className={styles.roomNo}>{i + 1}</span>
            {r}
          </button>
        ))}
      </nav>

      <button type="button" className={styles.guide}>
        <Play size={14} aria-hidden />
        따라 만들기 · 4단계 55초
      </button>
    </div>
  )
}

/* =====================================================================
 * C2 지시문 악보 — 플럭서스
 * ===================================================================== */
const STEPS = [
  { text: '잔에 큰 얼음 하나를 넣는다.', sec: 5, mark: 'ice' },
  { text: '진, 캄파리, 베르무트를 같은 양씩 붓는다.', sec: 15, mark: 'pour' },
  { text: '바 스푼으로 서른 번 젓는다.', sec: 30, mark: 'stir' },
  { text: '오렌지 껍질을 비틀어 향을 뿌린다.', sec: 5, mark: 'twist' },
] as const
const TOTAL = STEPS.reduce((s, x) => s + x.sec, 0)
/** 단계별 시작 시각(초) */
const STARTS = STEPS.map((_, i) => STEPS.slice(0, i).reduce((s, x) => s + x.sec, 0))
/** 시연은 실제 시간의 5배 빠르게 — 실제 앱은 1배 */
const DEMO_SPEED = 5

function Mark({ kind }: { kind: (typeof STEPS)[number]['mark'] }) {
  // 그래픽 악보 기호 — 동작마다 다른 모양 (선 색은 글자색)
  if (kind === 'ice')
    return (
      <svg viewBox="0 0 40 20" preserveAspectRatio="xMidYMid meet" aria-hidden>
        <rect x="12" y="3" width="14" height="14" rx="2" />
      </svg>
    )
  if (kind === 'pour')
    return (
      <svg viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden>
        <path d="M0 6 H120 M0 10 H120 M0 14 H120" />
      </svg>
    )
  if (kind === 'stir')
    return (
      <svg viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden>
        <path d="M0 10 Q7.5 0 15 10 T30 10 T45 10 T60 10 T75 10 T90 10 T105 10 T120 10 T135 10 T150 10 T165 10 T180 10 T195 10 T210 10 T225 10 T240 10" />
      </svg>
    )
  return (
    <svg viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden>
      <path d="M2 16 L10 4 L18 16 L26 4 L34 16" />
    </svg>
  )
}

function Score() {
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const now = useRef(0)

  function seek(value: number) {
    now.current = value
    setT(value)
  }

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (stamp: number) => {
      const next = Math.min(now.current + ((stamp - last) / 1000) * DEMO_SPEED, TOTAL)
      last = stamp
      now.current = next
      setT(next)
      if (next >= TOTAL) {
        setPlaying(false)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const starts = STARTS
  let current = 0
  starts.forEach((s, i) => {
    if (t >= s) current = i
  })
  const done = t >= TOTAL

  return (
    <div className={styles.score}>
      <p className={styles.scoreTitle}>
        네그로니를 위한 지시문 <span>— {TOTAL}초, 한 사람</span>
      </p>
      <ol className={styles.steps}>
        {STEPS.map((s, i) => (
          <li key={s.text} aria-current={!done && i === current ? 'step' : undefined}>
            <button
              type="button"
              className={styles.stepJump}
              onClick={() => {
                seek(starts[i] ?? 0)
              }}
            >
              <span className={styles.stepNo}>{i + 1}</span>
              <span className={styles.stepText}>{s.text}</span>
              <span className={styles.stepSec}>{s.sec}초</span>
            </button>
          </li>
        ))}
      </ol>

      <div className={styles.staff} style={{ '--p': t / TOTAL } as CSSProperties}>
        <div className={styles.staffMarks} aria-hidden>
          {STEPS.map((s, i) => (
            <span
              key={s.mark}
              className={styles.staffSeg}
              style={{ flexGrow: s.sec }}
              data-past={t >= (starts[i] ?? 0) + s.sec || undefined}
            >
              <Mark kind={s.mark} />
            </span>
          ))}
        </div>
        <Glass
          as="button"
          type="button"
          variant="control"
          className={styles.playhead}
          aria-label={done ? '처음부터' : playing ? '멈춤' : '수행 시작'}
          onClick={() => {
            if (done) {
              seek(0)
              setPlaying(true)
            } else setPlaying((p) => !p)
          }}
        >
          {done ? (
            <RotateCcw size={18} aria-hidden />
          ) : playing ? (
            <Pause size={18} aria-hidden />
          ) : (
            <Play size={18} aria-hidden />
          )}
        </Glass>
      </div>
      <p className={styles.scoreClock} aria-live="off">
        {Math.floor(t)}초 / {TOTAL}초 <span>시연 ×{DEMO_SPEED}</span>
      </p>
    </div>
  )
}

/* =====================================================================
 * C3 유리 구슬 — 올라퍼 엘리아슨
 * ===================================================================== */
const SPOTS = [
  { name: '오렌지 껍질', note: '비틀어 향을 뿌린 뒤 잔 가장자리에 건다', x: 0.47, y: 0.3 },
  { name: '큰 얼음', note: '천천히 녹아 쓴맛을 둥글게 만든다', x: 0.4, y: 0.47 },
  { name: '진 · 캄파리 · 베르무트', note: '같은 양 30 ml씩 — 붉은 호박색', x: 0.5, y: 0.66 },
] as const
const NEAR = 0.1

function Orb() {
  const stage = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x: 0.72, y: 0.22 })
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [dragging, setDragging] = useState(false)

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const near = SPOTS.findIndex((s) => Math.hypot(s.x - pos.x, (s.y - pos.y) * 1.25) < NEAR)
  const spot = near >= 0 ? SPOTS[near] : undefined

  function moveTo(e: PointerEvent<HTMLElement>) {
    const el = stage.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setPos({
      x: Math.min(0.92, Math.max(0.08, (e.clientX - r.left) / r.width)),
      y: Math.min(0.92, Math.max(0.08, (e.clientY - r.top) / r.height)),
    })
  }

  return (
    <div className={styles.orbWrap}>
      <div
        ref={stage}
        className={styles.orbStage}
        data-dragging={dragging || undefined}
        style={
          {
            '--ox': pos.x,
            '--oy': pos.y,
            '--w': `${size.w}px`,
            '--h': `${size.h}px`,
          } as CSSProperties
        }
        onPointerDown={(e) => {
          moveTo(e)
          setDragging(true)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (dragging) moveTo(e)
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <img className={styles.orbPhoto} src={photo(2)} alt="네그로니" draggable={false} />
        <span className={styles.orb} aria-hidden>
          {/* 실제 유리구슬처럼 — 확대되고 위아래가 뒤집힌 상 */}
          <span className={styles.orbInner}>
            <img src={photo(2)} alt="" draggable={false} />
          </span>
        </span>
        <span
          className={styles.orbNote}
          data-on={spot ? true : undefined}
          data-above={pos.y > 0.6 || undefined}
          aria-hidden
        >
          {spot ? (
            <>
              <b>{spot.name}</b>
              {spot.note}
            </>
          ) : null}
        </span>
      </div>
      <p className={styles.orbHint}>
        구슬을 끌어 잔을 들여다보세요 · 아래 재료를 누르면 구슬이 굴러갑니다
      </p>
      <ul className={styles.orbList}>
        {SPOTS.map((s, i) => (
          <li key={s.name}>
            <button
              type="button"
              aria-pressed={near === i}
              onClick={() => setPos({ x: s.x, y: s.y })}
            >
              {s.name}
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.srOnly} aria-live="polite">
        {spot ? `${spot.name}: ${spot.note}` : ''}
      </p>
    </div>
  )
}

/* =====================================================================
 * C4 절개 — 루치오 폰타나
 * ===================================================================== */
function Cut() {
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.cut} data-open={open || undefined}>
      <p className={styles.cutName}>
        네그로니
        <span>Negroni</span>
      </p>
      <div className={styles.cutField}>
        <img className={styles.cutPhoto} src={photo(2)} alt="네그로니" />
        <span className={styles.cutDepth} aria-hidden />
        {!open && (
          <button
            type="button"
            className={styles.cutOpen}
            aria-label="네그로니 열어 보기"
            onClick={() => setOpen(true)}
          />
        )}
        {open && (
          <div className={styles.cutInfo}>
            <p>진 30 · 캄파리 30 · 베르무트 30</p>
            <button type="button" className={styles.cutClose} onClick={() => setOpen(false)}>
              <X size={18} aria-hidden />
              닫기
            </button>
          </div>
        )}
      </div>
      <p className={styles.cutMeta}>
        <span>쓴맛 4/5</span>
        <span>1919</span>
      </p>
    </div>
  )
}

export function ArtLab() {
  return (
    <section className={styles.lab} aria-labelledby="sg-art-title" id="sg-art">
      <header className={styles.labHead}>
        <h2 id="sg-art-title" className={styles.labTitle}>
          현대미술 방향 후보 · Claude 안
        </h2>
        <p className={styles.labLead}>
          D-012 토론 중 · 모두 같은 칵테일(네그로니)의 상세 요소 · 각 후보는 작가 · 운동의 원리
          하나를 칵테일 콘텐츠에 적용했습니다. 사용자 평가용 — 결정 아님.
        </p>
      </header>

      <Candidate
        id="c1"
        no="C1"
        title="진열장"
        artist="화이트 큐브 · 미니멀리즘 전시"
        brief={{
          principle:
            '작품은 여백과 벽 캡션만으로 위계가 선다. 액자 · 상자 없이 거리와 글자 크기만.',
          relation:
            '사진 = 작품, 정보 = 벽 캡션(이름 · 원어와 연도 · 재료를 "매체"처럼 · 용량과 도수를 "크기"처럼 · 유래 한 줄). 탭 = 전시실 번호.',
          states:
            '손끝이 지나가면 진열장 유리에 사선 반사가 따라 미끄러진다. 전시실 번호가 바뀌면 밑줄이 옮겨 간다.',
          glass: '사진을 덮는 진열장 유리. 굴절은 가장자리 띠에서만(유리 두께), 가운데는 맑게.',
          dropped:
            '카드 · 칩 · 아이콘 버튼 · 별점. 주 행동도 큰 버튼이 아니라 오디오 가이드 같은 글자 링크.',
          risk: '여백이 많아 모바일 첫 화면 정보가 부족할 수 있다. "도전적"이기보다 점잖게 읽힐 위험.',
        }}
      >
        <Vitrine />
      </Candidate>

      <Candidate
        id="c2"
        no="C2"
        title="지시문 악보"
        artist="플럭서스 지시문 · 존 케이지의 그래픽 악보"
        brief={{
          principle: '작품이 사물이 아니라 "수행할 지시문"이다. 시간은 악보처럼 가로로 그려진다.',
          relation:
            '레시피 = 지시문. 단계 문장이 주인공이고, 각 단계의 실제 시간이 악보 칸 길이가 된다(젓기 30초가 가장 길다). 동작마다 다른 기호.',
          states:
            '재생하면 유리 재생 헤드가 악보 위를 지나가고, 지나간 기호는 흐려지며 지금 단계 문장만 진해진다. 단계를 누르면 그 시점으로.',
          glass: '재생 헤드 하나 — 지나가는 악보 기호를 렌즈가 휘게 해 "지금"을 보여 준다.',
          dropped: '사진(이 장면에서는). 체크박스 · 진행률 막대 · 타이머 숫자 크게 보이기.',
          risk: '손이 젖은 상태로 화면을 볼 때 문장이 길면 읽기 어렵다. 사진이 없어 차갑게 느껴질 수 있다.',
        }}
      >
        <Score />
      </Candidate>

      <Candidate
        id="c3"
        no="C3"
        title="유리 구슬"
        artist="올라퍼 엘리아슨 · 유리 구체와 렌즈"
        brief={{
          principle: '보는 행위 자체가 작품이 된다. 구체 렌즈는 세상을 확대하고 거꾸로 보여 준다.',
          relation:
            '사진 위 유리 구슬로 잔을 들여다본다. 구슬이 오렌지 껍질 · 얼음 · 술에 닿으면 그 재료 이름과 역할이 각주처럼 떠오른다.',
          states:
            '끌면 구슬 속 상이 뒤집혀 따라오고, 재료 버튼을 누르면 구슬이 그 자리로 굴러간다(키보드도 가능).',
          glass: '주인공. 앱의 리퀴드 글래스를 "실제 렌즈"로 쓰는 유일한 후보.',
          dropped: '재료 목록의 표 · 아이콘. 재료는 사진 속 위치로 설명한다.',
          risk: '처음 보는 사람이 구슬을 움직일 줄 모를 수 있다(발견성). 작은 화면에서 손가락이 구슬을 가린다.',
        }}
      >
        <Orb />
      </Candidate>

      <Candidate
        id="c4"
        no="C4"
        title="절개"
        artist="루치오 폰타나 · 공간 개념"
        brief={{
          principle: '평면을 칼로 베어 그 뒤의 공간을 드러낸다. 하나의 자국이 전부다.',
          relation:
            '화면(종이)에 사선 칼자국 하나 — 그 틈으로 칵테일이 보인다. 이름은 종이 위에 타자처럼. 틈을 누르면 벌어져 사진 전체가 열린다.',
          states:
            '가만히 두면 틈이 숨 쉬듯 조금 벌어진다. 누르면 칼자국이 사진 전체로 열리고, 닫으면 다시 한 줄로.',
          glass: '뺐다 — 칼자국이 이미 깊이를 만들어 유리를 더하면 겹친다.',
          dropped: '사진 액자 · 둥근 모서리 · 카드 테두리. 처음에는 사진의 대부분을 숨긴다.',
          risk: '목록에서 사진이 거의 안 보여 고르기가 어려워진다. 칼자국 각도가 반복되면 장식이 된다.',
        }}
      >
        <Cut />
      </Candidate>
    </section>
  )
}
