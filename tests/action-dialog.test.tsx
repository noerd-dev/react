import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { DetailData } from '../components/detail/types'
import { setTranslations } from '../runtime/i18n'

const surface = { visit: vi.fn(async () => {}), close: vi.fn() }

vi.mock('../hooks/useSurface', () => ({ useSurface: () => surface }))
vi.mock('../components/detail/NoerdDetail', () => ({ default: ({ detail }: { detail: DetailData }) => <div data-zz-form>{detail.answer?.message}</div> }))
vi.mock('../components/setup/SetupPage', () => ({
    default: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => (
        <div>
            {children}
            {footer}
        </div>
    ),
}))

const { default: Dialog } = await import('../components/action/NoerdDialog')

/*
 | The dialog of a resource (components/action/NoerdDialog.tsx, drawn by the
 | core page noerd/Dialog): its form or its answer, read once — and above the
 | form of a dialog that follows another one the answer of the one before.
 */

const detail = { page: { modalTitle: 'Zz action' } } as unknown as DetailData

afterEach(() => cleanup())

describe('the dialog of a resource', () => {
    it('shows the form while there is no answer', () => {
        const { container } = render(<Dialog detail={detail} answer={null} />)

        expect(container.innerHTML).toContain('data-zz-form')
    })

    it('shows the answer with a value shown once', () => {
        setTranslations({})
        const { container } = render(<Dialog detail={detail} answer={{ message: 'Zz done.', lines: [{ label: 'Password', value: 'zz-secret', secret: true }] }} />)

        expect(container.innerHTML).toContain('Zz done.')
        expect(container.innerHTML).toContain('zz-secret')
        expect(container.innerHTML).toContain('Shown only once')
        expect(container.innerHTML).not.toContain('data-zz-form')
    })

    it('shows the answer of the dialog before above its form', () => {
        const { container } = render(<Dialog detail={detail} answer={null} previous={{ message: 'Zz account created.', lines: [] }} />)

        expect(container.innerHTML).toContain('data-zz-form')
        expect(container.innerHTML).toContain('Zz account created.')
    })
})
