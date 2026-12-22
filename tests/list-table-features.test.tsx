import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ListData } from '../components/list/types'
import type { Surface } from '../hooks/useSurface'
import type { ListSlots } from '../components/list/context'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, http: { getClient: () => ({ request: vi.fn() }) }, Link: 'a' }))

const frameWrite = vi.fn(async (..._: unknown[]) => ({ ok: true, status: 200, body: {} }))

vi.mock('../runtime/frameWrite', async (original) => ({ ...(await original<object>()), frameWrite: (...args: unknown[]) => frameWrite(...args) }))

const { ListProvider, useCreateListContext } = await import('../components/list/context')
const { default: ListTable } = await import('../components/list/ListTable')

/* Groups, cells edited in place, rows moved by hand and the slots of a list. */

afterEach(() => {
    cleanup()
    frameWrite.mockClear()
})

const flush = () => act(async () => {})

function table(overrides: Partial<ListData> = {}, slots: ListSlots = {}) {
    const surface = {
        kind: 'page',
        url: '/things',
        loading: false,
        visit: vi.fn(),
        reload: vi.fn(async () => {}),
        follow: vi.fn(),
        changed: vi.fn(async () => {}),
        select: null,
        selectMany: null,
    } as unknown as Surface
    const column = (field: string, more = {}) => ({ field, label: field, type: 'text', align: 'left', widthPercent: 50, sortable: false, translatable: false, filter: null, ...more })
    const row = (id: string, position: number, name: string, group: string) => ({
        key: id,
        id,
        position,
        link: { url: `/things/${id}`, modal: true },
        values: null,
        group,
        updateUrl: `/things/${id}`,
        cells: [
            { kind: 'text', text: name, value: name },
            { kind: 'number', text: '1' },
        ],
    })
    const data = {
        listId: 'zz',
        columns: [column('name'), column('amount')],
        rows: [row('1', 0, 'One', 'a'), row('2', 1, 'Two', 'a'), row('3', 2, 'Three', 'b')],
        multiSelect: false,
        select: false,
        header: null,
        summary: null,
        ...overrides,
    } as unknown as ListData

    function Host() {
        const context = useCreateListContext(data, surface, slots)

        return (
            <ListProvider value={context}>
                <ListTable selectedRow={-1} />
            </ListProvider>
        )
    }

    return { container: render(<Host />).container, surface }
}

