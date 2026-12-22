import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: 'a',
    router: { visit: vi.fn(), on: () => () => {} },
    usePage: () => ({ props: {}, url: '/' }),
    http: { getClient: () => ({ request: vi.fn() }) },
}))
const { useCreateRecordForm, RecordFormProvider } = await import('../hooks/useDetailForm')
const { SurfaceProvider, useSurface } = await import('../hooks/useSurface')
const { default: RichTextEditor } = await import('../components/detail/RichTextEditor')
afterEach(cleanup)

async function open(body: unknown, readonly = false) {
    const detail = { page: { modelId: 7 }, record: { name: 'A', body }, version: 'v1', form: { fields: ['name', 'body'], panels: [], tabs: [], watch: [] }, urls: { save: '/x/7' } } as any
    const surface = { kind: 'modal', url: '/x', loading: false, children: new Set() } as any
    let form: any
    function Page() {
        form = (useCreateRecordForm as any)(detail, useSurface(), { failed: 'f' })
        return (
            <RecordFormProvider form={form}>
                <RichTextEditor field="body" readonly={readonly} />
            </RecordFormProvider>
        )
    }
    render(
        <SurfaceProvider surface={surface}>
            <Page />
        </SurfaceProvider>,
    )
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))))
    return form
}

describe('opening a record with rich text', () => {
    it.each([
        ['a table', '<table><tr><td>A</td><td>B</td></tr></table>'],
        ['an h4', '<h4>Title</h4>'],
        ['an image', '<p>Logo <img src="/x.png"></p>'],
        ['plain text', 'Hello'],
        ['a line between blocks', '<p>a</p>\n<p>b</p>'],
        ['what the editor writes', '<p>a</p>'],
        ['null', null],
    ])('changes nothing: %s', async (_name, body) => {
        const form = await open(body)
        expect(form.dirty()).toBe(false)
    })

    it.each([
        ['<table><tr><td>A</td></tr></table>', false, true],
        ['<p>H<sub>2</sub>O</p>', false, true],
        ['<p>a</p><h4>b</h4>', false, false],
        ['<p><img src="/x.png"></p>', true, false],
    ])('tells what typing would drop: %s', async (body, readonly, told) => {
        await open(body, readonly)
        expect(document.querySelector('[data-noerd-rich-text-loses]') !== null).toBe(told)
    })
})
