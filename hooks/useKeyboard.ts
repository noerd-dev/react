import { useCallback, useEffect, useRef, useState } from 'react'
import { clampRow, isActivatableElement, isEditableElement, isFreeListKeyEvent, isPopupKeyEvent, matchesShortcut, parseShortcut } from '../core/keyboard'
import { modals, topModal } from '../modal/store'
import { useModalContext, type ModalContextValue } from '../modal/context'
import { useLatest, useWatched } from '../runtime/host'
import { reactivity } from '../core/reactivity'

export * from '../core/keyboard'

/** Is content of the modal `context` on the top layer? Pages behind a modal stay mounted and keep their listeners. */
export function isTopLayer(context: Pick<ModalContextValue, 'modalKey'> | null): boolean {
    const top = topModal()

    if (!top || modals.length === 0) {
        return context === null
    }

    return context !== null && top.key === context.modalKey
}

/** isTopLayer() bound to the modal the calling component renders in. */
export function useTopLayer(): () => boolean {
    const context = useLatest(useModalContext())

    return useCallback(() => isTopLayer(context.current), [context])
}

export interface ShortcutOptions {
    /** Fire only while the reader does not type into a field (default: when the shortcut has no modifier). */
    ignoreEditable?: boolean
    /** Switch the shortcut off (a hidden button keeps no live shortcut). */
    enabled?: boolean
}

/** A window keydown shortcut that fires on the top layer only, never from inside a popup. */
export function useShortcut(shortcut: string | null | undefined, handler: (event: KeyboardEvent) => void, options: ShortcutOptions = {}): void {
    const topLayer = useTopLayer()
    const latest = useLatest({ shortcut, handler, options })

    useEffect(() => {
        const listener = (event: KeyboardEvent): void => {
            const { shortcut: value, handler: run, options: current } = latest.current
            if (!value || (current.enabled ?? true) === false) {
                return
            }

            const parsed = parseShortcut(value)
            if (!matchesShortcut(event, parsed) || !topLayer() || isPopupKeyEvent(event)) {
                return
            }

            const plain = !parsed.ctrl && !parsed.meta && !parsed.alt && !parsed.shift
            if ((current.ignoreEditable ?? plain) && isEditableElement(document.activeElement)) {
                return
            }

            event.preventDefault()
            run(event)
        }

        window.addEventListener('keydown', listener)

        return () => window.removeEventListener('keydown', listener)
    }, [latest, topLayer])
}

/** The list that owns the arrow and Enter navigation: the last one mounted or hovered; a component reads it with `useWatched()`. */
export const activeListId = reactivity.cell<string | null>(null)

/** Does the list own the arrow and Enter navigation right now? */
export function useOwnsListKeys(listId: string): boolean {
    return useWatched(() => activeListId.value === listId)
}

export interface ListKeyboardOptions {
    listId: string
    rowCount: number | (() => number)
    /** Enter on the highlighted row. */
    onEnter: (position: number) => void
    /** The space bar on the highlighted row; without it the space bar acts like Enter. */
    onSpace?: (position: number) => void
    /** An arrow key moved the highlight to the row. */
    onMove?: (position: number, direction: 1 | -1) => void
}

/** Keyboard navigation of a list: up and down move the highlighted row, Enter opens it, the space bar ticks it. */
export function useListKeyboard(options: ListKeyboardOptions): {
    selectedRow: number
    setSelectedRow: (row: number) => void
    claim: () => void
    onKeydown: (event: KeyboardEvent) => void
} {
    const [selectedRow, setRow] = useState(0)
    const row = useRef(0)
    const topLayer = useTopLayer()
    const latest = useLatest({ options })

    const setSelectedRow = useCallback((next: number) => {
        row.current = next
        setRow(next)
    }, [])

    const id = (): string => latest.current.options.listId
    const count = (): number => {
        const rows = latest.current.options.rowCount

        return typeof rows === 'function' ? rows() : rows
    }

    const claim = useCallback(() => {
        activeListId.value = latest.current.options.listId
    }, [latest])

    const onKeydown = useCallback(
        (event: KeyboardEvent): void => {
            const canHandle = (): boolean => activeListId.value === id() && topLayer() && isFreeListKeyEvent(event) && !isEditableElement(document.activeElement)

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (!canHandle()) {
                    return
                }
                event.preventDefault()
                const direction = event.key === 'ArrowDown' ? 1 : -1
                setSelectedRow(clampRow(row.current, direction, count()))
                latest.current.options.onMove?.(row.current, direction)

                return
            }

            // The space bar scrolls the page unless a row has the focus.
            const onRow = event.target instanceof HTMLElement && event.target.dataset.noerdRow !== undefined

            if (event.key === 'Enter' || (event.key === ' ' && onRow)) {
                if (!canHandle() || count() === 0 || isActivatableElement(event.target)) {
                    return
                }
                event.preventDefault()
                const { onEnter, onSpace } = latest.current.options
                const handle = event.key === ' ' ? (onSpace ?? onEnter) : onEnter
                handle(row.current)
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [latest, topLayer, setSelectedRow],
    )

    useEffect(() => {
        const listId = latest.current.options.listId
        claim()
        window.addEventListener('keydown', onKeydown)

        return () => {
            window.removeEventListener('keydown', onKeydown)
            if (activeListId.value === listId) {
                activeListId.value = null
            }
        }
    }, [claim, onKeydown, latest])

    return { selectedRow, setSelectedRow, claim, onKeydown }
}
