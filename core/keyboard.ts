import { isInsidePopup } from './popup'

export interface ParsedShortcut {
    key: string
    ctrl: boolean
    shift: boolean
    alt: boolean
    meta: boolean
}

/** `"ctrl+enter"`, `"n"` → the key and its modifiers. */
export function parseShortcut(shortcut: string): ParsedShortcut {
    const parts = String(shortcut)
        .toLowerCase()
        .split('+')
        .map((part) => part.trim())
    const key = parts.pop() ?? ''

    return {
        key,
        ctrl: parts.includes('ctrl'),
        shift: parts.includes('shift'),
        alt: parts.includes('alt'),
        meta: parts.includes('meta'),
    }
}

export type ShortcutEvent = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat'>

/** Does a keydown trigger the shortcut? Without ctrl, meta or alt it never fires while one of them is held. */
export function matchesShortcut(event: Partial<ShortcutEvent>, parsed: ParsedShortcut): boolean {
    if (event.repeat) {
        return false
    }
    if ((event.key ?? '').toLowerCase() !== parsed.key) {
        return false
    }

    const ctrlOrMeta = Boolean(event.ctrlKey || event.metaKey)

    if (parsed.ctrl && !ctrlOrMeta) {
        return false
    }
    if (parsed.meta && !event.metaKey) {
        return false
    }
    if (!parsed.ctrl && !parsed.meta && ctrlOrMeta) {
        return false
    }
    if (parsed.alt !== Boolean(event.altKey)) {
        return false
    }
    if (parsed.shift && !event.shiftKey) {
        return false
    }

    return true
}

/** Is the element a place the reader types into? The library's checkbox and switch count like native ones. */
export function isEditableElement(el: Element | null | undefined): boolean {
    if (!el) {
        return false
    }

    return (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) ||
        Boolean(el.matches?.('[role="checkbox"], [role="switch"]')) ||
        Boolean((el as HTMLElement).isContentEditable) ||
        Boolean(el.closest?.('[contenteditable]:not([contenteditable="false"])'))
    )
}

/** Was the key pressed inside an open popup? Its keys never reach a shortcut beneath it. */
export function isPopupKeyEvent(event: Pick<Event, 'target'>): boolean {
    return isInsidePopup(event.target)
}

/** Widgets that move their own focus with the arrow keys (a form's tab bar). */
const ARROW_KEY_WIDGETS = '[role="tablist"], [role="radiogroup"], [role="toolbar"], [role="menubar"], [role="slider"]'

/** Was the key pressed inside a widget that owns the arrow keys, such as a form's tab bar? */
export function isArrowKeyWidgetEvent(event: Pick<Event, 'target'>): boolean {
    return typeof Element !== 'undefined' && event.target instanceof Element && event.target.closest(ARROW_KEY_WIDGETS) !== null
}

/** Is a key event still free for the list navigation? */
export function isFreeListKeyEvent(event: Pick<Event, 'target' | 'defaultPrevented'>): boolean {
    return !event.defaultPrevented && !isPopupKeyEvent(event) && !isArrowKeyWidgetEvent(event)
}

/** Does Enter on the element do something of its own? Then the list navigation leaves the key alone. */
export function isActivatableElement(target: EventTarget | null | undefined): boolean {
    return (
        typeof Element !== 'undefined' &&
        target instanceof Element &&
        target.matches('button, a[href], summary, [role="button"], [role="link"], [role="menuitem"], [role="option"], [role="tab"], [role="checkbox"], [role="switch"]')
    )
}

/** The highlighted row after an arrow key, kept inside the current page. */
export function clampRow(current: number | string, direction: number, rowCount: number): number {
    const count = Math.max(0, Math.trunc(Number(rowCount) || 0))

    if (count === 0) {
        return 0
    }

    const next = (Math.trunc(Number(current)) || 0) + direction

    return Math.min(count - 1, Math.max(0, next))
}
