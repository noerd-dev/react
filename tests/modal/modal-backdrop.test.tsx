import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, http: { getClient: () => ({ request: vi.fn() }) } }))

const { default: ModalPanel } = await import('../../modal/components/ModalPanel')
const { default: ConfirmDialog } = await import('../../modal/components/ConfirmDialog')
const { modals, resetForTests } = await import('../../modal/store')
const { question } = await import('../../runtime/confirm')
type ModalEntry = import('../../modal/store').ModalEntry

/*
 | A click on the backdrop beside the panel closes the top modal like its close
 | button: it asks first while the form holds unsaved input, and a press that
 | began inside the panel (selecting text) or closed a popup closes nothing.
 */

function frameSurface(unsaved: boolean): ModalEntry['surface'] {
    const page = { component: 'customer/CustomerDetail', props: { detail: { page: {} } }, url: '/customers/1/edit', version: null }

    return { page, children: new Set(), unsaved: () => unsaved } as unknown as ModalEntry['surface']
}

function openEntry(): ModalEntry {
    const entry = {
        key: 'modal-1',
        component: 'customer/CustomerDetail',
        size: 'default',
        url: null,
        forceFullscreen: false,
        iteration: 1,
        open: true,
        closing: false,
        surface: frameSurface(false),
        onClose: null,
    } satisfies ModalEntry
    act(() => void modals.push(entry))

    return modals[modals.length - 1]
}

function mount(entry: ModalEntry): { backdrop: HTMLElement; panel: HTMLElement } {
    const view = render(
        <>
            <ModalPanel modal={entry}>
                <input aria-label="Name" />
            </ModalPanel>
            <ConfirmDialog />
        </>,
    )

    return { backdrop: view.container.querySelector<HTMLElement>('[data-noerd-modal-backdrop]')!, panel: view.container.querySelector<HTMLElement>('[role="dialog"]')! }
}

function clickOn(pressed: HTMLElement, released: HTMLElement, target: HTMLElement = released): void {
    act(() => {
        fireEvent.pointerDown(pressed)
        fireEvent.click(target)
    })
}

describe('the backdrop of a modal', () => {
    beforeEach(() => resetForTests())

    afterEach(() => {
        cleanup()
        document.body.innerHTML = ''
        resetForTests()
    })

    it('closes the modal on a click beside the panel', () => {
        const entry = openEntry()
        const { backdrop } = mount(entry)

        clickOn(backdrop, backdrop)

        expect(entry.closing).toBe(true)
    })

    it('closes nothing on a click inside the panel or a press that began there', () => {
        const entry = openEntry()
        const { backdrop, panel } = mount(entry)

        clickOn(panel, panel)
        clickOn(panel, backdrop)

        expect(entry.closing).toBe(false)
    })

    it('closes the modal on a click below a large panel, also where a part of its page reaches past it', () => {
        const entry = openEntry()
        const { panel } = mount(entry)
        panel.getBoundingClientRect = () => ({ left: 100, right: 900, top: 50, bottom: 700, width: 800, height: 650, x: 100, y: 50, toJSON: () => ({}) })
        const inside = panel.querySelector('input')!

        act(() => {
            fireEvent.pointerDown(inside, { clientX: 400, clientY: 300 })
            fireEvent.click(inside, { clientX: 400, clientY: 300 })
        })
        expect(entry.closing).toBe(false)

        act(() => {
            fireEvent.pointerDown(inside, { clientX: 400, clientY: 760 })
            fireEvent.click(inside, { clientX: 400, clientY: 760 })
        })
        expect(entry.closing).toBe(true)
    })

    it('closes nothing while a popup was open: that click closes the popup', () => {
        const entry = openEntry()
        const { backdrop } = mount(entry)
        const popup = document.createElement('div')
        popup.setAttribute('data-noerd-popup', '')
        document.body.appendChild(popup)

        clickOn(backdrop, backdrop)

        expect(entry.closing).toBe(false)
    })

    it('asks before it throws unsaved input away', async () => {
        const entry = openEntry()
        entry.surface = frameSurface(true)
        const { backdrop } = mount(entry)

        clickOn(backdrop, backdrop)
        await act(async () => {})
        expect(entry.closing).toBe(false)
        expect(question.value?.text).toBe('Discard the changes?')

        await act(async () => question.value!.answer(true))
        expect(entry.closing).toBe(true)
    })
})
