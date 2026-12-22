import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { POPUP_ATTRIBUTE } from '../core/popup'
import HelpTooltip from '../components/ui/HelpTooltip'
import InputLabel from '../components/ui/InputLabel'
import Checkbox from '../components/ui/Checkbox'
import { FieldContext } from '../components/ui/context'
import { settled } from './ui-support'

/*
 | The help tooltip next to a field label, on the UI library's Tooltip: the
 | ARIA wiring, opening on focus and on a press, closing on Escape (which the
 | modal beneath must not see), the popup marker, and the label around it — a
 | press on the icon never reaches the labelled control.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
})

function pointer(type: string, pressed: boolean): PointerEvent {
    return new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: pressed ? 1 : 0, pointerId: 1, pointerType: 'mouse', isPrimary: true })
}

async function click(element: Element): Promise<void> {
    const down = element.dispatchEvent(pointer('pointerdown', true))
    const focusable = element.closest<HTMLElement>('button, input, select, textarea, [tabindex]')
    if (element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, buttons: 1 })) && down) {
        focusable?.focus()
    }
    element.dispatchEvent(pointer('pointerup', false))
    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
    await settled()
}

async function tabTo(element: HTMLElement): Promise<void> {
    ;(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    element.focus()
    await settled()
}

const trigger = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('button:not([role="checkbox"])')!
const content = (): HTMLElement => document.querySelector<HTMLElement>('[role="tooltip"]')!
const isOpen = (element: HTMLElement): boolean => element.hasAttribute('data-open') && !element.hasAttribute('hidden')

async function renderTooltip(props: Parameters<typeof HelpTooltip>[0] = { text: 'Shown on the invoice' }) {
    const view = render(<HelpTooltip {...props} />, { container: document.body.appendChild(document.createElement('div')) })
    await settled()

    return view
}

describe('rendering', () => {
    it('names the icon button by its hint, which is hidden while closed and marked as a popup', async () => {
        await renderTooltip()
        const button = trigger()
        const hint = content()

        expect(button.getAttribute('type')).toBe('button')
        expect(button.getAttribute('aria-labelledby')).toBe(hint.id)
        expect(hint.textContent?.trim()).toBe('Shown on the invoice')
        expect(hint.hasAttribute('hidden')).toBe(true)
        expect(hint.hasAttribute(POPUP_ATTRIBUTE)).toBe(true)
        expect(button.classList.contains('text-gray-400')).toBe(true)
        expect(button.querySelector('svg')).not.toBeNull()
    })

    it('renders nothing without a text', async () => {
        for (const text of [null, '', '   ']) {
            const view = await renderTooltip({ text })

            expect(view.container.querySelector('button')).toBeNull()
            cleanup()
        }
    })
})

describe('opening and closing', () => {
    it('opens when keyboard focus reaches the icon', async () => {
        await renderTooltip()

        await tabTo(trigger())

        expect(isOpen(content())).toBe(true)
    })

    it('opens and closes on a press of the icon', async () => {
        await renderTooltip()

        await click(trigger())
        expect(isOpen(content())).toBe(true)

        await click(trigger())
        expect(isOpen(content())).toBe(false)
    })

    it('closes on Escape and keeps the key from the modal beneath', async () => {
        await renderTooltip()
        const seenByWindow: boolean[] = []
        const listener = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') {
                seenByWindow.push(event.defaultPrevented)
            }
        }
        window.addEventListener('keydown', listener)

        try {
            await tabTo(trigger())
            document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
            await settled()
            expect(isOpen(content())).toBe(false)
        } finally {
            window.removeEventListener('keydown', listener)
        }

        expect(seenByWindow).toEqual([true])
    })
})

describe('inside a label', () => {
    it('a press on the icon opens the hint and leaves the checkbox alone; a press on the text toggles it', async () => {
        const onChange = vi.fn()
        render(
            <Checkbox value={false} onChange={onChange} id="is_active">
                Active <HelpTooltip text="Inactive records are hidden" />
            </Checkbox>,
            { container: document.body.appendChild(document.createElement('div')) },
        )
        await settled()

        expect(trigger().closest('label')?.getAttribute('for')).toBe('is_active')

        await click(trigger())

        expect(isOpen(content())).toBe(true)
        expect(onChange).not.toHaveBeenCalled()

        await click(document.querySelector('label')!)

        expect(onChange).toHaveBeenCalledWith(true)
    })

    it('InputLabel shows the hint, the translatable note and the proposal note side by side', async () => {
        const view = render(<InputLabel value="Name" helpText="The full name" translatable highlighted htmlFor="zz-name" />)
        await settled()

        const buttons = [...view.container.querySelectorAll('button')]
        const hints = [...view.container.querySelectorAll('[role="tooltip"]')]

        expect(view.container.querySelector('label')!.getAttribute('for')).toBe('zz-name')
        expect(buttons).toHaveLength(3)
        expect(hints[0].textContent).toBe('The full name')
        expect(buttons[1].classList).toContain('text-sky-500')
        expect(buttons[2].classList).toContain('text-amber-500')
        buttons.forEach((button, index) => expect(button.getAttribute('aria-labelledby')).toBe(hints[index].id))
    })

    it('InputLabel falls back to the field context', async () => {
        const view = render(
            <FieldContext value={{ helpText: 'From the block' }}>
                <InputLabel value="Name" />
            </FieldContext>,
        )
        await settled()

        expect(view.container.querySelector('[role="tooltip"]')?.textContent).toBe('From the block')
    })
})
