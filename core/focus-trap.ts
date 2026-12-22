import { isInsidePopup, POPUP_ATTRIBUTE } from './popup'

/** A minimal focus trap for the modal panels; an open popup belongs to the modal it was opened from. */
export interface FocusTrap {
    activate(): void
    deactivate(): void
    pause(): void
    unpause(): void
}

const FOCUSABLE = [
    'a[href]',
    'area[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'iframe',
    'audio[controls]',
    'video[controls]',
    '[contenteditable]:not([contenteditable="false"])',
    '[tabindex]',
].join(',')

interface TrapState {
    container: HTMLElement
    paused: boolean
    lastFocused: HTMLElement | null
    /** The element focused when the trap was activated. */
    returnTo: HTMLElement | null
}

const stack: TrapState[] = []

function isVisible(element: HTMLElement): boolean {
    // checkVisibility() is missing in older browsers and in jsdom: treat the element as visible there.
    return typeof element.checkVisibility === 'function' ? element.checkVisibility() : true
}

/** The elements Tab reaches inside the container, in DOM order — an open popup's own elements left out. */
export function focusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.tabIndex >= 0 && !element.closest('[inert], [hidden]') && !isInsidePopup(element) && isVisible(element),
    )
}

/** Marks a part of the page that rests while a modal stands above it. */
export const LAYER_ATTRIBUTE = 'data-noerd-layer'

/** Marks what stays in reach beside the top modal: the messages of the application. */
export const BESIDE_ATTRIBUTE = 'data-noerd-beside'

const besideElements = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(`[${BESIDE_ATTRIBUTE}]`)).flatMap(focusableElements)

/** Takes every layer without the top trap out of reach: for the Tab key, a click and a screen reader alike. */
function coverLayers(): void {
    const top = stack[stack.length - 1]?.container

    document.querySelectorAll(`[${LAYER_ATTRIBUTE}]`).forEach((layer) => layer.toggleAttribute('inert', top !== undefined && !layer.contains(top)))
}

function currentTrap(): TrapState | null {
    const top = stack[stack.length - 1]

    return top && !top.paused ? top : null
}

function focusInside(trap: TrapState): void {
    const target = trap.lastFocused && trap.container.contains(trap.lastFocused) ? trap.lastFocused : (focusableElements(trap.container)[0] ?? trap.container)

    target.focus()
}

const isBeside = (element: Element | null): boolean => element?.closest(`[${BESIDE_ATTRIBUTE}]`) != null

function onKeydown(event: KeyboardEvent): void {
    const trap = currentTrap()

    if (!trap || event.key !== 'Tab') {
        return
    }

    // A popup moves its own focus on Tab (or closes); where it then lands outside the modal, focusin pulls it back.
    if (isInsidePopup(document.activeElement)) {
        wrapPastPopup(trap, event)

        return
    }

    const elements = [...focusableElements(trap.container), ...besideElements()]

    if (elements.length === 0) {
        event.preventDefault()
        trap.container.focus()

        return
    }

    const first = elements[0]
    const last = elements[elements.length - 1]
    const active = document.activeElement as HTMLElement | null
    const beside = isBeside(active)
    const outside = !active || (!trap.container.contains(active) && !beside)
    // A control no Tab stop leads to (a clicked Save button) may stand before the first or after the last stop.
    const apart = active !== null && !beside && !elements.includes(active)

    // The messages stand elsewhere in the document, so the way there and back is walked by hand.
    if (active && (beside || isBeside(elements[elements.indexOf(active) + (event.shiftKey ? -1 : 1)] ?? null))) {
        event.preventDefault()
        const next = elements.indexOf(active) + (event.shiftKey ? -1 : 1)
        elements[(next + elements.length) % elements.length]?.focus()

        return
    }

    if (event.shiftKey && (outside || active === first || active === trap.container || (apart && !elements.some((element) => follows(element, active))))) {
        event.preventDefault()
        last?.focus()
    } else if (!event.shiftKey && (outside || active === last || (apart && !elements.some((element) => follows(active, element))))) {
        event.preventDefault()
        first?.focus()
    }
}

/** The outermost open popup around the element that lies inside the container, or null. */
function popupInside(container: HTMLElement, element: Element): Element | null {
    let popup: Element | null = null

    for (let node = element.closest(`[${POPUP_ATTRIBUTE}]`); node && container.contains(node); node = node.parentElement?.closest(`[${POPUP_ATTRIBUTE}]`) ?? null) {
        popup = node
    }

    return popup
}

const follows = (reference: Node, element: Node): boolean => (reference.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

/** Tab past the last control of a popup inside the modal, with nothing of the modal after it, wraps to the first stop. */
function wrapPastPopup(trap: TrapState, event: KeyboardEvent): void {
    const active = document.activeElement

    if (event.shiftKey || !active) {
        return
    }

    const popup = popupInside(trap.container, active)

    if (!popup) {
        return
    }

    const ahead = Array.from(popup.querySelectorAll<HTMLElement>(FOCUSABLE)).some(
        (element) => element.tabIndex >= 0 && !element.closest('[inert], [hidden]') && isVisible(element) && follows(active, element),
    )
    const elements = focusableElements(trap.container)

    if (ahead || elements.some((element) => follows(popup, element) && !popup.contains(element))) {
        return
    }

    event.preventDefault()
    ;(elements[0] ?? trap.container).focus()
}

function onFocusin(event: FocusEvent): void {
    const trap = currentTrap()
    const target = event.target as HTMLElement | null

    if (!trap || !target) {
        return
    }

    if (trap.container.contains(target) && !isInsidePopup(target)) {
        trap.lastFocused = target

        return
    }

    // A popup opened from the modal may be rendered outside of it; its focus stays where it is.
    if (isInsidePopup(target) || isBeside(target)) {
        return
    }

    focusInside(trap)
}

function listen(): void {
    document.addEventListener('keydown', onKeydown, true)
    document.addEventListener('focusin', onFocusin, true)
}

function unlisten(): void {
    document.removeEventListener('keydown', onKeydown, true)
    document.removeEventListener('focusin', onFocusin, true)
}

export function createFocusTrap(container: HTMLElement): FocusTrap {
    const state: TrapState = { container, paused: false, lastFocused: null, returnTo: null }

    if (!container.hasAttribute('tabindex')) {
        // The fallback target when the container holds nothing focusable.
        container.setAttribute('tabindex', '-1')
    }

    return {
        activate(): void {
            if (stack.includes(state)) {
                return
            }

            if (stack.length === 0) {
                listen()
            }

            const active = document.activeElement
            state.returnTo = active instanceof HTMLElement && active !== document.body && !container.contains(active) ? active : null

            stack.push(state)
            coverLayers()
        },
        deactivate(): void {
            const index = stack.indexOf(state)

            if (index === -1) {
                return
            }

            stack.splice(index, 1)
            coverLayers()

            if (stack.length === 0) {
                unlisten()
            }

            const returnTo = state.returnTo
            state.returnTo = null

            if (returnTo?.isConnected) {
                returnTo.focus({ preventScroll: true })
            }
        },
        pause(): void {
            state.paused = true
        },
        unpause(): void {
            state.paused = false
        },
    }
}

/** Deactivates every trap: test isolation only. */
export function resetFocusTrapsForTests(): void {
    stack.length = 0
    unlisten()
}
