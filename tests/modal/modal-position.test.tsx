import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import ModalPanel from '../../modal/components/ModalPanel'
import { modals, resetForTests, type ModalEntry } from '../../modal/store'

/*
 | Where a modal stands: in the middle, or as a narrower panel at the right edge
 | where the page data of its screen says so.
 */

describe('the position of a modal', () => {
    function open(props: Record<string, unknown>): string[] {
        const entry = {
            key: 'modal-1',
            component: 'zz/Page',
            size: 'default',
            url: null,
            forceFullscreen: false,
            iteration: 1,
            open: false,
            closing: false,
            surface: { page: { component: 'zz/Page', props, url: '/zz', version: null } } as unknown as ModalEntry['surface'],
            onClose: null,
        } satisfies ModalEntry
        modals.push(entry)

        return [...render(<ModalPanel modal={entry} />).getByRole('dialog').classList]
    }

    beforeEach(resetForTests)
    afterEach(() => {
        cleanup()
        resetForTests()
    })

    it.each([
        ['a form', { detail: { page: { modalPosition: 'right' } } }],
        ['a list', { list: { modalPosition: 'right' } }],
        ['a dashboard', { dashboard: { modalPosition: 'right' } }],
        ['a custom page', { custom: { modalPosition: 'right' } }],
    ])('stands at the right edge for %s that says so, without taking the full width', (_, props) => {
        const classes = open(props)

        expect(classes).toContain('ml-auto')
        expect(classes).toContain('max-w-4xl')
        expect(classes).not.toContain('max-w-full')
    })

    it('stands in the middle otherwise', () => {
        expect(open({ detail: { page: { modalPosition: 'center' } } })).toContain('sm:max-w-7xl')
    })
})
