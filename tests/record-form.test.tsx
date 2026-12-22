import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'
import { themed } from './theme-support'

const Input = themed('input')

/*
 | The test record form (testing/record-form.tsx): a field element rendered on
 | its own binds to it exactly as it binds to the form of a detail page —
 | typing writes the form value, a changed value shows in the field, and the
 | validation messages of its name are rendered.
 */

afterEach(() => cleanup())

describe('testRecordForm', () => {
    it('binds a rendered field element to the form values', () => {
        const { form, wrapper } = testRecordForm({ name: 'Ada' })
        const view = render(<Input field={{ name: 'name', label: 'Name' } as any} />, { wrapper })
        const input = view.container.querySelector('input')!

        expect(input.value).toBe('Ada')

        fireEvent.input(input, { target: { value: 'Grace' } })
        expect(form.values.name).toBe('Grace')
        expect(form.get('name')).toBe('Grace')

        act(() => form.set('name', 'Hedy'))
        expect(input.value).toBe('Hedy')
    })

    it('writes nested field names into nested values', () => {
        const { form, wrapper } = testRecordForm()
        const view = render(<Input field={{ name: 'defaultInvoiceAddress.locality' } as any} />, { wrapper })

        fireEvent.input(view.container.querySelector('input')!, { target: { value: 'Berlin' } })

        expect({ ...form.values }).toEqual({ defaultInvoiceAddress: { locality: 'Berlin' } })
    })

    it('shows the validation messages of the field', () => {
        const { wrapper } = testRecordForm({ email: '' }, { errors: { email: ['The email field is required.'] } })
        const view = render(<Input field={{ name: 'email' } as any} />, { wrapper })

        expect(view.container.textContent).toContain('The email field is required.')
    })
})
