import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string
  onSearch: (value: string) => void
}

/**
 * 한글(IME) 입력이 겹치지 않는 검색칸.
 * 주소(URL) 값으로 바로 묶은 입력칸은 조합 중인 글자가 주소 갱신 · 다시 그리기와 엇갈려 두 번 들어갔다.
 * 화면에는 자기 상태를 보여 주고, 조합이 끝났을 때만 바깥(onSearch)에 알린다.
 */
export function SearchInput({ value, onSearch, onCompositionStart, onCompositionEnd, ...props }: Props) {
  const [text, setText] = useState(value)
  const composing = useRef(false)

  // 바깥 값이 바뀌면(뒤로 가기 · 지우기) 조합 중이 아닐 때만 따라간다
  useEffect(() => {
    if (!composing.current) setText(value)
  }, [value])

  return (
    <input
      {...props}
      type="search"
      value={text}
      onChange={(event) => {
        setText(event.target.value)
        if (!composing.current) onSearch(event.target.value)
      }}
      onCompositionStart={(event) => {
        composing.current = true
        onCompositionStart?.(event)
      }}
      onCompositionEnd={(event) => {
        composing.current = false
        onSearch(event.currentTarget.value)
        onCompositionEnd?.(event)
      }}
    />
  )
}
