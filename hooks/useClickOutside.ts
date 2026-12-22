import { useEffect, type RefObject } from 'react'
import { useLatest } from '../runtime/host'

type ElementRef = RefObject<HTMLElement | null | undefined>

/** Call the handler for a pointer press outside the element and the extra elements. */
export function useClickOutside(target: ElementRef, handler: (event: MouseEvent) => void, extra: ElementRef[] = []): void {
    const latest = useLatest({ handler, extra })

    useEffect(() => {
        const listener = (event: MouseEvent): void => {
            const element = target.current
            const node = event.target as Node | null

            if (!element || !node || element.contains(node)) {
                return
            }
            if (latest.current.extra.some((ref) => ref.current?.contains(node))) {
                return
            }
            // A target that left the DOM during the click (a re-rendered entry) was inside.
            if (!node.isConnected) {
                return
            }

            latest.current.handler(event)
        }

        document.addEventListener('click', listener, true)

        return () => document.removeEventListener('click', listener, true)
    }, [target, latest])
}
