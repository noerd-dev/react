import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import type { ComponentType, ReactNode } from 'react'
import { testRecordForm } from '../testing/record-form'
import { SurfaceProvider, type Surface } from '../hooks/useSurface'
import MediaFile from '../fields/themes/default/media-file'
import PickMany from '../fields/themes/default/pick-many'

/*
 | The two picker fields of the core: `mediaFile` takes the file the library
 | answers as its id, `pickMany` adds the rows ticked in a list to its ids and
 | names them by the title field. Read-only, neither offers a picker.
 */

afterEach(cleanup)

function mount(Element: ComponentType<any>, values: Record<string, unknown>, field: Record<string, unknown>, extra: Record<string, unknown>) {
    const follow = vi.fn()
    const { form, wrapper: Form } = testRecordForm(values)
    const wrapper = ({ children }: { children?: ReactNode }) => (
        <SurfaceProvider surface={{ kind: 'page', follow } as unknown as Surface}>
            <Form>{children}</Form>
        </SurfaceProvider>
    )
    const view = render(<Element field={{ label: 'Field', ...field }} extra={extra} />, { wrapper })

    return { form, view, follow }
}

describe('mediaFile', () => {
    const stored = { id: 8, name: 'letter.pdf', url: '/storage/1/letter.pdf', preview: null }

    it('shows the stored file and takes the chosen one as its id', async () => {
        const { form, view, follow } = mount(MediaFile, { media_id: 8 }, { name: 'media_id' }, { available: true, pickerUrl: '/media/picker?kind=pdf', file: stored })

        expect(view.container.querySelector('a')!.textContent).toBe('letter.pdf')

        fireEvent.click(view.getByText('Choose file'))
        expect(follow.mock.calls[0][0]).toEqual({ url: '/media/picker?kind=pdf', modal: true })

        await act(async () => follow.mock.calls[0][1].onSelect({ id: '9', values: { name: 'other.pdf', url: '/storage/1/other.pdf', preview: null } }))

        expect(form.values.media_id).toBe(9)
        expect(view.container.querySelector('a')!.textContent).toBe('other.pdf')

        await act(async () => fireEvent.click(view.container.querySelector('button[aria-label="Remove"]')!))

        expect(form.values.media_id).toBeNull()
    })

    it('keeps an id that is no number as it is', async () => {
        const { form, view, follow } = mount(MediaFile, { media_id: null }, { name: 'media_id' }, { available: true, pickerUrl: '/media/picker', file: null })

        fireEvent.click(view.getByText('Choose file'))
        await act(async () => follow.mock.calls[0][1].onSelect({ id: '0f8c2a6e-3b1d-4c55-9a0e-2f4b1c7d8e90', values: { name: 'scan.pdf', url: '/storage/scan.pdf', preview: null } }))

        expect(form.values.media_id).toBe('0f8c2a6e-3b1d-4c55-9a0e-2f4b1c7d8e90')
    })

    it('says that no library is installed and offers nothing while read-only', () => {
        expect(mount(MediaFile, { media_id: null }, { name: 'media_id' }, { available: false, pickerUrl: null, file: null }).view.container.textContent).toContain('No media library is installed.')
        cleanup()
        expect(
            mount(MediaFile, { media_id: 8 }, { name: 'media_id', readOnly: true }, { available: true, pickerUrl: '/media/picker', file: stored }).view.container.querySelectorAll('button'),
        ).toHaveLength(0)
    })
})

describe('pickMany', () => {
    const extra = { rows: [{ id: 1, title: 'Ada' }], pickerUrl: '/contacts?select=many', titleField: 'name' }

    it('adds the ticked rows by their title and removes a chip', async () => {
        const { form, view, follow } = mount(PickMany, { member_ids: [1] }, { name: 'member_ids' }, extra)

        fireEvent.click(view.getByText('Select'))
        expect(follow.mock.calls[0][0]).toEqual({ url: '/contacts?select=many', modal: true })

        await act(async () => follow.mock.calls[0][1].onSelectMany(['1', '2'], [{ id: '2', values: { name: 'Grace' } }]))

        expect(form.values.member_ids).toEqual([1, 2])
        expect(view.container.textContent).toContain('Ada')
        expect(view.container.textContent).toContain('Grace')

        await act(async () => fireEvent.click(view.container.querySelector('button[aria-label="Remove"]')!))

        expect(form.values.member_ids).toEqual([2])
    })

    it('leaves out a row unticked in the picker', async () => {
        const { form, view, follow } = mount(PickMany, { member_ids: [1, 2] }, { name: 'member_ids' }, extra)

        fireEvent.click(view.getByText('Select'))
        expect(follow.mock.calls[0][1].selected).toEqual([1, 2])

        await act(async () => follow.mock.calls[0][1].onSelectMany(['2'], []))

        expect(form.values.member_ids).toEqual([2])
    })

    it('offers no picker while read-only', () => {
        const { view } = mount(PickMany, { member_ids: [1] }, { name: 'member_ids', readOnly: true }, extra)

        expect(view.container.querySelectorAll('button')).toHaveLength(0)
        expect(view.container.textContent).toContain('Ada')
    })
})
