import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render as renderView } from '@testing-library/react'
import Button from '../components/ui/Button'

/*
 | The button on the UI library's Button: still a native <button> with the
 | type, classes and attributes it had. A press hands `onClick` the event: a handler that
 | returns a promise does not leave the button pending (it stays pressable),
 | and an error a handler throws is reported instead of becoming the library's
 | error state. Bound as the trigger of another library part (its props carry a
 | data-slot), it stays a plain <button>.
 */

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

function render(props: Record<string, unknown>): HTMLButtonElement {
    const view = renderView(<Button {...props}>Save</Button>)

    return view.container.querySelector('button')!
}

async function press(button: HTMLButtonElement): Promise<void> {
    await act(async () => {
        button.click()
        await new Promise((resolve) => setTimeout(resolve, 0))
    })
}

describe("the library's button", () => {
    it('renders a native button with the type of its variant', () => {
        expect(render({}).type).toBe('submit')
        expect(render({ variant: 'secondary' }).type).toBe('button')
        expect(render({ variant: 'primary', type: 'button' }).type).toBe('button')
        expect(render({}).dataset.slot).toBe('button')
        expect(render({}).tagName).toBe('BUTTON')
    })

    it('lets attributes through to the button', () => {
        const button = render({ 'data-zz-kind': 'plain', 'aria-label': 'Remove', title: 'Remove', className: 'zz-extra' })

        expect(button.dataset.zzKind).toBe('plain')
        expect(button.getAttribute('aria-label')).toBe('Remove')
        expect(button.title).toBe('Remove')
        expect(button.classList).toContain('zz-extra')
        expect(button.classList).toContain('h-8')
    })

    it('calls onClick once per press, with the event', async () => {
        const clicked = vi.fn()
        const button = render({ variant: 'secondary', onClick: clicked })

        await press(button)

        expect(clicked).toHaveBeenCalledOnce()
        expect(clicked.mock.calls[0][0].nativeEvent).toBeInstanceOf(MouseEvent)
    })

    it('stays pressable while a handler’s promise runs', async () => {
        const clicked = vi.fn(() => new Promise<void>(() => {}))
        const button = render({ variant: 'secondary', onClick: clicked })

        await press(button)
        await press(button)

        expect(clicked).toHaveBeenCalledTimes(2)
        expect(button.hasAttribute('aria-busy')).toBe(false)
        expect(button.hasAttribute('data-pending')).toBe(false)
    })

    it("reports a handler's error instead of keeping it", async () => {
        const reported = vi.fn()
        vi.spyOn(globalThis, 'reportError').mockImplementation(reported)
        const button = render({
            variant: 'secondary',
            onClick: () => {
                throw new Error('zz-broken')
            },
        })

        await press(button)

        expect(reported).toHaveBeenCalledOnce()
        expect((reported.mock.calls[0][0] as Error).message).toBe('zz-broken')
        expect(button.hasAttribute('data-error')).toBe(false)
    })

    it('is not pressed while disabled', async () => {
        const clicked = vi.fn()
        const button = render({ variant: 'secondary', disabled: true, onClick: clicked })

        await press(button)

        expect(button.disabled).toBe(true)
        expect(clicked).not.toHaveBeenCalled()
    })

    it('stays a plain button bound as the trigger of another part', async () => {
        const clicked = vi.fn()
        const view = renderView(
            <Button data-slot="menu-trigger" aria-haspopup="menu" variant="pill" onClick={clicked}>
                Tenants
            </Button>,
        )
        const button = view.container.querySelector('button')!

        await press(button)

        expect(button.tagName).toBe('BUTTON')
        expect(button.dataset.slot).toBe('menu-trigger')
        expect(button.getAttribute('aria-haspopup')).toBe('menu')
        expect(button.type).toBe('button')
        expect(clicked).toHaveBeenCalledOnce()
    })
})
