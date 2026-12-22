import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { StrictMode, useState, type ReactNode } from 'react'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ListData } from '../components/list/types'
import type { Surface } from '../hooks/useSurface'
import { reactivity } from '../core/reactivity'

const frameWrite = vi.fn(async (..._arguments: unknown[]) => ({ ok: true, status: 200, body: { redirect: null } }))

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: 'a',
    router: { visit: vi.fn(), on: () => () => {} },
    usePage: () => ({ props: {}, url: '/' }),
    http: { getClient: () => ({ request: vi.fn() }) },
}))
vi.mock('../runtime/frameWrite', async (importOriginal) => ({ ...(await importOriginal<typeof import('../runtime/frameWrite')>()), frameWrite }))

const { default: NoerdDetail } = await import('../components/detail/NoerdDetail')
const { default: NoerdDialog } = await import('../components/action/NoerdDialog')
const { default: NoerdList } = await import('../components/list/NoerdList')
const { look } = await import('../fields/themes/default/look')
const { default: CurrencyInput } = await import('../components/detail/fields/CurrencyInput')
const { default: InputControl } = await import('../components/ui/InputControl')
const { useHoldWhileUploading } = await import('../components/upload/useUploads')
const { default: UserPassword } = await import('../pages/noerd/setup/UserPassword')
const { SurfaceProvider } = await import('../hooks/useSurface')
const { testRecordForm } = await import('../testing/record-form')
const { useCreateRecordForm } = await import('../hooks/useDetailForm')
const { followPage, getCurrentPage, useCore } = await import('../runtime/host')
const { default: registerCore } = await import('../noerd-module')
const { noerd } = await import('../runtime/registry')

registerCore(noerd)

/* What a person enters is neither lost nor sent twice, and a list is used without a mouse. */

const fixture = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../testing/contract/noerd/SetupLanguageDetail.json'), 'utf8')).props.detail

afterEach(() => {
    cleanup()
    frameWrite.mockClear()
})

const flush = () => act(async () => {})

function fakeSurface(kind = 'modal') {
    return {
        kind,
        url: '/things',
        loading: false,
        children: new Set(),
        visit: vi.fn(async () => true),
        reload: vi.fn(async () => true),
        changed: vi.fn(async () => {}),
        follow: vi.fn(),
        close: vi.fn(),
        select: null,
        selectMany: null,
    } as unknown as Surface
}

function on(surface: Surface, children: ReactNode) {
    return <SurfaceProvider surface={surface}>{children}</SurfaceProvider>
}

function detail(save: string) {
    const copy = structuredClone(fixture)
    copy.page.id = save
    copy.urls.save = save

    return copy
}

describe('a field that cannot be read', () => {
    it('holds the save back while an amount is rejected, and frees it once it is one', () => {
        const { form, wrapper } = testRecordForm({ total: 5 })
        const hold = vi.spyOn(form, 'hold')
        const { container } = render(<CurrencyInput control={{ id: 'total', name: 'total' }} look={look.currency} />, { wrapper })
        const input = container.querySelector('input')!

        input.focus()
        fireEvent.change(input, { target: { value: 'abc' } })
        fireEvent.blur(input)

        expect(hold).toHaveBeenLastCalledWith('total', 'Please enter a valid amount.')
        expect(form.values.total).toBe(5)

        fireEvent.change(input, { target: { value: '7' } })
        fireEvent.blur(input)

        expect(hold).toHaveBeenLastCalledWith('total', null)
        expect(form.values.total).toBe(7)
    })

    it('shows an amount the server fills in while the cursor is in the field, unless the reader typed one', () => {
        const { form, wrapper } = testRecordForm({ total: 5 })
        const { container } = render(<CurrencyInput control={{ id: 'total', name: 'total' }} look={look.currency} />, { wrapper })
        const input = container.querySelector('input')!

        input.focus()
        fireEvent.focus(input)
        act(() => form.set('total', 12))
        expect(input.value).toMatch(/^12/)

        fireEvent.blur(input)
        expect(form.values.total).toBe(12)
        expect(input.value).toMatch(/^12/)

        input.focus()
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: '30' } })
        act(() => form.set('total', 40))
        expect(input.value).toBe('30')

        fireEvent.blur(input)
        expect(form.values.total).toBe(30)
    })

    it('keeps the number of a number input that holds no number', () => {
        const { form, wrapper } = testRecordForm({})
        const hold = vi.spyOn(form, 'hold')
        const changed = vi.fn()
        const { container } = render(<InputControl type="number" name="amount" value={5} onChange={changed} />, { wrapper })
        const input = container.querySelector('input')!

        Object.defineProperty(input, 'validity', { value: { badInput: true }, configurable: true })
        fireEvent.input(input, { target: { value: '' } })

        expect(changed).not.toHaveBeenCalled()
        expect(hold).toHaveBeenLastCalledWith('amount', 'Please enter a valid number.')
    })
})

