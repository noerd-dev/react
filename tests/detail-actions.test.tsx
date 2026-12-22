import { afterEach, describe, expect, it, vi, type Mock } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import type { DetailAction } from '../components/detail/types'
import type { Surface } from '../hooks/useSurface'

const postAction = vi.fn(async (_url: string) => ({ ok: true, redirect: null }))

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    router: { visit: vi.fn() },
}))
vi.mock('../runtime/actions', () => ({ postAction }))

const { default: DetailActions } = await import('../components/detail/DetailActions')
const { SurfaceProvider } = await import('../hooks/useSurface')

/*
 | The `actions:` bar above a form (components/detail/DetailActions.tsx): a
 | link opens its page, an action of the resource posts to the record and
 | reads the form again.
 */

afterEach(() => {
    cleanup()
    postAction.mockClear()
})

function renderActions(actions: DetailAction[]) {
    const surface = { follow: vi.fn(), reload: vi.fn(async () => {}), changed: vi.fn(async () => {}) } as unknown as Surface & {
        follow: Mock<Surface['follow']>
        reload: Mock<Surface['reload']>
    }
    const view = render(
        <SurfaceProvider surface={surface}>
            <DetailActions actions={actions} />
        </SurfaceProvider>,
    )

    return { button: view.container.querySelector('button')!, surface }
}

const settle = () => act(async () => {})

describe('the actions above a form', () => {
    it('open the page of a link', async () => {
        const link = { url: '/customers/1/addresses', modal: true, newTab: false }
        const { button, surface } = renderActions([{ label: 'Addresses', icon: null, show: null, link, confirm: null }])

        fireEvent.click(button)
        await settle()

        expect(surface.follow).toHaveBeenCalledWith(link, expect.objectContaining({ onClose: expect.any(Function) }))
        expect(postAction).not.toHaveBeenCalled()

        // What the dialog above wrote shows in the form once it closes.
        surface.follow.mock.calls[0][1]!.onClose!()
        expect(surface.reload).toHaveBeenCalled()
    })

    it('show a step that cannot run now disabled, with the reason', async () => {
        const { button, surface } = renderActions([{ label: 'Grant sign-in', icon: null, show: null, link: null, url: null, confirm: null, unavailable: 'The employee already has a sign-in.' }])

        expect(button.disabled).toBe(true)
        expect(button.title).toBe('The employee already has a sign-in.')

        fireEvent.click(button)
        await settle()

        expect(postAction).not.toHaveBeenCalled()
        expect(surface.follow).not.toHaveBeenCalled()
    })

    it('post an action of the resource and read the form again', async () => {
        const url = '/customer/addresses/2/actions/make_default'
        const { button, surface } = renderActions([{ label: 'Make default address', icon: null, show: null, link: null, url, confirm: null }])

        fireEvent.click(button)
        await settle()

        expect(postAction).toHaveBeenCalledWith(url)
        expect(surface.reload).toHaveBeenCalled()
        expect(surface.follow).not.toHaveBeenCalled()
    })

    it('ask first when the action wants a confirmation', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
        const { button } = renderActions([{ label: 'Archive', icon: null, show: null, link: null, url: '/x/1/actions/archive', confirm: 'Archive it?' }])

        fireEvent.click(button)
        await settle()

        expect(confirm).toHaveBeenCalledWith('Archive it?')
        expect(postAction).not.toHaveBeenCalled()
        confirm.mockRestore()
    })
})
