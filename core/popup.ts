/** The marker of an open popup: keys and focus inside it belong to the popup, wherever it is rendered. */
export const POPUP_ATTRIBUTE = 'data-noerd-popup'

const POPUP_SELECTOR = `[${POPUP_ATTRIBUTE}]`

/** Does the event target or node lie inside a popup? */
export function isInsidePopup(target: EventTarget | Node | null | undefined): boolean {
    if (!target || typeof Node === 'undefined' || !(target instanceof Node)) {
        return false
    }

    const element = target instanceof Element ? target : target.parentElement

    return element?.closest(POPUP_SELECTOR) != null
}

/** Is any popup open right now (a menu, a choice list, a popover)? A click beside it closes the popup first. */
export function isAnyPopupOpen(): boolean {
    return typeof document !== 'undefined' && document.querySelector(POPUP_SELECTOR) !== null
}
