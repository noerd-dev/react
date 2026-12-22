import { memo } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { DetailData, FieldConfig } from '../core/types/detail'
import type { Surface } from '../core/surface'

/*
 | What the hooks of a form hand out are plain values: `form.errors.name`,
 | `form.processing`, `form.data.name`. Every change reaches the component, and
 | a memoised one below it, which sees another value only by another identity.
 */

const frameWrite = vi.hoisted(() => vi.fn())
vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn(), on: () => () => {} }, http: { getClient: () => ({ request: vi.fn() }) } }))
vi.mock('../runtime/frameWrite', async (importOriginal) => ({ ...(await importOriginal<typeof import('../runtime/frameWrite')>()), frameWrite }))

const { useField, useSetupForm } = await import('../hooks')
const { RecordFormProvider, useCreateRecordForm } = await import('../hooks/useDetailForm')

const surface = { kind: 'modal', children: new Set(), changed: async () => {}, reload: async () => true, close: () => {} } as unknown as Surface

/** Answers the write once `answer` is called. */
let answer: (body: { ok: boolean; status: number; body: object }) => void

beforeEach(() => {
    frameWrite.mockImplementation(() => new Promise((resolve) => (answer = resolve)))
})
afterEach(cleanup)

const text = (id: string): string | null => screen.getByTestId(id).textContent
const Json = memo(function Json({ id, value }: { id: string; value: unknown }) {
    return <output data-testid={id}>{JSON.stringify(value)}</output>
})

function SetupForm() {
    const form = useSetupForm({ name: '', rows: [{ label: 'a' }] }, surface)

    return (
        <>
            <input aria-label="Name" value={form.data.name} onChange={(event) => form.set('name', event.target.value)} />
            <button onClick={() => form.set('rows', [...form.data.rows, { label: 'b' }])}>add</button>
            <button onClick={() => void form.send('post', '/things')}>send</button>
            <button onClick={() => form.reset()}>reset</button>
            <output data-testid="name">{form.errors.name?.[0]}</output>
            <output data-testid="processing">{String(form.processing)}</output>
            <output data-testid="refusal">{form.refusal}</output>
            <Json id="data" value={form.data} />
            <Json id="rows" value={form.data.rows} />
            <Json id="errors" value={form.errors} />
        </>
    )
}

it('re-renders a setup page for typed values, the sending, its messages and a refusal', async () => {
    render(<SetupForm />)

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } })
    fireEvent.click(screen.getByText('add'))
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Ada')
    expect(text('data')).toBe('{"name":"Ada","rows":[{"label":"a"},{"label":"b"}]}')
    expect(text('rows')).toBe('[{"label":"a"},{"label":"b"}]')

    fireEvent.click(screen.getByText('send'))
    expect(text('processing')).toBe('true')
    expect(frameWrite).toHaveBeenCalledWith('post', '/things', { name: 'Ada', rows: [{ label: 'a' }, { label: 'b' }] }, 'modal')

    await act(async () => answer({ ok: false, status: 422, body: { errors: { name: ['Taken.'] } } }))
    expect(text('processing')).toBe('false')
    expect(text('name')).toBe('Taken.')
    expect(text('errors')).toBe('{"name":["Taken."]}')

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Grace' } })
    expect(text('name')).toBe('')
    expect(text('errors')).toBe('{}')

    fireEvent.click(screen.getByText('send'))
    await act(async () => answer({ ok: false, status: 409, body: { message: 'Others depend on it.' } }))
    expect(text('refusal')).toBe('Others depend on it.')

    fireEvent.click(screen.getByText('reset'))
    expect(text('data')).toBe('{"name":"","rows":[{"label":"a"}]}')
})

const detail = {
    record: { name: 'Ada', address: { city: 'Berlin', zip: '1' } },
    version: null,
    form: { fields: ['name', 'address.city', 'address.zip'], panels: [] },
    page: { modelId: 1 },
    urls: { save: '/things/1' },
} as unknown as DetailData

function CityField() {
    const { model, setModel, errors, form } = useField({ field: { name: 'address.city', label: 'City' } as FieldConfig })

    return (
        <>
            <input aria-label="City" value={String(model)} onChange={(event) => setModel(event.target.value)} />
            <output data-testid="city">{errors[0]}</output>
            <Json id="address" value={form.get('address')} />
            <Json id="values" value={form.values} />
        </>
    )
}

function RecordPage() {
    const form = useCreateRecordForm(detail, surface, { failed: 'Failed' })

    return (
        <RecordFormProvider form={form}>
            <CityField />
            <button onClick={() => void form.save()}>save</button>
            <output data-testid="processing">{String(form.processing)}</output>
            <output data-testid="failed">{String(form.failed)}</output>
            <output data-testid="refusal">{form.refusal}</output>
            <Json id="errors" value={form.errors} />
        </RecordFormProvider>
    )
}

it('re-renders a record form for typed values, the sending, its messages and a refusal', async () => {
    render(<RecordPage />)

    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Bonn' } })
    expect(screen.getByLabelText<HTMLInputElement>('City').value).toBe('Bonn')
    expect(text('address')).toBe('{"city":"Bonn","zip":"1"}')
    expect(text('values')).toBe('{"name":"Ada","address":{"city":"Bonn","zip":"1"}}')

    await act(async () => fireEvent.click(screen.getByText('save')))
    expect(text('processing')).toBe('true')

    await act(async () => answer({ ok: false, status: 422, body: { errors: { 'address.city': ['Unknown.'] } } }))
    expect(text('processing')).toBe('false')
    expect(text('failed')).toBe('true')
    expect(text('city')).toBe('Unknown.')
    expect(text('errors')).toBe('{"address.city":["Unknown."]}')

    await act(async () => fireEvent.click(screen.getByText('save')))
    await act(async () => answer({ ok: false, status: 409, body: { message: 'Changed meanwhile.' } }))
    expect(text('refusal')).toBe('Changed meanwhile.')
    expect(text('errors')).toBe('{}')
})
