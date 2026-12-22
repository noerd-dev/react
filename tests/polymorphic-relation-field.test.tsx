import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render as renderElement } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'
import PolymorphicRelationField from '../fields/themes/default/polymorphic-relation-field'

/*
 | A relation whose record may be of several types: the type is chosen in a
 | select and written to the type field; the relation of the chosen type is
 | shown, and changing the type clears the id.
 */

const quote = { id: 5, title: 'AN-2026-01', titleField: 'number', pickerUrl: '/quotes?select=1', detailUrl: '/quotes/:id/edit', createUrl: null, value: 'App\\Models\\Quote', label: 'Quote' }
const order = { id: null, title: '', titleField: 'number', pickerUrl: '/orders?select=1', detailUrl: '/orders/:id/edit', createUrl: null, value: 'App\\Models\\Order', label: 'Order' }

afterEach(() => cleanup())

function render(field: Record<string, unknown> = {}) {
    const { form, wrapper } = testRecordForm({ model_id: 5, model_type: 'App\\Models\\Quote' })
    const view = renderElement(
        <PolymorphicRelationField
            field={{ name: 'model_id', label: 'Source', type: 'invoiceSourceRelation', ...field }}
            extra={{ typeField: 'model_type', selected: 'quoteRelation', types: { quoteRelation: quote, orderRelation: order } }}
        />,
        { wrapper },
    )

    return { form, view }
}

describe('the polymorphic relation field', () => {
    it('shows the stored type and the title of its record', () => {
        const { view } = render()

        expect(view.container.querySelector<HTMLSelectElement>('[data-polymorphic-type]')!.value).toBe('quoteRelation')
        expect(view.container.querySelector('input')!.value).toBe('AN-2026-01')
    })

    it('writes the stored value of a newly chosen type and clears the id', async () => {
        const { form, view } = render()

        await act(async () => {
            fireEvent.change(view.container.querySelector('[data-polymorphic-type]')!, { target: { value: 'orderRelation' } })
        })

        expect(form.get('model_type')).toBe('App\\Models\\Order')
        expect(form.get('model_id')).toBeNull()
    })

    it('keeps no type on "Please select", so no record stands without its type', async () => {
        const { form, view } = render()

        await act(async () => {
            fireEvent.change(view.container.querySelector('[data-polymorphic-type]')!, { target: { value: '' } })
        })

        expect(view.container.querySelector<HTMLSelectElement>('[data-polymorphic-type]')!.value).toBe('')
        expect(form.get('model_type')).toBeNull()
        expect(form.get('model_id')).toBeNull()
    })

    it('offers no type choice on a read-only field and names the type beside the title', () => {
        const { view } = render({ readOnly: true })

        expect(view.container.querySelector('[data-polymorphic-type]')).toBeNull()
        expect(view.container.querySelector('input')!.value).toBe('Quote: AN-2026-01')
    })
})
