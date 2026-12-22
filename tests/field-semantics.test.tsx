import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ComponentType } from 'react'
import { testRecordForm } from '../testing/record-form'
import { SurfaceProvider, type Surface } from '../hooks/useSurface'
import Button from '../components/ui/Button'
import type { FieldProps } from '../components/detail/types'
import DefaultCheckbox from '../fields/themes/default/checkbox'
import NumberedCheckbox from '../fields/themes/numbered/checkbox'
import { lookNames, themed } from './theme-support'

/* What ties a label, its control and the messages together, for every element and theme alike. */

const drawn = ['input', 'input-select', 'input-textarea', 'input-currency', 'picklist', 'email', 'phone', 'translatable-text'] as const
const elements: [string, ComponentType<FieldProps>][] = [
    ...lookNames.flatMap((theme) => drawn.map((name): [string, ComponentType<FieldProps>] => [`${theme}/${name}`, themed(name, theme)])),
    ['default/checkbox', DefaultCheckbox],
    ['numbered/checkbox', NumberedCheckbox],
]

const field = { name: 'zz_grade', label: 'Grade', type: 'text', required: true, options: [{ value: 'a', label: 'A' }] }

afterEach(cleanup)

describe.each(elements)('%s', (_name, Element) => {
    it('names its control by the label and describes it by the message', () => {
        const { wrapper: Form } = testRecordForm({ zz_grade: null }, { errors: { zz_grade: ['Pick a grade.'] }, language: 'en' })
        const { getByLabelText, container } = render(<Element field={field} />, { wrapper: Form })
        const control = getByLabelText(/Grade/)

        expect(control.getAttribute('aria-invalid')).toBe('true')
        expect(control.getAttribute('aria-required')).toBe('true')
        expect(container.ownerDocument.getElementById(control.getAttribute('aria-describedby')!)?.textContent).toContain('Pick a grade.')
    })

    it('has an id of its own in every form', () => {
        const [First, Second] = [testRecordForm({ zz_grade: null }).wrapper, testRecordForm({ zz_grade: null }).wrapper]
        const { container } = render(
            <>
                <First>
                    <Element field={field} />
                </First>
                <Second>
                    <Element field={field} />
                </Second>
            </>,
        )
        const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id)

        expect(new Set(ids).size).toBe(ids.length)
    })
})

describe('a relation', () => {
    it.each(lookNames)('opens its picker with Enter (%s)', (theme) => {
        const Relation = themed('relation-field', theme)
        const follow = vi.fn()
        const surface = { kind: 'page', follow } as unknown as Surface
        const { wrapper: Form } = testRecordForm({ zz_id: null })
        const { getByLabelText } = render(
            <SurfaceProvider surface={surface}>
                <Form>
                    <Relation
                        field={{ name: 'zz_id', label: 'Owner', type: 'zzRelation' }}
                        extra={{ relation: { id: null, title: '', titleField: 'name', pickerUrl: '/zz/owners?select=1', detailUrl: null, createUrl: null } }}
                    />
                </Form>
            </SurfaceProvider>,
        )

        fireEvent.keyDown(getByLabelText(/Owner/), { key: 'Enter' })

        expect(follow).toHaveBeenCalledTimes(1)
    })
})

describe('a busy button', () => {
    it('takes no press but keeps the focus', () => {
        const press = vi.fn()
        const { getByRole, rerender } = render(<Button onClick={press}>Save</Button>)
        const button = getByRole('button')
        button.focus()

        rerender(
            <Button busy onClick={press}>
                Save
            </Button>,
        )
        fireEvent.click(button)

        expect(document.activeElement).toBe(button)
        expect(button.getAttribute('aria-disabled')).toBe('true')
        expect(press).not.toHaveBeenCalled()
    })

    it('does not submit its form', () => {
        const submit = vi.fn((event) => event.preventDefault())
        const { getByRole } = render(
            <form onSubmit={submit}>
                <Button type="submit" loading>
                    Save
                </Button>
            </form>,
        )
        fireEvent.click(getByRole('button'))

        expect(submit).not.toHaveBeenCalled()
    })
})

describe('the empty row of a select', () => {
    const rows = async (field: object, value: unknown, options: object[] = [{ value: 'a', label: 'A' }]) => {
        const Select = themed('input-select')
        const { wrapper } = testRecordForm({ kind: value })
        const { container } = render(<Select field={{ name: 'kind', options, ...field } as never} />, { wrapper })

        return [...container.querySelectorAll('option')].map((option) => option.value)
    }

    it('clears an optional field and is missing on a required one that is set', async () => {
        expect(await rows({}, 'a')).toEqual(['', 'a'])
        cleanup()
        expect(await rows({ required: true }, 'a')).toEqual(['a'])
        cleanup()
        expect(await rows({ required: true }, null)).toEqual(['', 'a'])
        cleanup()
        expect(await rows({}, null, [{ value: '', label: 'None' }])).toEqual([''])
    })
})
