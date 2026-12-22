import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { activeListId, isArrowKeyWidgetEvent, isFreeListKeyEvent, isPopupKeyEvent, useListKeyboard, useShortcut } from '../hooks/useKeyboard'
import { resetForTests } from '../modal/store'

/*
 | The page shortcuts and the list navigation leave alone what is not theirs:
 | a key pressed inside an open popup ([data-noerd-popup]) belongs to the
 | popup, and the list navigation also skips a key an element already handled
 | (preventDefault()), a key pressed in a widget that owns the arrows (a tab
 | bar) and Enter on a focused button or link, which is that element's. A page shortcut still fires for a handled key, so ctrl+enter
 | saves from inside the rich-text editor.
 */

function element(html: string): HTMLElement {
    const host = document.createElement('div')
    host.innerHTML = html
    document.body.appendChild(host)

    return host
}

function press(target: EventTarget, key: string, init: KeyboardEventInit = {}, handled = false): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })

    if (handled) {
        // An element handler on the way up, like a menu entry taking the key.
        target.addEventListener('keydown', (inner) => inner.preventDefault(), { once: true })
    }

    act(() => void target.dispatchEvent(event))

    return event
}

describe('popup key events', () => {
    beforeEach(() => (document.body.innerHTML = ''))

    it('tells keys pressed inside a popup from the others', () => {
        const host = element('<button id="page">Page</button><div data-noerd-popup><ul><li><button id="item">Item</button></li></ul></div>')

        expect(isPopupKeyEvent({ target: host.querySelector('#item') })).toBe(true)
        expect(isPopupKeyEvent({ target: host.querySelector('[data-noerd-popup]') })).toBe(true)
        expect(isPopupKeyEvent({ target: host.querySelector('#page') })).toBe(false)
        expect(isPopupKeyEvent({ target: window })).toBe(false)
        expect(isPopupKeyEvent({ target: null })).toBe(false)
    })

    it('leaves the list only keys nobody handled outside a popup', () => {
        const host = element('<button id="page">Page</button><div data-noerd-popup><button id="item">Item</button></div>')
        const page = host.querySelector('#page')
        const item = host.querySelector('#item')

        expect(isFreeListKeyEvent({ target: page, defaultPrevented: false })).toBe(true)
        expect(isFreeListKeyEvent({ target: page, defaultPrevented: true })).toBe(false)
        expect(isFreeListKeyEvent({ target: item, defaultPrevented: false })).toBe(false)
    })

    it('leaves the list no key pressed inside a tab bar', () => {
        const host = element('<div role="tablist"><button id="tab" role="tab">Tab</button></div><button id="page">Page</button>')
        const tab = host.querySelector('#tab')

        expect(isArrowKeyWidgetEvent({ target: tab })).toBe(true)
        expect(isArrowKeyWidgetEvent({ target: host.querySelector('#page') })).toBe(false)
        expect(isFreeListKeyEvent({ target: tab, defaultPrevented: false })).toBe(false)
    })
})

