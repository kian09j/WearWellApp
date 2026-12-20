import type { ComponentPropsWithRef, ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'quiet' | 'ink'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-mak text-card shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_22px_-12px_rgb(201_59_75/0.75)] hover:bg-mak-strong',
  ghost: 'bg-card text-ink border border-ink/12 shadow-soft hover:border-ink/30 hover:bg-card',
  quiet: 'bg-transparent text-ink hover:bg-sand/85',
  ink: 'bg-ink text-card shadow-soft hover:bg-ink/88',
}

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: Variant
  icon?: ReactNode
  block?: boolean
}

export function Button({ variant = 'primary', icon, block, className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
