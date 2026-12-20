import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Flower } from './Flower'

interface ToastAction {
  label: string
  onClick: () => void
}

interface ToastState {
  id: number
  message: string
  action?: ToastAction
}

type ShowToast = (message: string, action?: ToastAction) => void

const ToastContext = createContext<ShowToast>(() => {})

export function useToast(): ShowToast {
  return useContext(ToastContext)
}

/** One toast at a time, above the tab bar. Announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback<ShowToast>((message, action) => {
    setToast({ id: Date.now(), message, action })
  }, [])

  useEffect(() => {
    if (!toast) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), toast.action ? 6000 : 3500)
    return () => clearTimeout(timer.current)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-30 flex justify-center px-4 pb-safe">
        {toast && (
          <div
            key={toast.id}
            className="animate-toast pointer-events-auto flex min-h-12 max-w-md items-center gap-2.5 rounded-full border border-card/10 bg-ink py-2 pr-2.5 pl-4 text-[14.5px] text-card shadow-lift"
          >
            <Flower size={18} petal="var(--color-slonecznik)" inner="var(--color-card)" center="var(--color-mak)" className="shrink-0" />
            <span className="py-1">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action!.onClick()
                  setToast(null)
                }}
                className="min-h-10 cursor-pointer rounded-full bg-card/10 px-4 font-semibold text-slonecznik transition-colors hover:bg-card/18"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
