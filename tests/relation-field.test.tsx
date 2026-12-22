import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render as renderElement } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'
import { SurfaceProvider, type Surface } from '../hooks/useSurface'
import { lookNames, themed, type LookName } from './theme-support'

/*
 | The relation field of every theme: the two buttons beside the title (clear
 | the selection, open the picker) are the UI library's Button, named by
 | their aria-label. Clearing
 | empties the form value; a read-only field offers neither.
 */

const ParentField = themed('relation-field')
const relation = { id: 7, title: 'Ada Lovelace', titleField: 'name', pickerUrl: '/customers?select=1', detailUrl: '/customers/:id/edit', createUrl: null }

afterEach(() => cleanup())

function render(theme: LookName, field: Record<string, unknown> = {}) {
    const { form, wrapper } = testRecordForm({ customer_id: 7 })
    const Element = themed('relation-field', theme)
    const view = renderElement(<Element field={{ name: 'customer_id', label: 'Customer', type: 'customerRelation', ...field }} extra={{ relation }} />, { wrapper })

    return { form, view }
}

describe.each(lookNames)('the relation field of the %s theme', (theme) => {
    it("draws its buttons with the library's button", () => {
        const { view } = render(theme)
        const buttons = Array.from(view.container.querySelectorAll('button'))

        expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Clear selection', 'Search'])
        buttons.forEach((button) => {
            expect(button.getAttribute('data-slot')).toBe('button')
            expect(button.getAttribute('type')).toBe('button')
        })
    })

    it('empties the value on "Clear selection"', async () => {
        const { form, view } = render(theme)

        expect(view.container.querySelector('input')!.value).toBe('Ada Lovelace')

        await act(async () => {
            fireEvent.click(view.container.querySelector('button[aria-label="Clear selection"]')!)
        })

        expect(form.values.customer_id).toBeNull()
        expect(view.container.querySelector('button[aria-label="Clear selection"]')).toBeNull()
    })

    it.each(['Backspace', 'Delete'])('empties the value on %s, which needs no button', async (key) => {
        const { form, view } = render(theme)

        await act(async () => {
            fireEvent.keyDown(view.container.querySelector('input')!, { key })
        })

        expect(form.values.customer_id).toBeNull()
    })

    it('keeps the value on Backspace while read-only and with a modifier', async () => {
        const readOnly = render(theme, { readOnly: true })
        await act(async () => void fireEvent.keyDown(readOnly.view.container.querySelector('input')!, { key: 'Backspace' }))
        expect(readOnly.form.values.customer_id).toBe(7)
        cleanup()

        const { form, view } = render(theme)
        await act(async () => void fireEvent.keyDown(view.container.querySelector('input')!, { key: 'Backspace', ctrlKey: true }))
        expect(form.values.customer_id).toBe(7)
    })

    it.each(['ctrlKey', 'metaKey'])('leaves Enter with %s to the form, which saves with it', (modifier) => {
        const follow = vi.fn()
        const { wrapper: Form } = testRecordForm({ customer_id: 7 })
        const Element = themed('relation-field', theme)
        const { container } = renderElement(
            <SurfaceProvider surface={{ kind: 'page', follow } as unknown as Surface}>
                <Form>
                    <Element field={{ name: 'customer_id', label: 'Customer', type: 'customerRelation' }} extra={{ relation }} />
                </Form>
            </SurfaceProvider>,
        )
        const input = container.querySelector('input')!

        expect(fireEvent.keyDown(input, { key: 'Enter', [modifier]: true })).toBe(true)
        expect(follow).not.toHaveBeenCalled()

        fireEvent.keyDown(input, { key: 'Enter' })
        expect(follow).toHaveBeenCalledTimes(1)
    })

    it('offers no button while read-only', () => {
        const { view } = render(theme, { readOnly: true })

        expect(view.container.querySelectorAll('button')).toHaveLength(0)
    })
})

describe('a value the server filled in', () => {
    it('never shows the title of the stored record, only the one of its own id', async () => {
        const { form, view } = render('default')

        await act(async () => form.set('customer_id', 9))
        expect(view.container.querySelector('input')!.value).toBe('#9')

        await act(async () => form.nameRelations({ customer_id: { id: 9, title: 'Grace Hopper' } }))
        expect(view.container.querySelector('input')!.value).toBe('Grace Hopper')

        await act(async () => form.set('customer_id', 7))
        expect(view.container.querySelector('input')!.value).toBe('Ada Lovelace')
    })
})

describe('a record picked in the relation field', () => {
    it('shows the title the list showed when its title field holds a language map', async () => {
        const follow = vi.fn()
        const { wrapper: Form } = testRecordForm({ parent_id: null })
        const view = renderElement(
            <SurfaceProvider surface={{ kind: 'page', follow } as unknown as Surface}>
                <Form>
                    <ParentField field={{ name: 'parent_id', label: 'Parent page', type: 'pageRelation' }} extra={{ relation: { ...relation, id: null, title: '' } }} />
                </Form>
            </SurfaceProvider>,
        )

        fireEvent.click(view.container.querySelector('button[aria-label="Search"]')!)
        await act(async () => follow.mock.calls[0][1].onSelect({ id: '4', values: { name: { de: 'Willkommen', en: 'Welcome' } }, title: 'Willkommen' }))

        expect(view.container.querySelector('input')!.value).toBe('Willkommen')
    })
})
