import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { createFocusTrap, type FocusTrap } from '../../core/focus-trap'
import Button from '../../components/ui/Button'
import { hostQuestions, question } from '../../runtime/confirm'
import { useWatched } from '../../runtime/host'
import { modalOptions } from '../store'

/** The question before something runs, above every modal. */
export default function ConfirmDialog() {
    const __ = (key: string) => modalOptions().translate(key)
    const panel = useRef<HTMLDivElement | null>(null)
    const asked = useWatched(() => question.value)

    useEffect(() => {
        const release = hostQuestions()

        return () => {
            question.value?.answer(false)
            release()
        }
    }, [])

    useEffect(() => {
        if (!asked) {
            return
        }

        let trap: FocusTrap | null = panel.current ? createFocusTrap(panel.current) : null
        trap?.activate()
        panel.current?.querySelector<HTMLElement>(asked.destructive ? '[data-noerd-cancel]' : '[data-noerd-confirm]')?.focus()

        return () => {
            trap?.deactivate()
            trap = null
        }
    }, [asked])

    if (!asked || typeof document === 'undefined') {
        return null
    }

    return createPortal(
        <div
            className="fixed inset-0 z-[65] flex items-center justify-center bg-gray-900/30 p-4"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    asked.answer(false)
                }
            }}
        >
            <div
                ref={panel}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="noerd-confirm-text"
                className="w-full max-w-md rounded bg-white p-5 shadow-lg outline-hidden"
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        event.preventDefault()
                        event.stopPropagation()
                        asked.answer(false)
                    }
                }}
            >
                <p id="noerd-confirm-text" className="text-sm whitespace-pre-line text-gray-900">
                    {asked.text}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                    <Button type="button" variant="secondary" data-noerd-cancel="" onClick={() => asked.answer(false)}>
                        {__('Cancel')}
                    </Button>
                    <Button type="button" variant={asked.destructive ? 'danger' : 'primary'} data-noerd-confirm="" onClick={() => asked.answer(true)}>
                        {__('Confirm')}
                    </Button>
                </div>
            </div>
        </div>,
        document.body,
    )
}
