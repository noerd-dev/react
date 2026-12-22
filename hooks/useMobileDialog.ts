import { useEffect, useRef, type KeyboardEvent } from 'react'
import { createFocusTrap } from '../core/focus-trap'

/** The navigation opened above the page on a phone: the focus stays inside and Escape closes it. */
export function useMobileDialog(open: boolean, label: string, close: () => void) {
    const ref = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        if (!open || !ref.current) {
            return
        }

        const trap = createFocusTrap(ref.current)
        trap.activate()
        ref.current.focus({ preventScroll: true })

        return () => trap.deactivate()
    }, [open])

    return {
        ref,
        ...(open
            ? {
                  role: 'dialog',
                  'aria-modal': true,
                  'aria-label': label,
                  onKeyDown: (event: KeyboardEvent): void => {
                      if (event.key === 'Escape' && !event.defaultPrevented) {
                          event.preventDefault()
                          close()
                      }
                  },
              }
            : {}),
    }
}
