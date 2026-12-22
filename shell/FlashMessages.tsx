import { useLayoutEffect, useRef, useState } from 'react'
import { webAddress } from '../core/address'
import { createPortal } from 'react-dom'
import { XIcon } from 'lucide-react'
import { cx } from '../runtime/cx'
import { dismissFlash, flashMessages, holdFlash, releaseFlash } from '../runtime/flash'
import { useView } from '../runtime/host'
import { __ } from '../runtime/i18n'
import { BESIDE_ATTRIBUTE } from '../core/focus-trap'

const MARGIN = 16
const GAP = 8

/** Whether a footer is drawn on top: not below a modal, not in one still being drawn. */
function isExposed(footer: Element, box: DOMRect): boolean {
    const hit = document.elementFromPoint?.(box.left + 4, box.top + box.height / 2)

    return !!hit && footer.contains(hit)
}

/** How far from the bottom the messages stand, so they never cover the buttons of a form's footer. */
function bottomOf(column: DOMRect): number {
    const top = window.innerHeight - MARGIN - column.height
    let bottom = MARGIN

    document.querySelectorAll('[data-noerd-footer]').forEach((footer) => {
        const box = footer.getBoundingClientRect()
        const covered = box.height > 0 && box.right > column.left && box.left < column.right && box.bottom > top && box.top < window.innerHeight - MARGIN

        if (covered && isExposed(footer, box)) {
            bottom = Math.max(bottom, window.innerHeight - box.top + GAP)
        }
    })

    return bottom + column.height > window.innerHeight ? MARGIN : bottom
}

/** What the server answered to the last action, in the corner of the page. */
export default function FlashMessages() {
    const messages = useView(flashMessages)
    const column = useRef<HTMLDivElement | null>(null)
    const [bottom, setBottom] = useState(MARGIN)
    const count = messages.length

    // A modal may close or grow while a message stands: look again until it is gone.
    useLayoutEffect(() => {
        if (count === 0) {
            return
        }

        const place = (): void => {
            if (column.current) {
                setBottom(bottomOf(column.current.getBoundingClientRect()))
            }
        }

        place()
        const timer = setInterval(place, 150)

        return () => clearInterval(timer)
    }, [count])

    if (typeof document === 'undefined') {
        return null
    }

    return createPortal(
        <div
            ref={column}
            style={{ bottom }}
            className="pointer-events-none fixed right-4 z-[70] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
            aria-live="polite"
            {...{ [BESIDE_ATTRIBUTE]: '' }}
            onPointerEnter={holdFlash}
            onPointerLeave={releaseFlash}
            onFocus={holdFlash}
            onBlur={releaseFlash}
        >
            {messages.map((message) => (
                <div
                    key={message.id}
                    role={message.type === 'error' ? 'alert' : 'status'}
                    data-noerd-flash={message.type}
                    className={cx(
                        'pointer-events-auto relative cursor-pointer rounded-lg border py-3 pr-9 pl-4 text-sm shadow-md',
                        message.type === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-800',
                    )}
                    onClick={() => dismissFlash(message.id)}
                >
                    {message.text}
                    {message.link && webAddress(message.link.url) !== null && (
                        <a href={message.link.url} target="_blank" rel="noopener" className="mt-1 block font-medium underline">
                            {message.link.text}
                        </a>
                    )}
                    {message.action && (
                        <button type="button" className="mt-1 block cursor-pointer font-medium underline" onClick={message.action.run}>
                            {message.action.text}
                        </button>
                    )}
                    <button
                        type="button"
                        aria-label={__('Close')}
                        className="focus-visible:outline-brand-border absolute top-2.5 right-2 cursor-pointer rounded p-0.5 opacity-60 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2"
                        onClick={(event) => {
                            event.stopPropagation()
                            dismissFlash(message.id)
                        }}
                    >
                        <XIcon className="size-4" aria-hidden="true" />
                    </button>
                </div>
            ))}
        </div>,
        document.body,
    )
}
