'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'

type Size = 'md' | 'lg' | 'xl' | '2xl'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  size?: Size
  dirty?: boolean
  headerExtra?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
}

const SIZE_CLASSES: Record<Size, string> = {
  md: 'w-full max-w-xl',
  lg: 'w-full max-w-2xl',
  xl: 'w-full max-w-3xl',
  '2xl': 'w-full max-w-5xl',
}

export default function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  dirty = false,
  headerExtra,
  footer,
  children,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const titleId = useId()
  const discardDescId = useId()

  useEffect(() => {
    if (!open || !dirty) {
      setConfirmDiscard(false)
    }
  }, [open, dirty])

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return

    if (open) {
      if (!el.open) el.showModal()
    } else if (el.open) {
      el.close()
    }
  }, [open])

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return

    const handleClose = () => {
      el.returnValue = ''
      setConfirmDiscard(false)
      onCloseRef.current()
    }

    const handleCancel = (e: Event) => {
      if (dirtyRef.current) {
        e.preventDefault()
        setConfirmDiscard(true)
      }
    }

    el.addEventListener('close', handleClose)
    el.addEventListener('cancel', handleCancel)

    // Light-dismiss fallback for browsers without <dialog closedby="any">
    let removeLightDismiss = () => {}
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false
      const isOutside = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e)
      }
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && el.open) {
          if (dirtyRef.current) {
            setConfirmDiscard(true)
          } else {
            el.close()
          }
        }
        pressedOutside = false
      }
      el.addEventListener('pointerdown', onPointerDown)
      el.addEventListener('pointerup', onPointerUp)
      removeLightDismiss = () => {
        el.removeEventListener('pointerdown', onPointerDown)
        el.removeEventListener('pointerup', onPointerUp)
      }
    }

    return () => {
      el.removeEventListener('close', handleClose)
      el.removeEventListener('cancel', handleCancel)
      removeLightDismiss()
    }
  }, [])

  const requestClose = () => {
    if (dirty) {
      setConfirmDiscard(true)
    } else {
      dialogRef.current?.close()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={confirmDiscard ? discardDescId : undefined}
      {...({ closedby: dirty ? 'none' : 'any' } as any)}
      className={`admin-dialog ${SIZE_CLASSES[size]}`}
    >
      <div className="rounded-2xl border border-rule-strong bg-card shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden">
        <div className="px-6 py-4 border-b border-rule bg-elevated/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            {subtitle && (
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-0.5">
                {subtitle}
              </p>
            )}
            <h1 id={titleId} className="font-display text-xl sm:text-2xl font-bold text-ink truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerExtra}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Kapat"
              className="p-2 rounded-lg border border-rule bg-card text-ink-secondary hover:text-ink hover:border-rule-strong transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6">
          {open ? children : null}
        </div>

        {open && dirty && (
          <div
            className={`px-6 h-11 border-t flex items-center justify-between gap-3 shrink-0 transition-colors ${
              confirmDiscard
                ? 'border-amber-500/40 bg-amber-500/12'
                : 'border-rule bg-elevated/30'
            }`}
          >
            {confirmDiscard ? (
              <>
                <p
                  id={discardDescId}
                  className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300 truncate"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Kaydedilmemiş değişiklikler silinsin mi?
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-card border border-rule text-ink hover:border-rule-strong transition-colors"
                  >
                    Düzenlemeye Devam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDiscard(false)
                      dialogRef.current?.close()
                    }}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition-colors"
                  >
                    Değişiklikleri At
                  </button>
                </div>
              </>
            ) : (
              <p className="inline-flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Kaydedilmemiş değişiklikler var
              </p>
            )}
          </div>
        )}

        {open && footer && (
          <div className="px-6 py-4 border-t border-rule bg-elevated/40 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  )
}
