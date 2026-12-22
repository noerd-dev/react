import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn(), on: () => () => {} }, usePage: () => ({ props: {}, url: '/' }), http: { getClient: () => ({ request: vi.fn() }) } }))

const { default: DetailField } = await import('../components/detail/DetailField')
const { default: InputControl } = await import('../components/ui/InputControl')
const { fields } = await import('../runtime/registry')

beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'reportError').mockImplementation(() => {})
})
afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

const entry = (element: string) =>
    ({ name: element, element, module: 'zz', theme: 'default', type: element, span: 12, field: { name: element, label: element, type: element }, extra: {}, context: null }) as never

describe('a part that fails', () => {
    it('leaves the other fields of the form usable', async () => {
        fields.registerMany({ 'zz::fine': () => <p>fine</p> })
        fields.registerGlob({ '/zz/fields/gone.tsx': () => Promise.reject(new Error('old chunk')) }, { prefix: 'zz' })
        const { wrapper: Form } = testRecordForm({})
        const view = render(
            <Form>
                <DetailField entry={entry('gone')} />
                <DetailField entry={entry('fine')} />
            </Form>,
        )

        await waitFor(() => expect(view.container.querySelector('[data-noerd-field-failed]')).not.toBeNull())
        expect(view.container.textContent).toContain('fine')
    })
})

describe('onCommit of an input', () => {
    it('tells the latest handler the text once it is committed', () => {
        const before = vi.fn()
        const after = vi.fn()
        const view = render(<InputControl value="a" onCommit={before} />)
        view.rerender(<InputControl value="ab" onCommit={after} />)
        const input = view.container.querySelector('input')!

        input.dispatchEvent(new Event('change', { bubbles: true }))

        expect(before).not.toHaveBeenCalled()
        expect(after).toHaveBeenCalledWith('ab')
    })
})