describe('the table of a list', () => {
    it('marks the cells of a translatable column', () => {
        const column = { label: 'Name', type: 'text', align: 'left', widthPercent: 50, sortable: false, filter: null }
        const columns = [
            { ...column, field: 'name', translatable: true },
            { ...column, field: 'amount', translatable: false },
        ]
        const { container } = table({ columns } as unknown as Partial<ListData>)

        expect(container.querySelector('tbody td.bg-sky-50 [title^="This field is translatable"]')!.textContent).toBe('One')
    })

    it('draws a colored text and a picture by the name of their color', () => {
        const cells = [
            { kind: 'coloredText', coloredText: { text: 'Ready', color: 'green', prefix: '↳', icon: 'check' } },
            { kind: 'preview', preview: { url: null, icon: 'file-text', color: 'red', label: 'pdf' } },
        ]
        const plain = [
            { kind: 'coloredText', coloredText: { text: 'Plain', color: null, prefix: '', icon: null } },
            { kind: 'preview', preview: { url: null, icon: 'file', color: 'unknown', label: '' } },
        ]
        const row = (id: string, position: number, own: object[]) => ({ key: id, id, position, link: null, values: null, cells: own })
        const { container } = table({ rows: [row('1', 0, cells), row('2', 1, plain)] } as unknown as Partial<ListData>)
        const tiles = [...container.querySelectorAll('td > div > div')].map((tile) => tile.className)

        expect(screen.getByText('Ready').className).toContain('bg-green-100 text-green-700')
        expect(screen.getByText('Plain').className).not.toContain('bg-')
        expect(tiles[0]).toContain('bg-red-50 text-red-600')
        expect(tiles[1]).toContain('bg-gray-100 text-gray-500')
    })

    it('shows the heading and the figures of a group above its first row', () => {
        const { container } = table({
            groups: [
                {
                    key: 'a',
                    label: 'Group A',
                    count: 12,
                    summary: [
                        { text: null, alignRight: false },
                        { text: '30', alignRight: true },
                    ],
                },
                { key: 'b', label: 'Group B', count: 1, summary: null },
            ],
        } as Partial<ListData>)
        const headings = Array.from(container.querySelectorAll('[data-noerd-group]'))

        expect(headings.map((heading) => heading.textContent!.replace(/\s+/g, ' '))).toEqual(['Group A (12)30', 'Group B (1)'])
        expect(container.querySelectorAll('tbody tr')[3]!.textContent).toContain('Group B')
    })

    it('saves an edited cell on its own and leaves the row closed', async () => {
        const { container, surface } = table({
            columns: [
                {
                    field: 'custom_attributes.color',
                    label: 'Color',
                    type: 'text',
                    align: 'left',
                    widthPercent: 50,
                    sortable: false,
                    translatable: false,
                    filter: null,
                    edit: { kind: 'text', options: [], required: false, step: null },
                },
                { field: 'amount', label: 'Amount', type: 'number', align: 'right', widthPercent: 50, sortable: false, translatable: false, filter: null },
            ] as ListData['columns'],
        })
        const input = container.querySelector<HTMLInputElement>('[data-noerd-cell-editor] input')!

        fireEvent.click(input)
        fireEvent.change(input, { target: { value: 'Red' } })
        fireEvent.blur(input)
        await flush()

        expect(frameWrite).toHaveBeenCalledWith('put', '/things/1', { record: { custom_attributes: { color: 'Red' } } }, 'modal')
        expect(surface.follow).not.toHaveBeenCalled()
    })

    it('moves a row with the keyboard and sends the whole order', async () => {
        const { container } = table({ reorderUrl: '/things/reorder' } as Partial<ListData>)

        fireEvent.keyDown(container.querySelectorAll('[data-noerd-move]')[0]!, { key: 'ArrowDown' })
        await flush()

        expect(frameWrite).toHaveBeenCalledWith('post', '/things/reorder', { ids: ['2', '1', '3'] }, 'modal')
    })

    it('moves a row with the entries its handle opens, never past the end', async () => {
        const { container } = table({ reorderUrl: '/things/reorder' } as Partial<ListData>)
        const handle = () => container.querySelectorAll<HTMLElement>('[data-noerd-move]')[0]!

        fireEvent.click(handle())
        await waitFor(() => expect(screen.getByText('Move down')).toBeTruthy(), { timeout: 10000 })
        expect((screen.getByText('Move up') as HTMLButtonElement).disabled).toBe(true)

        fireEvent.click(screen.getByText('Move down'))
        await flush()

        expect(frameWrite).toHaveBeenCalledWith('post', '/things/reorder', { ids: ['2', '1', '3'] }, 'modal')
    })

    it('says yes and no in words', () => {
        const cells = (truthy: boolean) => [
            { kind: 'bool', truthy, text: '' },
            { kind: 'number', text: '1' },
        ]
        const rows = [true, false].map((truthy, position) => ({ key: String(position), id: String(position), position, link: null, values: null, cells: cells(truthy) }))
        const { container } = table({ rows } as unknown as Partial<ListData>)

        expect([...container.querySelectorAll('td .sr-only')].map((text) => text.textContent)).toEqual(['Yes', 'No'])
    })

    it('lets the page draw a cell and the empty list', () => {
        const slots: ListSlots = { cells: { name: ({ cell }) => <b>{(cell.text ?? '').toUpperCase()}</b> }, empty: <i>Nothing here</i> }

        expect(table({}, slots).container.querySelector('tbody b')!.textContent).toBe('ONE')
        expect(table({ rows: [] } as Partial<ListData>, slots).container.querySelector('tbody i')!.textContent).toBe('Nothing here')
    })
})
