import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, http: { getClient: () => ({ request: vi.fn() }) } }))

const { default: ModalStack } = await import('../../modal/components/ModalStack')
const { modals, resetForTests, setModalPanel } = await import('../../modal/store')
const { question } = await import('../../runtime/confirm')
type ModalEntry = import('../../modal/store').ModalEntry

/*
 | Escape closes the top modal, unless something on the way up already handled
 | the key with preventDefault(): an element inside the modal, or a document
 | listener added AFTER the stack mounted — the way the UI library closes its
 | popups. The stack therefore listens on window, after every document listener.
 */

/** A panel that renders nothing: the test is about the stack's key handling, not the page in it. */
function EmptyPanel(_: { modal: ModalEntry }) {
    return <div />
}

function openEntry(key = 'modal-1'): ModalEntry {
    const entry = {
        key,
        component: 'customer/CustomerDetail',
        size: 'default',
        url: null,
        forceFullscreen: false,
        iteration: 1,
        open: true,
        closing: false,
        surface: {} as ModalEntry['surface'],
        onClose: null,
    } satisfies ModalEntry
    act(() => void modals.push(entry))

    return modals[modals.length - 1]
}

function escape(target: EventTarget): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => void target.dispatchEvent(event))

    return event
}

describe('modal stack escape', () => {
    const cleanups: Array<() => void> = []

    beforeEach(() => {
        document.body.innerHTML = ''
        resetForTests()
        setModalPanel(EmptyPanel)
        render(<ModalStack />)
    })

    afterEach(() => {
        cleanup()
        cleanups.splice(0).forEach((done) => done())
        setModalPanel(null)
        resetForTests()
    })

    it('closes the top modal on an unhandled Escape', () => {
        const entry = openEntry()

        const event = escape(document.body)

        expect(entry.closing).toBe(true)
        expect(event.defaultPrevented).toBe(true)
    })

    it('asks before an Escape throws unsaved input away', async () => {
        const entry = openEntry()
        entry.surface = { children: new Set(), unsaved: () => true } as unknown as ModalEntry['surface']

        escape(document.body)
        expect(entry.closing).toBe(false)
        expect(question.value?.text).toBe('Discard the changes?')

        await act(async () => question.value!.answer(true))
        expect(entry.closing).toBe(true)
    })

    it('keeps the modal open when an element handled the Escape', () => {
        const entry = openEntry()
        const field = document.createElement('input')
        field.addEventListener('keydown', (event) => event.preventDefault())
        document.body.appendChild(field)

        escape(field)

        expect(entry.closing).toBe(false)
    })

    it('keeps the modal open when a document listener added later handled the Escape', () => {
        const entry = openEntry()
        const popupListener = (event: KeyboardEvent): void => event.preventDefault()
        document.addEventListener('keydown', popupListener)
        cleanups.push(() => document.removeEventListener('keydown', popupListener))

        escape(document.body)

        expect(entry.closing).toBe(false)
    })

    it('ignores Escape while no modal is open', () => {
        const event = escape(document.body)

        expect(event.defaultPrevented).toBe(false)
    })
})
