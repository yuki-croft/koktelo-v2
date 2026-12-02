import styles from './PlaceholderPage.module.css'

interface Props {
  title: string
  ticket?: string
  owner?: 'Claude' | 'GPT'
}

/** 아직 만들지 않은 화면 자리 — 담당 화면이 생기면 router.tsx에서 교체된다 */
export function PlaceholderPage({ title, ticket, owner }: Props) {
  return (
    <section className={styles.page} aria-labelledby="placeholder-title">
      <h1 id="placeholder-title" className={styles.title}>
        {title}
      </h1>
      {ticket && (
        <p className={styles.meta}>
          준비 중 · {ticket} · 담당 {owner}
        </p>
      )}
    </section>
  )
}
