import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { DetailData } from '../components/detail/types'
import { SurfaceProvider, type Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ props: {}, url: '/' }),
    Head: () => null,
    router: { visit: vi.fn() },
}))

const { default: NoerdDialog } = await import('../components/action/NoerdDialog')

/*
 | A dialog shown as a browser page (a chain that ended on a full page) leaves
 | the page once its answer is closed: to the address the server named (the
 | form of its record), instead of staying on the filled dialog.
 */

afterEach(cleanup)

describe('a dialog shown as a page', () => {
    it('goes to the address the server named when its answer is closed', () => {
        const close = vi.fn()
        const surface = { kind: 'page', close, follow: vi.fn() } as unknown as Surface
        const detail = { page: { modalTitle: 'Lists' } } as unknown as DetailData

        const view = render(
            <SurfaceProvider surface={surface}>
                <NoerdDialog detail={detail} answer={{ message: 'Done.', lines: [] }} leave="/sales/customers/7/edit" />
            </SurfaceProvider>,
        )
        fireEvent.click(view.getByRole('button', { name: 'Close' }))

        expect(close).toHaveBeenCalledWith('/sales/customers/7/edit')
    })
})
