import type { ReactNode, SelectHTMLAttributes } from 'react'
import { ChevronDown, CircleAlert, ImageOff, Inbox } from './icons'
import { numberText, errorText } from './text'
import type { Page } from './api/types'

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  )
}

export function State({
  kind = 'empty',
  title,
  description,
  action,
}: {
  kind?: 'empty' | 'error' | 'loading'
  title: string
  description?: string
  action?: ReactNode
}) {
  const Icon = kind === 'error' ? CircleAlert : Inbox
  return (
    <div className={`state state--${kind}`} role="status">
      <span className="state-icon">
        {kind === 'loading' ? (
          <span className="state-loader-shape" aria-hidden />
        ) : (
          <Icon size={24} aria-hidden />
        )}
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export interface Resource<T> {
  data: T | undefined
  isPending: boolean
  isError: boolean
  error: Error | null
  refetch: () => unknown
}

export function AsyncData<T>({
  result,
  children,
  label,
}: {
  result: Resource<T>
  children: (data: T) => ReactNode
  label: string
}) {
  if (result.data !== undefined) return children(result.data)
  if (result.isPending) return <State kind="loading" title={`${label} 불러오는 중`} />
  return (
    <State
      kind="error"
      title={`${label} 불러오지 못했어요`}
      description={errorText(result.error)}
      action={
        <button
          className="button button-glass button-small"
          type="button"
          onClick={() => void result.refetch()}
        >
          다시 시도
        </button>
      }
    />
  )
}

export function Photo({
  src,
  alt,
  className = '',
  lazy = true,
}: {
  src: string | null
  alt: string
  className?: string
  lazy?: boolean
}) {
  return (
    <div className={`photo ${className}`}>
      <ImageOff size={24} aria-hidden />
      {src && (
        <img
          src={src}
          alt={alt}
          loading={lazy ? 'lazy' : 'eager'}
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
    </div>
  )
}

export function SelectField({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select-wrap">
      <select {...props}>{children}</select>
      <ChevronDown size={16} aria-hidden />
    </span>
  )
}

export function FormError({ error }: { error: unknown }) {
  return error ? (
    <p role="alert" className="form-error">
      {errorText(error)}
    </p>
  ) : null
}

export function Paging({
  page,
  onPage,
}: {
  page: Page<unknown>
  onPage: (target: number) => void
}) {
  if (page.totalPages < 2) return null
  return (
    <nav className="pagination" aria-label="페이지 선택">
      <button
        type="button"
        className="button button-glass button-small"
        disabled={page.page <= 0}
        onClick={() => onPage(page.page - 1)}
      >
        이전
      </button>
      <span>
        {numberText(page.page + 1)} / {numberText(page.totalPages)}
      </span>
      <button
        type="button"
        className="button button-glass button-small"
        disabled={page.page + 1 >= page.totalPages}
        onClick={() => onPage(page.page + 1)}
      >
        다음
      </button>
    </nav>
  )
}
