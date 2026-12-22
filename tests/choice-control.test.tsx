import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { POPUP_ATTRIBUTE } from '../core/popup'
import type { ChoiceOptionsInput } from '../core/choice'
import ChoiceControl from '../components/ui/ChoiceControl'
import { settled } from './ui-support'

/*
 | One choice (components/ui/ChoiceControl): a native select for a handful of
 | options, the UI library's Combobox for more. Both hand the caller string
 | values, write nothing on mount, and the searchable field writes only when a
 | person chooses or clears.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
})

function countries(count: number): Array<{ value: string; label: string }> {
    return Array.from({ length: count }, (_, index) => ({ value: `C${index + 1}`, label: index === 10 ? 'Österreich' : `Country ${index + 1}` }))
}

async function type(input: HTMLInputElement, text: string): Promise<void> {
    input.focus()
    fireEvent.input(input, { target: { value: text } })
    await settled()
}

async function press(key: string): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    ;(document.activeElement ?? document.body).dispatchEvent(event)
    await settled()

    return event.defaultPrevented
}

async function renderChoice(props: Record<string, unknown> = {}, initial: unknown = '') {
    const writes: unknown[] = []
    const model = { value: initial }
    function Host() {
        const [value, setValue] = useState<unknown>(initial)

        return (
            <div>
                <label htmlFor="country">Country</label>
                <ChoiceControl
                    id="country"
                    {...props}
                    options={props.options as ChoiceOptionsInput}
                    value={value}
                    onChange={(next) => {
                        writes.push(next)
                        model.value = next
                        setValue(next)
                    }}
                />
            </div>
        )
    }
    render(<Host />, { container: document.body.appendChild(document.createElement('div')) })
    await settled()

    return { writes, model }
}

const nativeSelect = (): HTMLSelectElement | null => document.querySelector('select')
const comboboxInput = (): HTMLInputElement | null => document.querySelector('[data-slot="combobox-input"]')
const listContent = (): HTMLElement | null => document.querySelector('[data-slot="combobox-content"]')

function isOpen(): boolean {
    const content = listContent()

    return content !== null && content.hasAttribute('data-open') && !content.hasAttribute('hidden')
}

function itemLabels(): string[] {
    return [...document.querySelectorAll<HTMLElement>('[data-slot="combobox-item"]')].filter((item) => !item.hasAttribute('hidden')).map((item) => item.textContent?.trim() ?? '')
}

describe('which rendering', () => {
    it('renders the native select for ten options and the combobox for eleven', async () => {
        await renderChoice({ options: countries(10) })
        expect(nativeSelect()?.getAttribute('data-noerd-choice')).toBe('native')
        expect(comboboxInput()).toBeNull()

        cleanup()
        await renderChoice({ options: countries(11) })
        expect(nativeSelect()).toBeNull()
        expect(comboboxInput()).not.toBeNull()
        expect(document.querySelector('[data-noerd-choice="searchable"]')).not.toBeNull()
    })

    it('takes `searchable` as an override in both directions', async () => {
        await renderChoice({ options: countries(3), searchable: true })
        expect(comboboxInput()).not.toBeNull()

        cleanup()
        await renderChoice({ options: countries(30), searchable: false })
        expect(nativeSelect()).not.toBeNull()
    })

    it('keeps the native select on a touch device', async () => {
        vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', media: query, addEventListener() {}, removeEventListener() {} }))
        await renderChoice({ options: countries(30) })

        expect(nativeSelect()).not.toBeNull()
    })

    it('puts the control classes on the field and the layout classes around it', async () => {
        await renderChoice({ options: countries(13), controlClass: 'zz-control', layoutClass: 'zz-layout' })

        expect(comboboxInput()!.className).toContain('zz-control')
        expect(document.querySelector('[data-noerd-choice="searchable"]')!.className).toContain('zz-layout')
    })
})

describe('the native select', () => {
    it('hands the caller string values and "" for the empty choice', async () => {
        const { writes } = await renderChoice({ options: [{ value: 5, label: 'Five' }, 'Red'], emptyLabel: 'Please select' }, 5)
        const select = nativeSelect()!

        expect(select.value).toBe('5')
        expect([...select.options].map((option) => option.value)).toEqual(['', '5', 'Red'])

        fireEvent.change(select, { target: { value: 'Red' } })
        fireEvent.change(select, { target: { value: '' } })

        expect(writes).toEqual(['Red', ''])
    })

    it('renders an unlisted value only when asked, and is disabled and invalid on request', async () => {
        await renderChoice({ options: ['A'], showUnlisted: true, disabled: true, invalid: true }, 'XX')
        const select = nativeSelect()!

        expect([...select.options].map((option) => option.value)).toEqual(['XX', 'A'])
        expect(select.disabled).toBe(true)
        expect(select.getAttribute('aria-invalid')).toBe('true')
        expect(select.labels?.[0]?.textContent).toBe('Country')
    })
})

describe('the searchable field', () => {
    it('shows the label of the current value — 5 matches "5" — and writes nothing on mount', async () => {
        const { writes } = await renderChoice({ options: Array.from({ length: 12 }, (_, index) => ({ value: index, label: `Rate ${index}` })) }, 5)

        expect(comboboxInput()!.value).toBe('Rate 5')
        expect(comboboxInput()!.labels?.[0]?.textContent).toBe('Country')
        expect(writes).toEqual([])
    })

    it('filters by label as one types', async () => {
        await renderChoice({ options: countries(13) })

        await type(comboboxInput()!, 'country 1')
        expect(isOpen()).toBe(true)
        expect(itemLabels()).toEqual(['Country 1', 'Country 10', 'Country 12', 'Country 13'])
    })

    it('a choice by keyboard hands the caller the string value and closes the list', async () => {
        const { writes } = await renderChoice({ options: countries(13) })

        await type(comboboxInput()!, 'country 12')
        expect(await press('Enter')).toBe(true)

        expect(writes).toEqual(['C12'])
        expect(comboboxInput()!.value).toBe('Country 12')
        expect(isOpen()).toBe(false)
    })

    it('with an empty choice, the clear button clears the value to ""', async () => {
        const { writes } = await renderChoice({ options: countries(13), emptyLabel: '' }, 'C2')

        await act(async () => (document.querySelector('[data-slot="combobox-clear"]') as HTMLButtonElement).click())
        await settled()

        expect(writes).toEqual([''])
    })

    it('without an empty choice offers no clear button', async () => {
        await renderChoice({ options: countries(13), emptyLabel: null }, 'C2')

        expect(document.querySelector('[data-slot="combobox-clear"]')).toBeNull()
    })

    it('marks the open list as a popup and lists every option without the empty choice', async () => {
        await renderChoice({ options: [{ value: '', label: 'Nothing' }, ...countries(13)], emptyLabel: '' })

        comboboxInput()!.focus()
        await press('ArrowDown')

        expect(listContent()!.hasAttribute(POPUP_ATTRIBUTE)).toBe(true)
        expect(itemLabels()).toHaveLength(13)
        expect(itemLabels()).not.toContain('Nothing')
    })

    it('Escape closes the list first and leaves the next one to the modal beneath', async () => {
        await renderChoice({ options: countries(13) }, 'C1')
        const seenByWindow: boolean[] = []
        const listener = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') {
                seenByWindow.push(event.defaultPrevented)
            }
        }
        window.addEventListener('keydown', listener)

        try {
            comboboxInput()!.focus()
            await press('ArrowDown')
            expect(isOpen()).toBe(true)

            await press('Escape')
            expect(isOpen()).toBe(false)

            await press('Escape')
        } finally {
            window.removeEventListener('keydown', listener)
        }

        expect(seenByWindow).toEqual([true, false])
    })

    it('Enter on the closed field submits nothing', async () => {
        const { writes } = await renderChoice({ options: countries(13) }, 'C1')

        comboboxInput()!.focus()

        expect(await press('Enter')).toBe(true)
        expect(writes).toEqual([])
    })
})
