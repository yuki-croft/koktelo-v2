import { ArrowRight, ChevronRight, Minus, Plus } from 'lucide-react'
import { useId, useState, type CSSProperties, type PointerEvent } from 'react'
import { Glass } from '../../../design-system/glass/Glass'
import styles from './ReferenceLab.module.css'
import { photo } from './photos'

/**
 * D-011 2차 — 레퍼런스 학습 시안 (docs/ux/research/R-001-reference-study.md).
 * 1차 후보 A~E는 "빈 판 위의 같은 위젯을 다시 칠한 것"이었다. 여기서는 요소를 **콘텐츠(사진 · 글자) 위에서,
 * 콘텐츠와 엮어서** 만든다. 각 시안은 패턴 하나(P1~P8)를 실험한다. 어느 것도 확정이 아니다.
 * 사진 위 색은 사진 자신(흐린 복사본 · 변위 필터)에서 온다 — 색 값은 토큰만, backdrop-filter 없음.
 * 수치는 시연용 가상 값.
 */

/** 손끝 위치 (-0.5 ~ 0.5) — 글자/사진 시차에 쓴다 */
function trackPointer(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3))
  e.currentTarget.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3))
}

function resetPointer(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.removeProperty('--px')
  e.currentTarget.style.removeProperty('--py')
}

function Study({
  no,
  title,
  pattern,
  source,
  children,
}: {
  no: string
  title: string
  pattern: string
  source: string
  children: React.ReactNode
}) {
  return (
    <section className={styles.study}>
      <header className={styles.studyHead}>
        <span className={styles.studyNo}>{no}</span>
        <h4 className={styles.studyTitle}>{title}</h4>
        <p className={styles.studyPattern}>{pattern}</p>
        <p className={styles.studySource}>참고 · {source}</p>
      </header>
      {children}
    </section>
  )
}

/* ---- R1 사진이 녹아 이름이 된다 (P3) ---- */
function MeltCard() {
  const raw = useId()
  const id = `melt${raw.replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <button type="button" className={styles.melt}>
      <svg className={styles.defs} aria-hidden focusable="false">
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.045" numOctaves={2} seed={4} />
          <feDisplacementMap
            in="SourceGraphic"
            scale={34}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <img className={styles.meltImage} src={photo(2)} alt="" />
      <span className={styles.meltBand} aria-hidden>
        <img
          src={photo(2)}
          alt=""
          style={{ filter: `url(#${id}) saturate(1.3) brightness(0.86)` }}
        />
      </span>
      <span className={styles.meltText}>
        <span className={styles.meltName}>네그로니</span>
        <span className={styles.meltMeta}>진 · 캄파리 · 베르무트 — 24%</span>
      </span>
    </button>
  )
}

/* ---- R2 사진의 색을 빌린 유리 행동 (P2 · P8) ---- */
function BorrowedCta() {
  return (
    <div className={styles.borrow}>
      <img className={styles.borrowImage} src={photo(0)} alt="" />
      {/* 같은 사진의 흐린 복사본을 버튼 모양으로 잘라 — 버튼 색이 그 아래 사진에서 온다 */}
      <img className={styles.borrowTint} src={photo(0)} alt="" aria-hidden />
      <button type="button" className={styles.borrowButton}>
        <span>이 잔 만들기</span>
        <span className={styles.chevrons} aria-hidden>
          <ChevronRight size={18} />
          <ChevronRight size={18} />
          <ChevronRight size={18} />
        </span>
      </button>
    </div>
  )
}

/* ---- R3 손으로 표시한 선택 (P6) ---- */
const PANTRY = [
  { name: '화이트 럼', note: '' },
  { name: '라임', note: '바텐더 추천 — 즙은 바로 짜서' },
  { name: '민트', note: '' },
  { name: '설탕 시럽', note: '' },
  { name: '탄산수', note: '' },
] as const

/** 손으로 그린 고리 — 끝이 살짝 겹치게 한 바퀴 반 */
const LOOP = 'M6 24 C4 8 52 2 92 10 C104 14 100 34 70 38 C40 42 6 38 4 26 C3 18 18 9 38 7'

