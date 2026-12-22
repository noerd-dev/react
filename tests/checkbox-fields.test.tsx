import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import type { ComponentType } from 'react'
import { isEditableElement } from '../core/keyboard'
import { testRecordForm } from '../testing/record-form'
import DefaultCheckbox from '../fields/themes/default/checkbox'
import NumberedCheckbox from '../fields/themes/numbered/checkbox'
import SettingsCheckbox from '../fields/themes/settings/checkbox'
import { settled } from './ui-support'

/*
 | The checkbox elements of the form themes (default, numbered: a checkbox;
 | settings: a switch) render the UI library's Checkbox and Switch: a
 | <button role="checkbox|switch"> with the field's name as id and a hidden
 | native checkbox beside it. The values are those of the native checkbox:
 | checked for true, 1, "1", "true"; a toggle writes true or false; nothing on
 | mount; readonly disables it. A click on the label toggles; Space is the
 | button's own key; Enter never toggles and submits only a form with a submit
 | button. The state shows in data-checked / data-unchecked. A focused
 | checkbox keeps the page shortcuts away, like the native input did.
 | components/ui Checkbox and Toggle are proven in ui-controls.test.tsx.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
})

type Element = ComponentType<any>

async function renderField(Component: Element, start: unknown, field: Record<string, unknown> = {}, wrap: 'none' | 'form' | 'form-with-submit' = 'none') {
    const { form, wrapper } = testRecordForm({ is_active: start })
    const set = vi.spyOn(form, 'set')
    const submitted = vi.fn((event: { preventDefault(): void }) => event.preventDefault())
    const element = <Component field={{ name: 'is_active', label: 'Active', ...field }} />

    render(
        wrap === 'none' ? (
            element
        ) : (
            <form onSubmit={submitted}>
                {element}
                {wrap === 'form-with-submit' && (
                    <button type="submit" id="zz-submit">
                        Save
                    </button>
                )}
            </form>
        ),
        { wrapper },
    )
    await settled()

    const control = document.querySelector('[id$="is_active"]') as HTMLButtonElement

    return { form, set, submitted, control }
}

function key(element: HTMLElement, name: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
    act(() => void element.dispatchEvent(event))

    return event
}

const themes: { theme: string; component: Element; role: string }[] = [
    { theme: 'default', component: DefaultCheckbox, role: 'checkbox' },
    { theme: 'numbered', component: NumberedCheckbox, role: 'checkbox' },
    { theme: 'settings', component: SettingsCheckbox, role: 'switch' },
]

describe.each(themes)('$theme/checkbox', ({ component, role }) => {
    it("renders the library's control reached by its label", async () => {
        const { control } = await renderField(component, false)

        expect(control.tagName).toBe('BUTTON')
        expect(control.getAttribute('role')).toBe(role)
        expect(control.dataset.slot).toBe(role)
        expect(control.type).toBe('button')
        expect(control.labels?.[0]?.getAttribute('for')).toBe(control.id)
        expect(control.labels?.[0]?.textContent).toContain('Active')
        expect(control.parentElement?.querySelector('input[type="checkbox"][aria-hidden="true"]')).not.toBeNull()
    })

    it.each([
        [true, true],
        [1, true],
        ['1', true],
        ['true', true],
        [false, false],
        [0, false],
        ['0', false],
        [null, false],
    ])('shows %j as checked=%s and writes nothing on mount', async (start, checked) => {
        const { control, set } = await renderField(component, start)

        expect(control.getAttribute('aria-checked')).toBe(String(checked))
        expect(control.hasAttribute('data-checked')).toBe(checked)
        expect(control.hasAttribute('data-unchecked')).toBe(!checked)
        expect(set).not.toHaveBeenCalled()
    })

    it.each([
        [1, false],
        ['0', true],
        [null, true],
    ])('writes a boolean when %j is toggled, like the native checkbox', async (start, written) => {
        const { control, form } = await renderField(component, start)

        await act(async () => control.click())
        await settled()

        expect(form.values.is_active).toBe(written)
        expect(control.getAttribute('aria-checked')).toBe(String(written))
    })

    it('toggles on a click on its label', async () => {
        const { control, form } = await renderField(component, false)

        await act(async () => (control.labels![0] as HTMLLabelElement).click())
        await settled()

        expect(form.values.is_active).toBe(true)
    })

    it('leaves Space to the button, which the browser presses', async () => {
        const { control } = await renderField(component, false)

        expect(key(control, ' ').defaultPrevented).toBe(false)
    })

    it('neither toggles nor submits a form without a submit button on Enter', async () => {
        const { control, form, submitted } = await renderField(component, false, {}, 'form')

        const enter = key(control, 'Enter')
        await settled()

        expect(enter.defaultPrevented).toBe(true)
        expect(submitted).not.toHaveBeenCalled()
        expect(form.values.is_active).toBe(false)
    })

    it("presses the form's submit button on Enter, and does not toggle", async () => {
        const { control, form, submitted } = await renderField(component, false, {}, 'form-with-submit')

        key(control, 'Enter')
        await settled()

        expect(submitted).toHaveBeenCalledOnce()
        expect(form.values.is_active).toBe(false)
    })

    it('is disabled while the field is readonly', async () => {
        const { control, form } = await renderField(component, true, { readOnly: true })

        await act(async () => control.click())
        await settled()

        expect(control.disabled).toBe(true)
        expect(control.hasAttribute('data-disabled')).toBe(true)
        expect(form.values.is_active).toBe(true)
    })

    it('keeps the page shortcuts away while focused, like the native input', async () => {
        const { control } = await renderField(component, false)

        expect(isEditableElement(control)).toBe(true)
    })
})

describe('the look', () => {
    it('keeps the classes of the native checkbox on the button (css/noerd.css styles [data-slot="checkbox"])', async () => {
        const { control } = await renderField(DefaultCheckbox, true)

        expect([...control.classList]).toEqual(['text-brand-primary', 'focus:ring-brand-border', 'h-4', 'w-4', 'rounded-sm', 'border', 'border-gray-300'])
    })

    it('draws the switch knob after the button, so its peer-data-checked classes follow it', async () => {
        const { control } = await renderField(SettingsCheckbox, true)
        const knob = control.parentElement!.querySelector('span[aria-hidden="true"]')!

        expect(control.classList).toContain('peer')
        expect(control.compareDocumentPosition(knob) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(knob.className).toContain('peer-data-checked:translate-x-5')
    })
})
