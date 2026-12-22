import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import InputControl from '../components/ui/InputControl'
import TextInput from '../components/ui/TextInput'
import TextArea from '../components/ui/TextArea'
import SelectInput from '../components/ui/SelectInput'
import { looseToNumber, shownText } from '../components/ui/text-model'
import { lookNames, themed } from './theme-support'

/*
 | The text fields on the UI library's Input and Textarea: they write what a
 | native input bound with v-model writes — nothing on mount, a number for a
 | number input — and TextInput writes the text as it is.
 */

afterEach(() => cleanup())

describe('the text model', () => {
    it('reads the number a text starts with and keeps the typed text while it stands for the value', () => {
        expect(looseToNumber('12.5abc')).toBe(12.5)
        expect(looseToNumber('abc')).toBe('abc')
        expect(shownText(null, null, false)).toBe('')
        expect(shownText(1.5, '1.50', true)).toBe('1.50')
        expect(shownText(2, '1.50', true)).toBe('2')
    })
})

describe('InputControl', () => {
    it('shows null as empty text and writes nothing on mount, then each change', () => {
        const onChange = vi.fn()
        const view = render(<InputControl id="zz-name" value={null} onChange={onChange} />)
        const input = view.container.querySelector<HTMLInputElement>('#zz-name')!

        expect(input.value).toBe('')
        expect(onChange).not.toHaveBeenCalled()

        fireEvent.input(input, { target: { value: 'Ada' } })

        expect(onChange).toHaveBeenCalledWith('Ada')
    })

    it('writes a number for a number input, like a native v-model', () => {
        const onChange = vi.fn()
        function Host() {
            const [value, setValue] = useState<unknown>(1)

            return (
                <InputControl
                    id="zz-number"
                    type="number"
                    value={value}
                    onChange={(next) => {
                        onChange(next)
                        setValue(next)
                    }}
                />
            )
        }
        const view = render(<Host />)
        const input = view.container.querySelector<HTMLInputElement>('#zz-number')!

        fireEvent.input(input, { target: { value: '12.5' } })

        expect(onChange).toHaveBeenCalledWith(12.5)
        expect(input.value).toBe('12.5')
    })
})

describe('TextInput, TextArea and SelectInput', () => {
    it('TextInput writes the text as it is and merges className', () => {
        const onChange = vi.fn()
        const view = render(<TextInput id="zz-text" type="number" value={3} onChange={onChange} className="zz-own" />)
        const input = view.container.querySelector<HTMLInputElement>('#zz-text')!

        expect(input.value).toBe('3')
        expect(input.className).toContain('zz-own')

        fireEvent.input(input, { target: { value: '4' } })

        expect(onChange).toHaveBeenCalledWith('4')
    })

    it('TextArea writes its text', () => {
        const onChange = vi.fn()
        const view = render(<TextArea id="zz-area" value="a" onChange={onChange} />)

        fireEvent.input(view.container.querySelector('#zz-area')!, { target: { value: 'ab' } })

        expect(onChange).toHaveBeenCalledWith('ab')
    })

    it('SelectInput keeps the type of an option value', () => {
        const onChange = vi.fn()
        const view = render(
            <SelectInput value={1} onChange={onChange}>
                <option value={1}>One</option>
                <option value="two">Two</option>
            </SelectInput>,
        )
        const select = view.container.querySelector('select')!

        expect(select.value).toBe('1')

        fireEvent.change(select, { target: { value: '1' } })
        fireEvent.change(select, { target: { value: 'two' } })

        expect(onChange.mock.calls).toEqual([[1], ['two']])
    })
})

describe('the date field of every theme', () => {
    it('takes a four-digit year only, so a typed date does not run on into the year', async () => {
        const { testRecordForm } = await import('../testing/record-form')

        for (const theme of lookNames) {
            const Input = themed('input', theme)
            const { wrapper } = testRecordForm({ leaving_date: '2026-03-18', starts_at: null })
            const view = render(
                <>
                    <Input field={{ name: 'leaving_date', label: 'Leaving date', type: 'date' }} />
                    <Input field={{ name: 'starts_at', label: 'Starts at', type: 'datetime' }} />
                </>,
                { wrapper },
            )
            const [date, dateTime] = Array.from(view.container.querySelectorAll('input'))

            expect([date.type, date.max, date.min]).toEqual(['date', '9999-12-31', '1000-01-01'])
            expect([dateTime.type, dateTime.max]).toEqual(['datetime-local', '9999-12-31T23:59'])
            cleanup()
        }
    })

    it('shows a value read again after a save, not only the value of the first load', async () => {
        const { testRecordForm } = await import('../testing/record-form')

        for (const theme of lookNames) {
            const Input = themed('input', theme)
            const { form, wrapper } = testRecordForm({ published_at: '2027-01-15T10:00:00+01:00' })
            const view = render(<Input field={{ name: 'published_at', label: 'Published at', type: 'datetime' }} />, { wrapper })
            const input = view.container.querySelector('input')!

            expect(input.value).toBe('2027-01-15T10:00')

            // The form of the stored record is read again: the server's value replaces the shown one.
            await act(async () => form.set('published_at', '2027-02-01T08:30:00+01:00'))

            expect(form.get('published_at')).toBe('2027-02-01T08:30')
            expect(input.value).toBe('2027-02-01T08:30')
            cleanup()
        }
    })
})
