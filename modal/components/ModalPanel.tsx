import { useEffect, useMemo, useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { MaximizeIcon, MinimizeIcon, XIcon } from 'lucide-react'
import { createFocusTrap, type FocusTrap } from '../../core/focus-trap'
import { isAnyPopupOpen } from '../../core/popup'
import { cx } from '../../runtime/cx'
import { useView, useWatched } from '../../runtime/host'
import { ModalContext, type ModalContextValue } from '../context'
import { dismissModal, isNarrowModal, isRightModal, isTopModal, modalDepth, modalFullscreen, modalOptions, toggleFullscreen, type ModalEntry } from '../store'

const FOCUSABLE_INPUT = 'input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled])'
const FOCUS_WAIT = 2000

/** One panel of the modal stack; its window buttons are no Tab stop, Escape closes it. */
export default function ModalPanel({ modal: entry, children }: { modal: ModalEntry; children?: ReactNode }) {
    const modal = useView(entry)
    const __ = (key: string) => modalOptions().translate(key)

    const isRight = useWatched(() => isRightModal(entry))
    const isNarrow = useWatched(() => isNarrowModal(entry))
    const isStacked = modal.iteration > 1
    const forceFullscreen = modal.forceFullscreen
    const topModal = useWatched(() => isTopModal(entry))
    const below = useWatched(() => modalDepth(entry))
    const depth = forceFullscreen ? 0 : below
    const wantsFullscreen = useWatched(() => modalFullscreen.value)
    const fullscreen = forceFullscreen || (wantsFullscreen && !isNarrow)
    const modalControlsClass = forceFullscreen || isNarrow ? 'mr-12' : 'mr-20'

    const panelId = `noerd-modal-${modal.key}`
    const titleId = `${panelId}-title`

    const panelClass = fullscreen
        ? 'sm:max-w-full sm:min-h-[100dvh] sm:max-h-[100dvh] sm:rounded-none'
        : isNarrow
          ? 'sm:max-w-lg sm:min-h-0 sm:max-h-[calc(100dvh-7rem)] sm:rounded'
          : 'sm:max-w-7xl sm:min-h-0 sm:max-h-[calc(100dvh-7rem)] sm:rounded'

    const rightClass = fullscreen ? 'max-w-full' : isNarrow ? 'max-w-lg' : 'max-w-4xl'

    const depthClass = depth === 1 ? 'scale-[0.97]' : depth === 2 ? 'scale-[0.94]' : depth === 3 ? 'scale-[0.91]' : depth === 4 ? 'scale-[0.88]' : depth >= 5 ? 'scale-[0.85]' : ''

    /** The contract the core reads. */
    const context = useMemo<ModalContextValue>(
        () => ({ isModal: true, isRight, modalControlsClass, modalTitleId: titleId, modalFullscreen: fullscreen, modalKey: modal.key }),
        [isRight, modalControlsClass, titleId, fullscreen, modal.key],
    )

    const dialog = useRef<HTMLDivElement | null>(null)
    const body = useRef<HTMLDivElement | null>(null)
    const trap = useRef<FocusTrap | null>(null)
    const open = modal.open

    useEffect(() => {
        if (!open) {
            trap.current?.deactivate()

            return
        }

        if (dialog.current && !trap.current) {
            trap.current = createFocusTrap(dialog.current)
            trap.current.activate()
        }

        // Put the cursor into the first field once the loaded content has rendered one, unless the focus moved meanwhile.
        const started = Date.now()
        let timer: ReturnType<typeof setTimeout>
        const attempt = (): void => {
            const active = document.activeElement
            if (active && active !== document.body && body.current?.contains(active) && active.matches(FOCUSABLE_INPUT)) {
                return
            }

            const element = body.current?.querySelector<HTMLElement>(FOCUSABLE_INPUT)
            if (element) {
                element.focus()

                return
            }

            if (entry.open && Date.now() - started < FOCUS_WAIT) {
                timer = setTimeout(attempt, 50)
            } else if (entry.open && !dialog.current?.contains(document.activeElement)) {
                dialog.current?.focus()
            }
        }
        timer = setTimeout(attempt, 150)

        return () => clearTimeout(timer)
    }, [open, entry])

    useEffect(() => {
        if (topModal) {
            trap.current?.unpause()
        } else {
            trap.current?.pause()
        }
    }, [topModal])

    useEffect(
        () => () => {
            trap.current?.deactivate()
            trap.current = null
        },
        [],
    )

    const fullscreenButton = !forceFullscreen && !isNarrow && (
        <button
            type="button"
            tabIndex={-1}
            className="absolute top-4 right-0 mt-2 mr-16 hidden h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-gray-300 text-gray-700 transition hover:bg-gray-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden sm:flex"
            onClick={(event) => {
                event.preventDefault()
                toggleFullscreen()
            }}
        >
            <span className="sr-only">{__('Toggle fullscreen')}</span>
            {wantsFullscreen ? <MinimizeIcon className="h-4 w-4" /> : <MaximizeIcon className="h-4 w-4" />}
        </button>
    )

    // A click on the backdrop beside the panel closes the top modal like its close button (asking first
    // while its form holds unsaved input) — only when the press began there too and no popup was open.
    // Beside is where the panel is not drawn: the backdrop itself, or a point outside the panel's box that
    // a part of a large page reaching past it would otherwise catch.
    const pressedBeside = useRef(false)
    const outsidePanel = (event: { target: EventTarget | null; currentTarget: EventTarget | null; clientX: number; clientY: number }): boolean => {
        if (event.target === event.currentTarget) {
            return true
        }

        const box = dialog.current?.getBoundingClientRect()

        return !!box && box.width > 0 && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
    }
    const backdrop = {
        onPointerDown: (event: PointerEvent<HTMLDivElement>): void => {
            pressedBeside.current = outsidePanel(event) && !isAnyPopupOpen()
        },
        onClick: (event: MouseEvent<HTMLDivElement>): void => {
            const beside = pressedBeside.current && outsidePanel(event)
            pressedBeside.current = false

            if (beside && topModal && !fullscreen) {
                void dismissModal(modal.key)
            }
        },
    }

    const shade = !topModal && <div className="pointer-events-none absolute inset-0 z-[51] bg-gray-800/20"></div>

    return (
        <ModalContext.Provider value={context}>
            <div
                className={cx(
                    'fixed inset-0 z-50 ml-auto flex w-full transition-opacity',
                    isRight ? 'justify-end' : '',
                    // Still being drawn: neither a click nor the focus reaches it.
                    { invisible: !modal.open && !modal.closing },
                    modal.open ? 'opacity-100 duration-300 ease-out' : 'opacity-0 duration-300 ease-in',
                )}
            >
                {/* Overlay */}
                <div aria-hidden="true" className={cx('fixed inset-0', { 'bg-gray-800/50': !isStacked })}></div>

                {isRight ? (
                    <div
                        id={panelId}
                        data-modal={modal.component}
                        data-noerd-modal-backdrop=""
                        {...backdrop}
                        className={cx(
                            'relative h-[100dvh] w-full transform items-start justify-end transition',
                            modal.open ? 'translate-x-0 duration-200 ease-out' : 'translate-x-full duration-200 ease-in',
                        )}
                    >
                        <div
                            ref={dialog}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={titleId}
                            aria-label={__('Dialog')}
                            className={cx('relative ml-auto h-[100dvh] origin-right bg-white text-gray-900 shadow-sm transition-all duration-200 ease-out', rightClass)}
                        >
                            {shade}
                            {fullscreenButton}

                            {/* Close Button */}
                            <button
                                type="button"
                                tabIndex={-1}
                                className="absolute top-4 right-0 mt-2 mr-6 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-gray-300 text-gray-600 transition hover:bg-gray-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
                                onClick={() => void dismissModal(modal.key)}
                            >
                                <span className="sr-only">{__('Close modal')}</span>
                                <XIcon className="h-4 w-4" />
                            </button>

                            <div ref={body} className="h-full overflow-y-auto p-6 pt-12">
                                {children}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div
                        id={panelId}
                        data-modal={modal.component}
                        data-noerd-modal-backdrop=""
                        {...backdrop}
                        className={cx(
                            'relative my-0 h-[100dvh] w-full transform items-start justify-center transition',
                            modal.open ? 'translate-y-0 duration-100 ease-out' : modal.closing ? 'translate-y-full duration-100 ease-in' : 'translate-y-1/2',
                        )}
                    >
                        <div
                            ref={dialog}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={titleId}
                            aria-label={__('Dialog')}
                            className={cx(
                                'relative mx-auto h-[100dvh] max-w-full origin-top rounded-none bg-white text-gray-900 shadow-sm transition-all duration-200 ease-out sm:absolute sm:top-1/2 sm:left-1/2 sm:h-auto sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2',
                                panelClass,
                                depthClass,
                            )}
                        >
                            {shade}
                            {fullscreenButton}

                            {/* Close Button */}
                            <button
                                type="button"
                                tabIndex={-1}
                                className="absolute top-4 right-0 mt-2 mr-6 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-gray-300 text-gray-600 transition hover:bg-gray-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
                                onClick={() => void dismissModal(modal.key)}
                            >
                                <span className="sr-only">{__('Close modal')}</span>
                                <XIcon className="h-4 w-4" />
                            </button>

                            <div ref={body} className="p-6 pt-12">
                                {children}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ModalContext.Provider>
    )
}
