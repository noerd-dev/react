import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render as mount } from '@testing-library/react'
import type { ListData } from '../components/list/types'
import type { Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, http: { getClient: () => ({ request: vi.fn() }) } }))

const { ListProvider, useCreateListContext } = await import('../components/list/context')
const { default: ListGrid } = await import('../components/list/ListGrid')

/*
 | A list with `displayMode: grid` (components/list/ListGrid.tsx): one card per
 | row — the preview on top, the first value as title, the others as lines —
 | and a sort dropdown that changes field and direction in the URL.
 */

afterEach(cleanup)

function fakeSurface(): Surface & { visit: ReturnType<typeof vi.fn> } {
    return {
        kind: 'page',
        url: '/receipts?view=tiles',
        asked: () => '/receipts?view=tiles',
        loading: false,
        parent: null,
        visit: vi.fn(async () => {}),
        reload: vi.fn(async () => {}),
        follow: vi.fn(),
        close: vi.fn(),
        changed: vi.fn(async () => {}),
        select: null,
        selectMany: null,
        children: new Set(),
    } as unknown as Surface & { visit: ReturnType<typeof vi.fn> }
}

const data = {
    listId: 'receipts',
    displayMode: 'grid',
    gridColumns: 5,
    sortField: 'created_at',
    sortAsc: false,
    columns: [
        { field: 'preview', label: 'Preview', sortable: false },
        { field: 'name', label: 'File', sortable: true },
        { field: 'vendor', label: 'Vendor', sortable: false },
        { field: 'created_at', label: 'Received', sortable: true },
    ],
    rows: [
        {
            key: '7',
            position: 0,
            id: '7',
            link: { url: '/receipts/7/edit', modal: true },
            values: null,
            cells: [
                { kind: 'preview', preview: { url: null, icon: 'file-text', color: 'red', label: 'pdf' } },
                { kind: 'text', text: 'beleg.pdf' },
                { kind: 'text', text: '' },
                { kind: 'date', text: '01.12.2026' },
                { kind: 'badge', text: 'On leave', color: 'yellow' },
                { kind: 'badge', text: 'Open', color: null },
            ],
        },
    ],
    multiSelect: false,
    header: null,
} as unknown as ListData

function Host({ surface, list = data }: { surface: Surface; list?: ListData }) {
    const context = useCreateListContext(list, surface)

    return (
        <ListProvider value={context}>
            <ListGrid selectedRow={-1} />
        </ListProvider>
    )
}

function render(surface: Surface): HTMLElement {
    return mount(<Host surface={surface} />).container
}

describe('a grid list', () => {
    it('colors a badge by the color name of its option', () => {
        const badges = Array.from(render(fakeSurface()).querySelectorAll('span.rounded-full'))

        expect(badges.map((badge) => badge.textContent)).toEqual(['On leave', 'Open'])
        expect(badges[0]?.classList).toContain('bg-yellow-100')
        expect(badges[1]?.classList).toContain('bg-gray-100')
    })

    it('draws a card per row: the preview on top, the first value as title, the others as lines', () => {
        const container = render(fakeSurface())
        const card = container.querySelector('[data-grid-card]')!

        expect(container.querySelectorAll('[data-grid-card]')).toHaveLength(1)
        expect(card.textContent).toContain('pdf')
        expect(card.querySelector('p.font-semibold')!.textContent).toBe('beleg.pdf')
        expect(card.textContent).toContain('01.12.2026')
        expect(container.querySelector('.xl\\:grid-cols-5')).not.toBeNull()
    })

    it('sorts through its dropdown', () => {
        const surface = fakeSurface()
        const select = render(surface).querySelector<HTMLSelectElement>('select[data-grid-sort]')!

        expect(select.value).toBe('created_at:desc')

        fireEvent.change(select, { target: { value: 'name:asc' } })

        const url = new URL(surface.visit.mock.calls[0]![0] as string, 'http://x')
        expect([url.searchParams.get('sort'), url.searchParams.get('direction'), url.searchParams.get('view')]).toEqual(['name', 'asc', 'tiles'])
    })

    it('starts in the default order when no card shows the field it is sorted by, and goes back to it', () => {
        const surface = fakeSurface()
        const { container } = mount(<Host surface={surface} list={{ ...data, sortField: 'last_name', sortAsc: true }} />)
        const select = container.querySelector<HTMLSelectElement>('select[data-grid-sort]')!

        expect(select.value).toBe('')
        expect(select.selectedOptions[0]!.textContent).toBe('Default')

        surface.asked = () => '/receipts?view=tiles&sort=name&direction=asc'
        cleanup()
        const again = mount(<Host surface={surface} />).container.querySelector<HTMLSelectElement>('select[data-grid-sort]')!
        fireEvent.change(again, { target: { value: '' } })

        expect(surface.visit.mock.calls[0]![0]).toBe('/receipts?view=tiles')
    })
})
