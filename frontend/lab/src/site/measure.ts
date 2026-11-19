import { normalizeRatio, tweakVars, type Measured, type Tweaks } from '../shared/protocol'

/** 조정 값이 들어가는 루트 변수 */
export const TWEAK_VARS = ['--k-radius-photo', '--k-gap', '--k-max', '--k-photo-ratio'] as const

/** 조정 값을 루트 변수로 — 지난번 값은 지우고 다시 넣는다 */
export function applyTweaks(tweaks: Tweaks) {
  const style = document.documentElement.style
  for (const name of TWEAK_VARS) style.removeProperty(name)
  for (const [name, value] of tweakVars(tweaks)) style.setProperty(name, value)
}

/**
 * 후보가 원래 쓰는 값을 잰다 — 조정 값(인라인)을 잠깐 떼고 재서 다시 붙인다(그리기 전이라 깜빡이지 않는다).
 * clamp() · 토큰 참조도 실제 px로 풀리도록 보이지 않는 측정용 요소에 걸어 읽는다.
 */
export function measure(): Measured {
  const root = document.documentElement
  const saved = TWEAK_VARS.map((name) => [name, root.style.getPropertyValue(name)] as const)
  for (const name of TWEAK_VARS) root.style.removeProperty(name)
  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;inset:0 auto auto 0;width:var(--k-gap);height:var(--k-max);border-top-left-radius:var(--k-radius-photo)'
  document.body.append(probe)
  const cs = getComputedStyle(probe)
  const values: Measured = {
    gap: parseFloat(cs.width) || 0,
    max: parseFloat(cs.height) || 0,
    radius: parseFloat(cs.borderTopLeftRadius) || 0,
    ratio: normalizeRatio(getComputedStyle(root).getPropertyValue('--k-photo-ratio')),
  }
  probe.remove()
  for (const [name, value] of saved) if (value) root.style.setProperty(name, value)
  return values
}
