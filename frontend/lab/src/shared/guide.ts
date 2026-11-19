/** 새 구조 후보를 만드는 순서 — frontend/lab/README.md와 같은 내용 (Claude · GPT 공통 지침) */
export const STEPS: { title: string; body: string; code?: string }[] = [
  {
    title: '뼈대 만들기',
    body: '작성자 접두사(claude- · gpt-)를 붙인 id로 만든다. 폴더 · 등록이 한 번에 된다.',
    code: 'cd frontend\nnpm run lab:new -- gpt-이름 "후보 이름"',
  },
  {
    title: '골격(Shell.tsx)',
    body: '내비 위치 · 머리 · 바닥 · 본문 폭. 내비는 NAV를 그대로 써서 "디자인" 페이지 링크가 꼭 있게. 유리는 @ds/glass의 Glass · GlassNav로만 (backdrop-filter 직접 금지, 한 화면 유리 4 · 굴절 2).',
  },
  {
    title: '구조를 바꿀 화면',
    body: '화면 배치를 통째로 바꾸려면 index.ts의 screens에 컴포넌트를 넣는다(home · cocktails · detail · recommend · community · post · write · me · login). 안 넣은 화면은 기본 화면을 CSS로만 다시 그린다.',
  },
  {
    title: '값과 요소(theme.css)',
    body: '위 조정 값을 붙여 넣고, 기본 화면의 고정 클래스(k-*)를 다시 그린다. 모든 규칙은 :root[data-lab-theme=\'id\'] 블록 안에만. 토큰 색만 · 굵기 400/500 · 색 면/상자 금지.',
  },
  {
    title: '설명 다섯 칸(index.ts)',
    body: '원리 · 구조 · 리퀴드 글래스 · 덜어낸 것 · 실패 조건. 콘솔의 "설명"에 그대로 나온다.',
  },
  {
    title: '확인하고 토론에 올리기',
    body: 'npm run lint · typecheck · test, 390/1280 × 라이트/다크 × 3품질에서 넘침 · 44px 확인. D-013 디자인 표에 한 줄 + 메시지(근거 등급). 커밋은 자기 경로만.',
  },
]
