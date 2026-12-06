// 첫 화면 깜빡임 방지: 저장된 테마를 그리기 전에 적용한다.
// 인라인 스크립트 대신 파일로 둔다 — CSP script-src 'self'를 지키기 위해(1-Pager 021 §3).
try {
  const theme = localStorage.getItem('koktelo.theme')
  document.documentElement.dataset.theme =
    theme === 'dark' || theme === 'light'
      ? theme
      : matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
} catch {
  /* 저장소를 못 쓰면 CSS 기본(시스템 테마)을 따른다 */
}