describe('a file on its way', () => {
    it('holds the save back until it has arrived', () => {
        const { form, wrapper } = testRecordForm({})
        const hold = vi.spyOn(form, 'hold')
        let running: (now: boolean) => void = () => {}
        function Host() {
            running = useHoldWhileUploading('contract')

            return null
        }
        render(<Host />, { wrapper })

        running(true)
        running(false)

        expect(hold.mock.calls).toEqual([
            ['contract', 'A file is still being uploaded.'],
            ['contract', null],
        ])
    })
})

describe('a character composed of several keys', () => {
    it('stays in the field while it is composed and is written once at its end', () => {
        const writes: unknown[] = []
        function Host() {
            const [value, setValue] = useState<unknown>('caf')

            return (
                <InputControl
                    value={value}
                    onChange={(next) => {
                        writes.push(next)
                        setValue(next)
                    }}
                />
            )
        }
        const input = render(<Host />).container.querySelector('input')!

        fireEvent.compositionStart(input)
        for (const text of ['caf´', 'café']) {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
            fireEvent(input, new InputEvent('input', { bubbles: true, isComposing: true }))
            expect(input.value).toBe(text)
        }
        expect(writes).toEqual([])

        fireEvent.compositionEnd(input)

        expect(writes).toEqual(['café'])
        expect(input.value).toBe('café')
    })
})

describe('a form', () => {
    it('is not saved by the submit of a form embedded in it', async () => {
        const { container } = render(on(fakeSurface(), <NoerdDetail detail={detail('/outer')} />))
        const outer = container.querySelector('form')!
        const inner = document.createElement('form')
        outer.append(inner)

        inner.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
        await flush()
        expect(frameWrite).not.toHaveBeenCalled()

        fireEvent.submit(outer)
        await waitFor(() => expect(frameWrite).toHaveBeenCalledOnce())
    })

    it('embedded in a form is no form of its own, and its submit button saves it alone', async () => {
        const outerSubmit = vi.fn((event: Event) => event.preventDefault())
        const { container } = render(<form onSubmit={(event) => outerSubmit(event.nativeEvent)}>{on(fakeSurface('embed'), <NoerdDetail detail={detail('/inner')} />)}</form>)
        const inner = container.querySelector('[data-noerd-detail]')!
        const submit = document.createElement('button')
        submit.type = 'submit'
        const input = document.createElement('input')
        input.type = 'text'
        inner.append(submit, input)

        expect(container.querySelectorAll('form')).toHaveLength(1)
        expect(inner.tagName).toBe('DIV')
        expect(inner.getAttribute('role')).toBe('form')

        fireEvent.click(submit)
        await waitFor(() => expect(frameWrite).toHaveBeenCalledOnce())
        expect(frameWrite.mock.calls[0]![1]).toBe('/inner')
        expect(outerSubmit).not.toHaveBeenCalled()

        expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false)
    })

    it('tells its modal about unsaved input in StrictMode, and nothing once it went', () => {
        const surface = fakeSurface()
        const data = detail('/outer')
        let form: ReturnType<typeof useCreateRecordForm> | null = null
        function Form() {
            form = useCreateRecordForm(data, surface, { failed: 'Failed', unread: 'Unread' })

            return null
        }
        const view = render(
            <StrictMode>
                <Form />
            </StrictMode>,
        )

        expect(surface.unsaved?.()).toBe(false)

        act(() => form!.set('name', 'changed'))
        expect(surface.unsaved?.()).toBe(true)

        view.unmount()
        expect(surface.unsaved).toBeUndefined()
    })

    it('is saved with Enter from a one-line input, never from a text area or an embedded page', async () => {
        const { container } = render(on(fakeSurface(), <NoerdDetail detail={detail('/outer')} />))
        const form = container.querySelector('form')!
        const add = (html: string) => {
            const holder = document.createElement('div')
            holder.innerHTML = html
            form.append(holder)

            return holder.querySelector('input, textarea') as HTMLElement
        }
        const textArea = add('<textarea></textarea>')
        const embedded = add('<div data-noerd-page><input type="text"></div>')
        const checkbox = add('<input type="checkbox">')
        const input = add('<input type="text">')

        for (const element of [textArea, embedded, checkbox]) {
            fireEvent.keyDown(element, { key: 'Enter' })
        }
        fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
        await flush()
        expect(frameWrite).not.toHaveBeenCalled()

        fireEvent.keyDown(input, { key: 'Enter' })
        await waitFor(() => expect(frameWrite).toHaveBeenCalledOnce())
    })

    it('that follows another dialog settles down', async () => {
        const previous = { message: 'Created.', lines: [], data: null } as never

        expect(() => render(on(fakeSurface(), <NoerdDialog detail={detail('/next')} answer={null} previous={previous} />))).not.toThrow()
        await flush()
    })
})

