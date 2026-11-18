import { BookmarkPlus, Plus, Star } from 'lucide-react'
import { photo } from './photos'
import styles from './StyleGuide.module.css'

/**
 * D-001 #4 글꼴 · #5 줄바꿈 · #6 모서리 · D-007 카드 표현 — 실제 화면에 가까운 표본 (근거4).
 * 연한 색 상자는 쓰지 않는다 (사용자 2026-11-18). 카드 · 묶음 표현 후보는 상단 D-007 스위치로 비교.
 * 긴 한글 · 한영 혼용 · 숫자 · 단위가 섞인 문장을 일부러 넣었다. `data-measure` 요소는 줄 수 · 넘침을 잰다
 * (docs/collab/debates/assets/D-001/capture-specimen.mjs).
 * D-009 제안(토론 중)은 <html data-refine="quiet">: 원어명 · 메타 한 줄 · 별점 줄은 상세로 · 사진 작은 모서리 · 보조 버튼은 글자 버튼.
 * 내용은 시연용 가상 데이터다 — 실존 인물 · 연락처 없음.
 */
/** 사진 순서(photos.ts 2~5)와 이름을 맞춘다 */
const CARDS = [
  {
    name: '네그로니',
    en: 'Negroni',
    meta: '진 · 도수 24% · 3분',
    short: '진 · 24%',
    rating: '4.7',
    count: '1,042',
    badge: '공식',
  },
  {
    name: '올드 패션드',
    en: 'Old Fashioned',
    meta: '버번 · 도수 32% · 4분',
    short: '버번 · 32%',
    rating: '4.6',
    count: '2,310',
    badge: '전문가 검증',
  },
  {
    name: '피나 콜라다',
    en: 'Piña Colada',
    meta: '럼 · 도수 13% · 5분',
    short: '럼 · 13%',
    rating: '4.2',
    count: '418',
    badge: '커뮤니티',
  },
  {
    name: '민트 줄렙',
    en: 'Mint Julep',
    meta: '버번 · 도수 25% · 4분',
    short: '버번 · 25%',
    rating: '4.4',
    count: '205',
    badge: '커뮤니티',
  },
] as const

const INGREDIENTS = [
  ['화이트 럼', '45ml (1½ oz)'],
  ['라임즙', '22.5ml'],
  ['심플 시럽 1:1', '15ml'],
  ['민트 잎', '8~10장'],
  ['탄산수', '잔을 채울 만큼 (약 90ml)'],
] as const

export function SpecimenSection() {
  return (
    <section className={styles.section} aria-labelledby="sg-specimen" data-specimen>
      <h2 id="sg-specimen" className={styles.sectionTitle}>
        실제 화면 표본 <span className={styles.hint}>D-001 · D-007 — 상단 스위치로 비교</span>
      </h2>

      <div className={styles.specimenLayout}>
        <div className={styles.specimenMain}>
          <article className={styles.specimenFeature}>
            <img className={styles.specimenFeatureImage} src={photo(1)} alt="" />
            <div className={styles.specimenFeatureBody}>
              <span className="kt-type-label-large" data-measure="라벨">
                오늘의 칵테일 · 11월 18일 (수)
              </span>
              <h3 className="kt-type-display-small" data-measure="display-small 제목">
                마가리타
                {/* D-009 제안에서만 보인다 — 자식 수를 늘리면 D-007 B(overlay)의 nth-child 배치가 깨져 제목 안에 둔다 */}
                <span className={styles.specimenEn}>Margarita</span>
              </h3>
              <p className="kt-type-body-large" data-measure="body-large 소개">
                Margarita — 블랑코 데킬라 50ml에 라임즙 25ml, 오렌지 리큐어 20ml. 잔 테두리 소금은
                반만 둘러 한 모금씩 맛을 고를 수 있게 하세요.
              </p>
            </div>
          </article>

          <div className={styles.specimenCards}>
            {CARDS.map((c, i) => (
              <article key={c.name} className={styles.specimenCard}>
                <img className={styles.specimenCardImage} src={photo(i + 2)} alt="" />
                <div className={styles.specimenCardBody}>
                  <h4 className="kt-type-title-medium" data-measure={`카드 제목 ${i + 1}`}>
                    {c.name}
                    <span className={styles.specimenEn}>{c.en}</span>
                  </h4>
                  <p className={styles.specimenMeta} data-measure={`카드 메타 ${i + 1}`}>
                    <span className={styles.metaFull}>{c.meta}</span>
                    <span className={styles.metaShort}>{c.short}</span>
                  </p>
                  <p className={styles.specimenRating}>
                    <Star aria-hidden size={14} className={styles.ratingStar} />
                    <span>{c.rating}</span>
                    <span className={styles.specimenMeta}>({c.count})</span>
                    <span className={styles.specimenMeta} aria-hidden>
                      ·
                    </span>
                    <span className={styles.specimenBadge}>{c.badge}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className={styles.specimenSide}>
          <section className={styles.specimenPanel} aria-label="재료">
            <h3 className="kt-type-title-large">재료 · 1잔</h3>
            <ul className={styles.specimenIngredients}>
              {INGREDIENTS.map(([name, amount]) => (
                <li key={name}>
                  <span className="kt-type-body-large">{name}</span>
                  <span className={styles.specimenAmount} data-measure={`계량 ${name}`}>
                    {amount}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.specimenPanel} aria-label="만드는 법">
            <h3 className="kt-type-title-large">만드는 법</h3>
            <p className="kt-type-body-large" data-measure="본문 body-large">
              민트 잎을 머들러로 5~6회 가볍게 눌러 향만 꺼내세요. 너무 세게 으깨면 잎맥에서 쓴맛이
              나옵니다. 하이볼 글라스(350ml)에 얼음을 가득 채운 뒤 럼과 라임즙을 붓고, 바 스푼으로
              10초쯤 저어 충분히 차갑게 만듭니다. 마지막으로 탄산수를 천천히 부어 거품이 넘치지 않게
              마무리하세요.
            </p>
            <p className="kt-type-body-medium" data-measure="본문 body-medium">
              퇴근길 바에서 마신 네그로니가 생각나 집에서 만들어 봤어요. 캄파리가 없어서 아페롤로
              바꿨더니 훨씬 가볍고 달콤해졌는데, 오렌지 껍질 오일을 꼭 뿌려야 균형이 맞더라고요.
            </p>
            <div className={styles.specimenActions}>
              <button type="button" className={styles.specimenButton}>
                <BookmarkPlus aria-hidden size={18} />
                레시피 저장
              </button>
              <button type="button" className={styles.specimenButtonOutlined}>
                <Plus aria-hidden size={18} />내 바에 재료 추가
              </button>
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}