describe('keyboard composables', () => {
    beforeEach(() => {
        document.body.innerHTML = ''
        resetForTests()
        activeListId.value = null
    })

    afterEach(() => cleanup())

    function mountList(rows: number, onEnter: (position: number) => void, onSpace?: (position: number) => void) {
        let selectedRow = 0

        function List() {
            selectedRow = useListKeyboard({ listId: 'customers', rowCount: () => rows, onEnter, onSpace }).selectedRow

            return <div />
        }
        render(<List />)

        return () => selectedRow
    }

    function mountShortcut(shortcut: string, handler: () => void): void {
        function Shortcut() {
            useShortcut(shortcut, handler)

            return <div />
        }
        render(<Shortcut />)
    }

    it('moves and opens the highlighted row for keys nobody else took', () => {
        const onEnter = vi.fn()
        const selected = mountList(3, onEnter)

        press(document.body, 'ArrowDown')
        press(document.body, 'ArrowDown')
        expect(selected()).toBe(2)

        press(document.body, 'Enter')
        expect(onEnter).toHaveBeenCalledWith(2)
    })

    it('ticks the row with the space bar while a row has the focus, and leaves the page its scrolling otherwise', () => {
        const onEnter = vi.fn()
        const onSpace = vi.fn()
        mountList(3, onEnter, onSpace)
        const row = element('<div tabindex="0" data-noerd-row="0"></div>').querySelector('[data-noerd-row]')!

        const scrolled = press(document.body, ' ')
        expect(scrolled.defaultPrevented).toBe(false)
        expect(onSpace).not.toHaveBeenCalled()

        const ticked = press(row, ' ')
        expect(ticked.defaultPrevented).toBe(true)
        expect(onSpace).toHaveBeenCalledWith(0)
        expect(onEnter).not.toHaveBeenCalled()
    })

    it('keeps the row still for keys pressed inside a popup', () => {
        const onEnter = vi.fn()
        const selected = mountList(3, onEnter)
        const item = element('<div data-noerd-popup><button id="item">Item</button></div>').querySelector('#item')!

        const down = press(item, 'ArrowDown')
        press(item, 'Enter')

        expect(selected()).toBe(0)
        expect(down.defaultPrevented).toBe(false)
        expect(onEnter).not.toHaveBeenCalled()
    })

    it('leaves Enter on a focused button or link to that element', () => {
        const onEnter = vi.fn()
        const selected = mountList(3, onEnter)
        const host = element('<button id="menu">Actions</button><a id="link" href="/zz">Link</a><span id="text">Text</span>')

        press(document.body, 'ArrowDown')
        press(host.querySelector('#menu')!, 'Enter')
        press(host.querySelector('#link')!, 'Enter')

        expect(onEnter).not.toHaveBeenCalled()

        press(host.querySelector('#menu')!, 'ArrowDown')
        expect(selected()).toBe(2)

        press(host.querySelector('#text')!, 'Enter')
        expect(onEnter).toHaveBeenCalledWith(2)
    })

    it('keeps the row still for arrow keys pressed on a tab', () => {
        const onEnter = vi.fn()
        const selected = mountList(3, onEnter)
        const tab = element('<div role="tablist"><button id="tab" role="tab">Tab</button></div>').querySelector('#tab')!

        press(tab, 'ArrowDown')
        press(tab, 'ArrowUp')
        press(tab, 'Enter')

        expect(selected()).toBe(0)
        expect(onEnter).not.toHaveBeenCalled()

        press(document.body, 'ArrowDown')
        expect(selected()).toBe(1)
    })

    it('keeps the row still for keys an element already handled', () => {
        const onEnter = vi.fn()
        const selected = mountList(3, onEnter)
        const button = element('<button id="entry">Entry</button>').querySelector('#entry')!

        press(button, 'ArrowDown', {}, true)
        press(button, 'Enter', {}, true)

        expect(selected()).toBe(0)
        expect(onEnter).not.toHaveBeenCalled()
    })

    it('fires no page shortcut for a key pressed inside a popup', () => {
        const handler = vi.fn()
        mountShortcut('ctrl+enter', handler)
        const item = element('<div data-noerd-popup><button id="item">Item</button></div>').querySelector('#item')!

        press(item, 'Enter', { ctrlKey: true })
        expect(handler).not.toHaveBeenCalled()

        press(document.body, 'Enter', { ctrlKey: true })
        expect(handler).toHaveBeenCalledTimes(1)
    })

    it('still fires a page shortcut for a key an element already handled', () => {
        const handler = vi.fn()
        mountShortcut('ctrl+enter', handler)
        const editor = element('<div id="editor" tabindex="0">Text</div>').querySelector('#editor')!

        press(editor, 'Enter', { ctrlKey: true }, true)

        expect(handler).toHaveBeenCalledTimes(1)
    })
})
