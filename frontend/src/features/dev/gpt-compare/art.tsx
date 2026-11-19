import { StrictMode, useEffect, useId, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { Info } from 'lucide-react'
import 'pretendard/dist/web/variable/pretendardvariable.css'
import '../../../design-system/tokens/index.css'
import { Glass } from '../../../design-system/glass/Glass'
import { QualityContext } from '../../../design-system/quality/QualityContext'
import type { Quality } from '../../../design-system/quality/detect'
import { photo } from '../style/photos'
import './art.css'

const IMAGE = photo(2)
const STEPS = [
  '잔에 큰 얼음 하나를 넣는다.',
  '진, 캄파리, 베르무트를 같은 양씩 붓는다.',
  '바 스푼으로 서른 번 젓는다.',
  '오렌지 껍질을 비틀어 향을 뿌린다.',
]
const STUDIES = [
  {
    name: '비율의 모빌',
    principle: '균형과 반복 · 같은 양이 만드는 조형',
    relation:
      '세 재료가 같은 크기의 원으로 매달립니다. 잔 수를 바꾸면 세 원과 정확한 분량이 함께 커집니다.',
    glass: '사진 위 정보 아이콘 하나. 계량 수치는 불투명한 전경에서 읽습니다.',
    removed: '재료별 카드와 비율 입력을 덜었습니다. 비율은 1:1:1로 고정됩니다.',
    failure: '원 크기를 도수나 맛으로 오해하면 실패. 숫자가 우선이며 원은 분량의 보조 표현입니다.',
  },
  {
    name: '이름의 감광판',
    principle: '음각과 양각 · 글자와 이미지의 자리 교환',
    relation:
      'NEGRONI의 획 안에 같은 사진이 들어갑니다. 사진 보기를 누르면 획 사이의 빈 공간이 열려 온전한 사진으로 이어집니다.',
    glass: '유리를 뺐습니다. 글자의 마스크가 이미 보는 방식을 바꿉니다.',
    removed: '덮개 카드와 사진 위 설명을 덜고, 한글 이름을 별도로 온전히 유지합니다.',
    failure: '사진이 가려 음료 식별이 늦어지면 목록에서 제외하고 상세의 한 장면으로 한정합니다.',
  },
  {
    name: '접힌 수행면',
    principle: '연속면과 접힘 · 사용자의 수행이 면의 크기를 결정',
    relation:
      '네 문장이 같은 종이 면에 놓입니다. 현재 단계만 펼쳐지고, 사진의 틈이 그 위치로 옮겨갑니다.',
    glass: '유리를 뺐습니다. 접힌 면과 사진의 틈만으로 깊이를 만듭니다.',
    removed: '자동 재생과 타이머를 덜었습니다. 사용자가 직접 다음 단계로 진행합니다.',
    failure: '접힌 단계도 문장은 항상 읽혀야 합니다. 단계가 숨겨지거나 완료로 오인되면 실패입니다.',
  },
] as const

function PhotoInfo() {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <Glass
        as="button"
        variant="control"
        className="ga-info"
        aria-label="사진 설명"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <Info size={20} aria-hidden />
      </Glass>
      {open && (
        <p id={id} className="ga-caption">
          큰 얼음 위 오렌지 껍질 · 세 재료의 비율은 1:1:1
        </p>
      )}
    </>
  )
}

function Mobile({ count }: { count: number }) {
  const id = useId().replaceAll(':', '')
  return (
    <div className="ga-mobile">
      <svg
        viewBox="0 0 900 440"
        role="img"
        aria-label={`진, 캄파리, 베르무트 각 ${30 * count}ml, 같은 비율`}
      >
        <defs>
          <pattern id={id} width="1" height="1" patternContentUnits="objectBoundingBox">
            <image href={IMAGE} width="1" height="1" preserveAspectRatio="xMidYMid slice" />
          </pattern>
        </defs>
        <path
          d="M450 0 V45 M100 65 L800 45 M180 63 V130 M450 55 V165 M720 47 V110"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        {[180, 450, 720].map((x, i) => (
          <g key={x}>
            <circle
              cx={x}
              cy={[220, 255, 200][i]}
              r={55 * Math.sqrt(count)}
              fill={`url(#${id})`}
              style={{ transition: 'r 500ms ease' }}
            />
            <text x={x} y="385" textAnchor="middle" fill="currentColor">
              {['진', '캄파리', '베르무트'][i]}
            </text>
            <text x={x} y="418" textAnchor="middle" fill="currentColor">
              {30 * count} ml
            </text>
          </g>
        ))}
      </svg>
      <div className="ga-image-corner">
        <img src={IMAGE} alt="네그로니" />
        <PhotoInfo />
      </div>
    </div>
  )
}

function Exposure() {
  const [open, setOpen] = useState(false)
  return (
    <div className={`ga-exposure ${open ? 'is-open' : ''}`}>
      <div
        className="ga-type-image"
        style={{ '--photo': `url("${IMAGE}")` } as CSSProperties}
        aria-hidden
      >
        NE
        <br />
        GRO
        <br />
        NI
      </div>
      <img src={IMAGE} className="ga-revealed" alt="네그로니 — 큰 얼음 위 오렌지 껍질" />
      <button className="ga-text-button" aria-pressed={open} onClick={() => setOpen(!open)}>
        {open ? '글자의 면으로 돌아가기 ↗' : '사진 전체 보기 ↗'}
      </button>
    </div>
  )
}