describe('another record on the same page', () => {
    function record(modelId: number | null, name: string) {
        const copy = detail('/zz')
        copy.page = { ...copy.page, id: `zz-${modelId ?? 'new'}`, resource: 'zz', modelId }
        copy.record = { ...copy.record, name }

        return copy
    }

    it('gets a form of its own, while a new record keeps its form once it is saved', async () => {
        const surface = fakeSurface()
        const seen: ReturnType<typeof useCreateRecordForm>[] = []
        const page = (data: ReturnType<typeof record>) =>
            on(
                surface,
                <NoerdDetail detail={data}>
                    {({ form }) => {
                        seen.push(form)

                        return <output>{String(form.values.name)}</output>
                    }}
                </NoerdDetail>,
            )
        const view = render(page(record(null, 'New')))
        await flush()
        act(() => seen.at(-1)!.set('name', 'Typed'))

        view.rerender(page(record(7, 'New')))
        await flush()
        expect(seen.at(-1)!.values.name).toBe('Typed')

        view.rerender(page(record(8, 'Other')))
        await flush()
        expect(view.container.querySelector('output')?.textContent).toBe('Other')
        expect(surface.unsaved?.()).toBe(false)
    })
})

describe('the password of an account', () => {
    it('is saved with Enter from its inputs only', async () => {
        const { container } = render(on(fakeSurface(), <UserPassword user={{ name: 'Ada', loginName: 'ada@example.org' }} urls={{ save: '/password' }} />))

        fireEvent.keyDown(container.querySelector('section button')!, { key: 'Enter' })
        await flush()
        expect(frameWrite).not.toHaveBeenCalled()

        fireEvent.keyDown(container.querySelector('section input')!, { key: 'Enter' })
        await waitFor(() => expect(frameWrite).toHaveBeenCalledOnce())
    })
})

function listData(overrides: Partial<ListData> = {}): ListData {
    const column = (field: string, type: string, more = {}) => ({ field, label: field, type, align: 'left', widthPercent: 50, sortable: false, translatable: false, filter: null, ...more })
    const row = (position: number, name: string) => ({
        key: `${position}`,
        id: `${position}`,
        position,
        link: { url: `/things/${position}`, modal: true },
        values: null,
        group: null,
        updateUrl: `/things/${position}`,
        cells: [
            { kind: 'text', text: name, value: name },
            { kind: 'number', text: '5', value: 5 },
        ],
    })

    return {
        listId: 'zz',
        title: 'Things',
        columns: [column('name', 'text'), column('amount', 'number')],
        rows: [row(0, 'One'), row(1, 'Two')],
        multiSelect: false,
        select: false,
        header: null,
        summary: null,
        ...overrides,
    } as unknown as ListData
}

