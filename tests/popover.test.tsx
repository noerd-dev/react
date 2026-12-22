import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { useState } from 'react'
import { POPUP_ATTRIBUTE } from '../core/popup'
import Popover from '../components/ui/Popover'
import { popoverPopup } from '../components/ui/lazy-popup'
import { settled } from './ui-support'

/*
 | The popover on the UI library's Popover: a panel of the caller's content
 | beside a trigger the caller binds; it closes from inside, on a press outside
 | and on Escape (which the modal beneath never sees), and
 | follows a controlled `open`.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
})

const triggers = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-slot="popover-trigger"]')]
const contents = (): HTMLElement[] =>
    [...document.querySelectorAll<HTMLElement>('[data-slot="popover-content"]')].filter((element) => element.hasAttribute('data-open') && !element.hasAttribute('hidden'))

async function press(key: string): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    ;(document.activeElement ?? document.body).dispatchEvent(event)
    await settled()

    return event.defaultPrevented
}

async function pointerPress(element: HTMLElement): Promise<void> {
    element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, detail: 1 }))
    element.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, cancelable: true, button: 0, detail: 1 }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, detail: 1 }))
    await settled()
}

async function renderPopover(controlled?: { value: boolean }): Promise<void> {
    function Host() {
        const [open, setOpen] = useState(false)
        const control = controlled
            ? {
                  open,
                  onOpenChange: (value: boolean) => {
                      controlled.value = value
                      setOpen(value)
                  },
              }
            : {}

        return (
            <div>
                <Popover
                    {...control}
                    trigger={({ props }) => (
                        <button {...props} className="zz-trigger">
                            Details
                        </button>
                    )}
                >
                    {({ close }) => (
                        <>
                            <input id="zz-field" type="text" />
                            <button id="zz-done" type="button" onClick={close}>
                                Done
                            </button>
                        </>
                    )}
                </Popover>
                <button id="zz-outside" type="button">
                    Outside
                </button>
            </div>
        )
    }
    render(<Host />, { container: document.body.appendChild(document.createElement('div')) })
    await popoverPopup.load()
    await settled()
}

describe('the popover', () => {
    it('renders a stand-in trigger with the caller’s markup until the library has loaded', async () => {
        render(
            <Popover
                trigger={({ props }) => (
                    <button {...props} className="zz-trigger">
                        Details
                    </button>
                )}
            />,
        )

        const standIn = document.querySelector<HTMLButtonElement>('.zz-trigger')!

        expect(standIn.getAttribute('aria-haspopup')).toBe('dialog')
        expect(standIn.getAttribute('aria-expanded')).toBe('false')
        expect(standIn.type).toBe('button')

        await popoverPopup.load()
        await settled()

        expect(triggers()[0].classList.contains('zz-trigger')).toBe(true)
    })

    it('opens on a press, marks its content as a popup dialog and closes from the content', async () => {
        await renderPopover()

        await pointerPress(triggers()[0])

        expect(contents()).toHaveLength(1)
        expect(contents()[0].hasAttribute(POPUP_ATTRIBUTE)).toBe(true)
        expect(contents()[0].getAttribute('role')).toBe('dialog')
        expect(triggers()[0].getAttribute('aria-expanded')).toBe('true')

        await pointerPress(document.getElementById('zz-done')!)

        expect(contents()).toHaveLength(0)
    })

    it('a press outside closes it and still reaches what it hit', async () => {
        await renderPopover()
        const reached = vi.fn()
        document.getElementById('zz-outside')!.addEventListener('click', reached)

        await pointerPress(triggers()[0])
        await pointerPress(document.getElementById('zz-outside')!)

        expect(contents()).toHaveLength(0)
        expect(reached).toHaveBeenCalledTimes(1)
    })

    it('Escape closes it, marked handled, and hands the focus back', async () => {
        await renderPopover()

        await pointerPress(triggers()[0])
        document.getElementById('zz-field')!.focus()

        expect(await press('Escape')).toBe(true)
        expect(contents()).toHaveLength(0)
        expect(document.activeElement).toBe(triggers()[0])
    })

    it('follows a controlled open', async () => {
        const open = { value: false }
        await renderPopover(open)

        await pointerPress(triggers()[0])
        expect(open.value).toBe(true)

        await pointerPress(document.getElementById('zz-done')!)
        expect(open.value).toBe(false)
    })
})
