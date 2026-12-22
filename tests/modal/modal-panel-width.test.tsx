import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, type RenderResult } from '@testing-library/react'
import ModalPanel from '../../modal/components/ModalPanel'
import { modalFullscreen, modals, resetForTests, type ModalEntry } from '../../modal/store'
import { reactivity } from '../../core/reactivity'

/*
 | The width of a modal: the short form of a new record (`quickCreate` of its
 | page data) and a modal opened as narrow are slim panels, also while the
 | browser prefers fullscreen modals; the full form takes the ordinary width.
 */

function framePage(quickCreate: boolean) {
    return { component: 'sales/OrderDetail', props: { detail: { page: { quickCreate } } }, url: '/sales/orders/create', version: null }
}

describe('the width of a modal', () => {
    let view: RenderResult

    function open(quickCreate: boolean, size: ModalEntry['size'] = 'default') {
        const page = reactivity.cell(framePage(quickCreate))
        const entry = {
            key: 'modal-1',
            component: 'sales/OrderDetail',
            size,
            url: null,
            forceFullscreen: false,
            iteration: 1,
            open: false,
            closing: false,
            surface: {
                get page() {
                    return page.value
                },
            } as unknown as ModalEntry['surface'],
            onClose: null,
        } satisfies ModalEntry
        modals.push(entry)
        view = render(<ModalPanel modal={entry} />)

        return page
    }

    const classes = (): string[] => [...view.getByRole('dialog').classList]
    const togglesFullscreen = (): boolean => (view.container.textContent ?? '').includes('Toggle fullscreen')

    beforeEach(resetForTests)
    afterEach(() => {
        cleanup()
        resetForTests()
    })

    it.each([
        ['the short form of a new record', true, 'default'],
        ['a modal opened as narrow', false, 'narrow'],
    ] as const)('is narrow for %s, fullscreen preferred or not', (_, quickCreate, size) => {
        open(quickCreate, size)

        expect(classes()).toContain('sm:max-w-lg')
        expect(togglesFullscreen()).toBe(false)

        act(() => void (modalFullscreen.value = true))

        expect(classes()).toContain('sm:max-w-lg')
        expect(classes()).not.toContain('sm:max-w-full')
    })

    it('grows once the first save leads to the full form', () => {
        const page = open(true)

        act(() => void (page.value = framePage(false)))

        expect(classes()).toContain('sm:max-w-7xl')
        expect(togglesFullscreen()).toBe(true)
    })

    it('follows the fullscreen preference with the full form', () => {
        modalFullscreen.value = true
        open(false)

        expect(classes()).toContain('sm:max-w-full')
    })
})