describe('a list', () => {
    it('inside a form never saves that form with its buttons', async () => {
        const submitted = vi.fn((event: Event) => event.preventDefault())
        const data = listData({
            multiSelect: true,
            bulkActions: [{ name: 'zz_book', label: 'Book', icon: null, variant: 'primary', confirm: null, url: '/zz/book', modal: false }],
            rows: [
                {
                    key: '0',
                    id: '0',
                    position: 0,
                    link: null,
                    values: null,
                    group: null,
                    cells: [
                        { kind: 'relationLink', text: 'Ada', link: { url: '/parties/1', modal: true } },
                        { kind: 'number', text: '5', value: 5 },
                    ],
                },
            ],
        } as unknown as Partial<ListData>)
        const { container } = render(<form onSubmit={(event) => submitted(event.nativeEvent)}>{on(fakeSurface(), <NoerdList list={data} />)}</form>)

        fireEvent.click(container.querySelector('tbody input[type="checkbox"]')!)
        await flush()

        const buttons = [...container.querySelectorAll('button')]
        expect(buttons.length).toBeGreaterThan(2)
        expect(buttons.filter((button) => button.type === 'submit').map((button) => button.textContent)).toEqual([])
    })

    it('shows its cells as text', () => {
        const { container } = render(on(fakeSurface('page'), <NoerdList list={listData()} />))

        expect(container.querySelectorAll('tbody input')).toHaveLength(0)
        expect(container.querySelector('#cell-zz-0-1')!.textContent).toBe('Two')
    })

    it('opens the row the person tabbed to, and the focus follows the arrow keys', () => {
        const surface = fakeSurface('page')
        const { container } = render(on(surface, <NoerdList list={listData()} />))
        const rows = container.querySelectorAll<HTMLElement>('tbody tr')

        expect([...rows].map((row) => row.tabIndex)).toEqual([0, 0])

        act(() => rows[1]!.focus())
        fireEvent.keyDown(rows[1]!, { key: 'Enter' })
        expect(surface.follow).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/things/1' }))

        fireEvent.keyDown(rows[1]!, { key: 'ArrowUp' })
        expect(document.activeElement).toBe(rows[0])
    })

    it('never stores an unreadable number as empty', async () => {
        const data = listData()
        data.columns![1]!.edit = { kind: 'number', options: [], required: false, step: null } as never
        const { container } = render(on(fakeSurface('page'), <NoerdList list={data} />))
        const input = container.querySelector<HTMLInputElement>('[data-noerd-cell-editor] input')!

        Object.defineProperty(input, 'validity', { value: { badInput: true }, configurable: true })
        fireEvent.change(input, { target: { value: '' } })
        fireEvent.blur(input)
        await flush()

        expect(frameWrite).not.toHaveBeenCalled()
        expect(input.value).toBe('5')
    })
})

describe('the app', () => {
    it('knows the page Inertia shows, also after a visit that replaced the address', () => {
        const listeners = new Map<string, (event: unknown) => void>()
        followPage({ on: (name: string, listener: (event: unknown) => void) => void listeners.set(name, listener) } as never, { props: {}, url: '/things' } as never)
        expect(getCurrentPage()?.url).toBe('/things')

        listeners.get('success')!({ detail: { page: { props: {}, url: '/things?sort=name' } } })

        expect(getCurrentPage()?.url).toBe('/things?sort=name')
    })

    it('keeps watching in StrictMode, and stops when the component goes', () => {
        const source = reactivity.cell(1)
        const seen = vi.fn()
        function Host() {
            useCore(() => reactivity.watch(() => source.value, seen))

            return null
        }
        const view = render(
            <StrictMode>
                <Host />
            </StrictMode>,
        )

        act(() => void (source.value = 2))
        expect(seen).toHaveBeenCalledOnce()

        view.unmount()
        source.value = 3
        expect(seen).toHaveBeenCalledOnce()
    })
})