function HandMarks() {
  const [have, setHave] = useState<ReadonlySet<string>>(new Set(['라임']))
  return (
    <ul className={styles.hand}>
      {PANTRY.map((it, i) => {
        const on = have.has(it.name)
        return (
          <li key={it.name}>
            <button
              type="button"
              aria-pressed={on}
              className={styles.handItem}
              style={{ '--r': `${((i * 37) % 7) - 3}deg` } as CSSProperties}
              onClick={() =>
                setHave((prev) => {
                  const next = new Set(prev)
                  if (next.has(it.name)) next.delete(it.name)
                  else next.add(it.name)
                  return next
                })
              }
            >
              <span>{it.name}</span>
              <svg
                className={styles.handLoop}
                viewBox="0 0 106 44"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path d={LOOP} pathLength={1} />
              </svg>
            </button>
            {it.note && (
              <span className={styles.handNote}>
                <svg viewBox="0 0 48 24" className={styles.handArrow} aria-hidden>
                  <path d="M46 4 C30 2 12 6 6 18 M6 18 L4 9 M6 18 L14 15" pathLength={1} />
                </svg>
                {it.note}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/* ---- R4 글자가 이미지가 된다 (P5) ---- */
function TypeAsImage() {
  return (
    <div className={styles.type} onPointerMove={trackPointer} onPointerLeave={resetPointer}>
      <p className={styles.typeWord} aria-hidden>
        Negroni
      </p>
      <img className={styles.typeImage} src={photo(2)} alt="네그로니" />
      <p className={styles.typeVertical}>쓴맛으로 여는 저녁</p>
      <p className={styles.typeMeta}>
        <span>01</span> 진 30 · 캄파리 30 · 베르무트 30
      </p>
    </div>
  )
}

/* ---- R5 이음매에 놓인 조작 (P4) ---- */
const PER_GLASS = [
  { name: '화이트 럼', ml: 50 },
  { name: '라임즙', ml: 25 },
  { name: '설탕 시럽', ml: 15 },
] as const

function Digits({ value }: { value: number }) {
  const text = String(value)
  return (
    <span className={styles.digits}>
      <span className={styles.srOnly}>{text}</span>
      {[...text].map((c, i) => (
        <span key={text.length - i} className={styles.digit} aria-hidden>
          <span style={{ '--d': Number(c) } as CSSProperties}>
            {'0123456789'.split('').map((d) => (
              <span key={d}>{d}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

function SeamControl() {
  const [n, setN] = useState(2)
  return (
    <div className={styles.seam}>
      <img className={styles.seamImage} src={photo(0)} alt="" />
      <Glass variant="dock" className={styles.seamStepper} role="group" aria-label="잔 수">
        <button
          type="button"
          aria-label="한 잔 줄이기"
          disabled={n <= 1}
          onClick={() => setN((v) => Math.max(1, v - 1))}
        >
          <Minus size={18} aria-hidden />
        </button>
        <output className={styles.seamCount} aria-live="polite">
          <Digits value={n} />잔
        </output>
        <button
          type="button"
          aria-label="한 잔 늘리기"
          disabled={n >= 8}
          onClick={() => setN((v) => Math.min(8, v + 1))}
        >
          <Plus size={18} aria-hidden />
        </button>
      </Glass>
      <ul className={styles.seamSheet}>
        {PER_GLASS.map((it) => (
          <li key={it.name}>
            <span>{it.name}</span>
            <span className={styles.seamAmount}>
              <Digits value={it.ml * n} />
              <small>ml</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---- R6 채도 높은 색면 (P7) ---- */
function ColorField() {
  return (
    <a className={styles.field} href="#sg-reference" onClick={(e) => e.preventDefault()}>
      <span className={styles.fieldMedia}>
        <img src={photo(4)} alt="" />
      </span>
      <span className={styles.fieldBody}>
        <span className={styles.fieldKicker}>오늘의 한 잔</span>
        <span className={styles.fieldName}>피나 콜라다</span>
        <span className={styles.fieldText}>코코넛 · 파인애플 · 럼. 얼음과 함께 갈아서.</span>
        <span className={styles.fieldLink}>
          레시피 <ArrowRight size={18} aria-hidden />
        </span>
      </span>
    </a>
  )
}

export function ReferenceLab() {
  return (
    <section className={styles.lab} aria-labelledby="sg-reference-title" id="sg-reference">
      <h2 id="sg-reference-title" className={styles.labTitle}>
        레퍼런스 학습 시안{' '}
        <span className={styles.labHint}>D-011 2차 · 요소를 콘텐츠 위에서 · R-001</span>
      </h2>
      <div className={styles.grid}>
        <Study
          no="R1"
          title="사진이 녹아 이름이 된다"
          pattern="P3 콘텐츠가 곧 요소 — 글자 받침(스크림 · 상자) 대신 같은 사진의 아랫부분이 액체처럼 흐려져 이름을 받친다. 올리면 띠가 차올라 정보가 드러난다."
          source="liquidglassdesign · Liquid Glass Profile Cards"
        >
          <MeltCard />
        </Study>
        <Study
          no="R2"
          title="사진의 색을 빌린 행동 버튼"
          pattern="P2 재질은 아래 콘텐츠에서 색을 빌린다 + P8 의미 있는 미세 동작 — 버튼 면은 바로 아래 사진의 흐린 조각, 화살표 셋이 차례로 켜지며 '앞으로'를 말한다."
          source="liquidglassdesign · iOS 26 Liquid Glass Buttons · Glass on image"
        >
          <BorrowedCta />
        </Study>
        <Study
          no="R3"
          title="손으로 표시한 선택"
          pattern="P6 사람의 손자국 — 갖고 있는 재료를 펜으로 동그라미 친다. 칩 · 체크박스 대신 바텐더 메모처럼. 고리는 매번 조금씩 기울어 그려진다."
          source="imweb · Archive 템플릿 · 2026 트렌드 #5 인간적인 디자인 · #6 안티 디자인"
        >
          <HandMarks />
        </Study>
        <Study
          no="R4"
          title="글자가 이미지가 된다"
          pattern="P5 글자를 그림처럼 — 원어 이름이 화면 밖까지 커지고 사진 뒤로 들어간다. 세로 한 줄 문구. 손끝을 따라 글자와 사진이 반대로 움직여 깊이가 생긴다."
          source="imweb · DIVINE · Hanok Stay(세로 한자) 템플릿"
        >
          <TypeAsImage />
        </Study>
        <Study
          no="R5"
          title="이음매에 놓인 조작"
          pattern="P4 구조로 새롭게 — 잔 수 조절이 사진과 레시피의 경계에 걸쳐 둘을 잇는다. 바꾸면 분량 숫자가 굴러 바뀐다."
          source="liquidglassdesign · Swap box liquid glass"
        >
          <SeamControl />
        </Study>
        <Study
          no="R6"
          title="채도 높은 색면"
          pattern="P7 연한 상자가 아니라 꽉 찬 색 — 사진 옆을 강조색 한 면으로 채워 리듬을 만든다 (D-007 금지 대상인 '연한 색 상자'와 구분해 판단 필요)."
          source="imweb · Fresh Grove · ArtNearYou · 2026 트렌드 #8 높은 채도"
        >
          <ColorField />
        </Study>
      </div>
    </section>
  )
}
