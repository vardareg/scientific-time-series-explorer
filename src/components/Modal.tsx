import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { X as IconX } from 'lucide-react'

type Props = {
  label: string
  className: string
  onDismiss: () => void
  anchor?: DOMRect
  children: ReactNode
}

// Native modal focus containment, Escape and focus restoration work without a custom trap.
export function Modal({ label, className, onDismiss, anchor, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog className={className} ref={ref} aria-label={label}
    style={anchor ? {
      left: 'clamp(12px, ' + anchor.left + 'px, 100vw - 354px)',
      top: 'clamp(12px, ' + anchor.top + 'px, 100dvh - 464px)',
    } : undefined}
    onCancel={event => {
      if (event.target !== event.currentTarget) return
      event.preventDefault()
      // React's synthetic cancel event bubbles through nested dialogs.
      event.stopPropagation()
      onDismiss()
    }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const bounds = event.currentTarget.getBoundingClientRect()
      const { clientX: x, clientY: y } = event
      if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) onDismiss()
    }}>
    {children}
  </dialog>
}

export function Close({ onClick }: { onClick: () => void }) {
  return <button aria-label="Close" className="close" onClick={onClick}><IconX size={18} aria-hidden /></button>
}
