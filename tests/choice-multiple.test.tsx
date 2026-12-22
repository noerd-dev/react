import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { POPUP_ATTRIBUTE } from '../core/popup'
import ChoiceMultiple from '../components/ui/ChoiceMultiple'
import { choiceMultipleCombobox } from '../components/ui/lazy-popup'
import { settled } from './ui-support'

/*
 | The choice of several options as chips (components/ui/ChoiceMultiple on the
 | UI library's Combobox with `multiple`): it reports `onAdd` / `onRemove` with
 | string values, the caller changes its value; nothing is written on mount.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
})

const tags = [
    { value: 1, label: 'Red' },
    { value: 2, label: 'Green' },
    { value: '9f3a-01', label: 'Blue' },
]

async function renderChoice(initial: unknown[], props: Record<string, unknown> = {}) {
    const log: string[] = []
    function Host() {
        const [value, setValue] = useState<unknown[]>(initial)

        return (
            <form onSubmit={(event) => event.preventDefault()}>
                <label htmlFor="tags">Tags</label>
                <ChoiceMultiple
                    id="tags"
                    options={tags}
                    value={value}
                    {...props}
                    onAdd={(entry) => {
                        log.push(`add:${entry}`)
                        setValue((current) => [...current, entry])
                    }}
                    onRemove={(entry) => {
                        log.push(`remove:${entry}`)
                        setValue((current) => current.filter((item) => String(item) !== entry))
                    }}
                />
            </form>
        )
    }
    render(<Host />, { container: document.body.appendChild(document.createElement('div')) })
    await choiceMultipleCombobox.load()
    await settled()

    return log
}

const input = (): HTMLInputElement => document.querySelector<HTMLInputElement>('[data-slot="combobox-input"]')!
const chips = (): string[] => [...document.querySelectorAll('[data-slot="combobox-chip"]')].map((chip) => chip.querySelector('span')?.textContent ?? '')

async function press(key: string): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    ;(document.activeElement ?? document.body).dispatchEvent(event)
    await settled()

    return event.defaultPrevented
}

describe('the multiple choice', () => {
    it('shows the chosen options as chips, named by the label, and writes nothing on mount', async () => {
        const log = await renderChoice([1, 'zz-unknown'])

        expect(chips()).toEqual(['Red', 'zz-unknown'])
        expect(input().labels?.[0]?.textContent).toBe('Tags')
        expect(log).toEqual([])
    })

    it('shows "No selection" without a value', async () => {
        await renderChoice([])

        expect(document.body.textContent).toContain('No selection')
    })

    it('a choice reports the string value; a second choice of a chosen option removes it', async () => {
        const log = await renderChoice([1])

        input().focus()
        fireEvent.input(input(), { target: { value: 'gre' } })
        await settled()
        expect(document.querySelector('[data-slot="combobox-content"]')!.hasAttribute(POPUP_ATTRIBUTE)).toBe(true)
        await press('Enter')

        expect(log).toEqual(['add:2'])
        expect(chips()).toEqual(['Red', 'Green'])

        fireEvent.input(input(), { target: { value: 'red' } })
        await settled()
        await press('Enter')

        expect(log).toEqual(['add:2', 'remove:1'])
        expect(chips()).toEqual(['Green'])
    })

    it('removes a chip by its button', async () => {
        const log = await renderChoice([1, 2])

        await act(async () => document.querySelector<HTMLButtonElement>('[data-slot="combobox-chip-remove"]')!.click())
        await settled()

        expect(log).toEqual(['remove:1'])
    })

    it('read-only shows the chips without remove buttons and a disabled field', async () => {
        await renderChoice([1], { disabled: true })

        expect(chips()).toEqual(['Red'])
        expect(document.querySelector('[data-slot="combobox-chip-remove"]')).toBeNull()
        expect(input().disabled).toBe(true)
    })
})
