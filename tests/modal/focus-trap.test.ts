import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFocusTrap, resetFocusTrapsForTests } from '../../core/focus-trap'

/*
 | The focus trap of the modal panels: Tab cycles inside the top modal, focus
 | that leaves it is pulled back, and an open popup ([data-noerd-popup]) counts
 | as part of the modal it was opened from — even when it is rendered outside
 | of it — without becoming a stop of the modal's own Tab cycle.
 */

function panel(id: string, inner: string): HTMLElement {
    const element = document.createElement('div')
    element.id = id
    element.innerHTML = inner
    document.body.appendChild(element)

    return element
}

function tab(shiftKey = false): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
    ;(document.activeElement ?? document.body).dispatchEvent(event)

    return event
}

const focused = (): string | undefined => (document.activeElement as HTMLElement | null)?.id

describe('focus trap', () => {
    let outside: HTMLElement

    beforeEach(() => {
        document.body.innerHTML = ''
        outside = panel('page', '<button id="page-button">Page</button>')
    })

    afterEach(() => resetFocusTrapsForTests())

    it('cycles Tab and Shift+Tab inside the container', () => {
        const dialog = panel('dialog', '<input id="a"><button id="b">B</button><button id="c" disabled>C</button>')
        createFocusTrap(dialog).activate()

        ;(document.getElementById('b') as HTMLElement).focus()
        expect(tab().defaultPrevented).toBe(true)
        expect(focused()).toBe('a')

        expect(tab(true).defaultPrevented).toBe(true)
        expect(focused()).toBe('b')
    })

    it('cycles from a control that is no stop itself', () => {
        const dialog = panel('dialog', '<button id="close" tabindex="-1">X</button><input id="a"><input id="b"><button id="save" tabindex="-1">Save</button>')
        createFocusTrap(dialog).activate()

        ;(document.getElementById('save') as HTMLElement).focus()
        expect(tab().defaultPrevented).toBe(true)
        expect(focused()).toBe('a')

        ;(document.getElementById('close') as HTMLElement).focus()
        expect(tab(true).defaultPrevented).toBe(true)
        expect(focused()).toBe('b')
    })

    it('leaves Tab between inner elements to the browser', () => {
        const dialog = panel('dialog', '<input id="a"><button id="b">B</button>')
        createFocusTrap(dialog).activate()

        ;(document.getElementById('a') as HTMLElement).focus()
        expect(tab().defaultPrevented).toBe(false)
    })

    it('pulls focus that leaves the container back to the last element focused inside', () => {
        const dialog = panel('dialog', '<input id="a"><button id="b">B</button>')
        createFocusTrap(dialog).activate()

        ;(document.getElementById('b') as HTMLElement).focus()
        ;(outside.querySelector('button') as HTMLElement).focus()

        expect(focused()).toBe('b')
    })

    it('focuses the container itself when it holds nothing focusable', () => {
        const dialog = panel('dialog', '<p>Text only</p>')
        createFocusTrap(dialog).activate()

        ;(outside.querySelector('button') as HTMLElement).focus()

        expect(focused()).toBe('dialog')
    })

    it('only the top trap acts, and nothing once it is paused or deactivated', () => {
        const lower = panel('lower', '<input id="lower-input">')
        const upper = panel('upper', '<input id="upper-input">')
        const lowerTrap = createFocusTrap(lower)
        const upperTrap = createFocusTrap(upper)
        lowerTrap.activate()
        lowerTrap.pause()
        upperTrap.activate()

        // Focus moving into the top modal is not pulled back by the paused one below.
        ;(document.getElementById('upper-input') as HTMLElement).focus()
        expect(focused()).toBe('upper-input')

        upperTrap.pause()
        ;(outside.querySelector('button') as HTMLElement).focus()
        expect(focused()).toBe('page-button')

        upperTrap.deactivate()
        lowerTrap.unpause()
        ;(document.activeElement as HTMLElement).blur()
        ;(outside.querySelector('button') as HTMLElement).focus()
        expect(focused()).toBe('lower-input')

        lowerTrap.deactivate()
        ;(outside.querySelector('button') as HTMLElement).focus()
        expect(focused()).toBe('page-button')
    })

    it('hands the focus back to the element that opened the modal', () => {
        const opener = document.getElementById('page-button')!
        opener.focus()

        const first = createFocusTrap(panel('first', '<button id="first-button">A</button>'))
        first.activate()
        document.getElementById('first-button')!.focus()

        const second = createFocusTrap(panel('second', '<button id="second-button">B</button>'))
        first.pause()
        second.activate()
        document.getElementById('second-button')!.focus()

        second.deactivate()
        first.unpause()
        expect(focused()).toBe('first-button')

        first.deactivate()
        expect(focused()).toBe('page-button')
    })

    it('leaves the focus alone when the opener is gone', () => {
        const opener = document.getElementById('page-button')!
        opener.focus()

        const trap = createFocusTrap(panel('first', '<button id="first-button">A</button>'))
        trap.activate()
        document.getElementById('first-button')!.focus()
        opener.remove()

        expect(() => trap.deactivate()).not.toThrow()
        expect(focused()).toBe('first-button')
    })

    describe('popups', () => {
        it('leaves focus that moves into a popup outside the container where it is', () => {
            const dialog = panel('dialog', '<input id="a"><button id="b">B</button>')
            panel('popup', '<div data-noerd-popup><button id="item">Item</button></div>')
            createFocusTrap(dialog).activate()

            ;(document.getElementById('b') as HTMLElement).focus()
            ;(document.getElementById('item') as HTMLElement).focus()

            expect(focused()).toBe('item')
        })

        it('returns to the element focused in the modal before the popup, not to the popup', () => {
            const dialog = panel('dialog', '<input id="a"><button id="b">B</button><div data-noerd-popup><button id="item">Item</button></div>')
            createFocusTrap(dialog).activate()

            ;(document.getElementById('b') as HTMLElement).focus()
            ;(document.getElementById('item') as HTMLElement).focus()
            ;(outside.querySelector('button') as HTMLElement).focus()

            expect(focused()).toBe('b')
        })

        it('leaves Tab inside a popup to the popup and the browser', () => {
            const dialog = panel('dialog', '<input id="a"><button id="b">B</button>')
            panel('popup', '<div data-noerd-popup><button id="item">Item</button></div>')
            createFocusTrap(dialog).activate()

            ;(document.getElementById('item') as HTMLElement).focus()

            expect(tab().defaultPrevented).toBe(false)
            expect(tab(true).defaultPrevented).toBe(false)
            expect(focused()).toBe('item')
        })

        it('keeps the elements of an open popup out of the Tab cycle', () => {
            const dialog = panel('dialog', '<input id="a"><button id="b">B</button><div data-noerd-popup><button id="item">Item</button></div>')
            createFocusTrap(dialog).activate()

            // "b" is the last stop of the cycle: Tab wraps to the first instead of entering the popup.
            ;(document.getElementById('b') as HTMLElement).focus()
            expect(tab().defaultPrevented).toBe(true)
            expect(focused()).toBe('a')

            expect(tab(true).defaultPrevented).toBe(true)
            expect(focused()).toBe('b')
        })
    })
})