function Folds() {
  const [step, setStep] = useState(0)
  return (
    <div className="ga-folds">
      {STEPS.map((text, i) => (
        <div key={text} className={`ga-fold ${step === i ? 'is-current' : ''}`}>
          <button onClick={() => setStep(i)} aria-pressed={step === i}>
            <span className="ga-step-number">0{i + 1}</span>
            <span>{text}</span>
            <span aria-hidden>{step === i ? '−' : '+'}</span>
          </button>
          {step === i && (
            <div className="ga-fold-window">
              <img src={IMAGE} alt="네그로니" />
              <p>
                현재 단계 {i + 1} / 4 · {['5초', '15초', '30초', '5초'][i]}
              </p>
            </div>
          )}
        </div>
      ))}
      <button className="ga-text-button" onClick={() => setStep((step + 1) % 4)}>
        {step === 3 ? '첫 단계로' : '다음 단계로'} →
      </button>
    </div>
  )
}

export function ArtPage() {
  const [candidate, setCandidate] = useState(0)
  const [count, setCount] = useState(1)
  const [dark, setDark] = useState(false)
  const [quality, setQuality] = useState<Quality>('liquid')
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.quality = quality
    document.documentElement.dataset.artReduce = String(reduce)
  }, [dark, quality, reduce])
  const study = STUDIES[candidate]!
  return (
    <QualityContext
      value={{ pref: quality, quality, setPref: (p) => setQuality(p === 'auto' ? 'liquid' : p) }}
    >
      <main className="ga-page">
        <header className="ga-header">
          <a href="./">Koktelo / 연구실</a>
          <span>D–012 · GPT / 03 STUDIES</span>
          <button onClick={() => setDark(!dark)} aria-pressed={dark}>
            다크 테마
          </button>
        </header>
        <div className="ga-title">
          <p>형태가 정보를 말할 때</p>
          <h1>
            한 잔의
            <br />
            <em>다른 질서.</em>
          </h1>
          <p>
            네그로니 하나, 세 가지 조형 실험.
            <br />
            제품 확정안이 아닌 비교용 프로토타입입니다.
          </p>
        </div>
        <nav className="ga-nav" aria-label="GPT 시안">
          {STUDIES.map((s, i) => (
            <button key={s.name} onClick={() => setCandidate(i)} aria-pressed={candidate === i}>
              <span>G{i + 1}</span>
              {s.name}
            </button>
          ))}
        </nav>
        <section className="ga-work" aria-label={study.name}>
          <div className="ga-work-head">
            <div>
              <p>1919 · 피렌체</p>
              <h2>
                네그로니 <span>Negroni</span>
              </h2>
            </div>
            <p>{90 * count} ml / 24% · 시연용 수치</p>
          </div>
          <div className="ga-stage" key={candidate}>
            {candidate === 0 ? (
              <Mobile count={count} />
            ) : candidate === 1 ? (
              <Exposure />
            ) : (
              <Folds />
            )}
          </div>
          <p className="ga-amounts">
            진 {30 * count} ml · 캄파리 {30 * count} ml · 베르무트 {30 * count} ml
          </p>
          <details className="ga-recipe">
            <summary>만드는 법 · 네 단계</summary>
            <ol>
              {STEPS.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ol>
          </details>
          <div className="ga-bottom">
            <p>
              진 · 캄파리 · 스위트 베르무트
              <br />큰 얼음 위 오렌지 껍질
            </p>
            <div className="ga-count" role="group" aria-label="잔 수">
              <button
                disabled={count === 1}
                onClick={() => setCount(count - 1)}
                aria-label="한 잔 줄이기"
              >
                −
              </button>
              <output aria-live="polite">{count}잔</output>
              <button
                disabled={count === 4}
                onClick={() => setCount(count + 1)}
                aria-label="한 잔 늘리기"
              >
                +
              </button>
            </div>
          </div>
          <p className="ga-story">
            아메리카노에 소다 대신 진을 넣어 달라던 한 손님에게서 시작됐다고 전해진다.
          </p>
        </section>
        <section className="ga-notes" aria-label="시안 설계 근거">
          <h2>
            G{candidate + 1} / {study.name}
          </h2>
          <dl>
            {[
              ['원리', study.principle],
              ['콘텐츠와의 관계', study.relation],
              ['리퀴드 글래스', study.glass],
              ['덜어낸 선택', study.removed],
              ['실패 조건', study.failure],
            ].map(([title, body]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{body}</dd>
              </div>
            ))}
          </dl>
        </section>
        <footer className="ga-settings">
          <label>
            표현 품질{' '}
            <select value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
              <option value="liquid">liquid</option>
              <option value="standard">standard</option>
              <option value="lite">lite</option>
            </select>
          </label>
          <label>
            <input type="checkbox" checked={reduce} onChange={(e) => setReduce(e.target.checked)} />{' '}
            동작 줄이기
          </label>
          <p>Claude C1~C4와 함께 사용자 평가 대기 · 사진 TheCocktailDB</p>
        </footer>
      </main>
    </QualityContext>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ArtPage />
  </StrictMode>,
)
