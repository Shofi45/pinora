import type { ReactNode } from 'react'

export function Button({
  children,
  variant = 'primary',
  onClick,
  type = 'button',
  className = '',
  disabled = false,
  ariaLabel,
  title,
  id,
}: {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost'
  onClick?: () => void
  type?: 'button' | 'submit'
  className?: string
  disabled?: boolean
  ariaLabel?: string
  title?: string
  id?: string
}) {
  return (
    <button id={id} type={type} onClick={onClick} disabled={disabled} className={`btn btn-${variant} ${className}`} aria-label={ariaLabel} title={title}>
      {children}
    </button>
  )
}
