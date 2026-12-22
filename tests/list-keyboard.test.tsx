import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ListData } from '../components/list/types'
import type { Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: 'a',
    router: { visit: vi.fn(), on: () => () => {} },
    usePage: () => ({ props: {}, url: '/' }),
    http: { getClient: () => ({ request: vi.fn() }) },
}))

const { default: NoerdList } = await import('../components/list/NoerdList')
const { SurfaceProvider } = await import('../hooks/useSurface')

/* The highlighted row of the list that owns the keys, and the way from the search into the rows. */

afterEach(() => cleanup())

function surface(): Surface {
    return {
        kind: 'page',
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

function listData(listId: string, rowCount = 2): ListData {
    const rows = Array.from({ length: rowCount }, (_, position) => ({
        key: `${listId}-${position}`,
        id: String(position + 1),
        position,
        link: { url: `/things/${position + 1}`, modal: true },
        values: null,
        cells: [{ kind: 'text', text: `Thing ${position + 1}`, value: `Thing ${position + 1}` }],
    }))

    return {
        listId,
        title: 'Things',
        columns: [{ field: 'name', label: 'Name', type: 'text', align: 'left', widthPercent: 100, sortable: false, translatable: false, filter: null }],
        rows,
        multiSelect: false,
        summary: null,
        header: {
            views: [],
            tools: [],
            secondary: [],
            primary: [],
            chips: [],
            filters: [],
            hasFilters: false,
            hasClearAll: false,
            hasFilterRow: true,
            search: { shortcut: 's', badge: 'S' },
            totalFormatted: null,
        },
    } as unknown as ListData
}

const row = (container: HTMLElement, listId: string, position: number) => container.querySelector<HTMLElement>(`[data-noerd-list="${listId}"] [data-noerd-row="${position}"]`)!

describe('the keyboard of a list', () => {
    it('shows the first row as the active one as soon as the page is open', () => {
        const { container } = render(
            <SurfaceProvider surface={surface()}>
                <NoerdList list={listData('zz')} />
            </SurfaceProvider>,
        )

        expect(row(container, 'zz', 0).classList.contains('outline-2')).toBe(true)
        expect(row(container, 'zz', 1).classList.contains('outline-2')).toBe(false)
    })

    it('marks the active row only in the list that owns the keys', () => {
        const { container } = render(
            <SurfaceProvider surface={surface()}>
                <NoerdList list={listData('first')} />
                <NoerdList list={listData('second')} />
            </SurfaceProvider>,
        )

        expect(row(container, 'first', 0).classList.contains('outline-2')).toBe(false)
        expect(row(container, 'second', 0).classList.contains('outline-2')).toBe(true)

        fireEvent.mouseEnter(row(container, 'first', 0).closest('[data-row-count]')!)

        expect(row(container, 'first', 0).classList.contains('outline-2')).toBe(true)
        expect(row(container, 'second', 0).classList.contains('outline-2')).toBe(false)
    })

    it('goes from the search to the first row with the down arrow', () => {
        const { container } = render(
            <SurfaceProvider surface={surface()}>
                <NoerdList list={listData('zz')} />
            </SurfaceProvider>,
        )
        const search = container.querySelector<HTMLInputElement>('input[type="text"]')!
        search.focus()

        fireEvent.keyDown(search, { key: 'ArrowDown' })

        expect(document.activeElement).toBe(row(container, 'zz', 0))
    })

    it('keeps the focus in the search while the list has no rows', () => {
        const { container } = render(
            <SurfaceProvider surface={surface()}>
                <NoerdList list={listData('zz', 0)} />
            </SurfaceProvider>,
        )
        const search = container.querySelector<HTMLInputElement>('input[type="text"]')!
        search.focus()

        fireEvent.keyDown(search, { key: 'ArrowDown' })

        expect(document.activeElement).toBe(search)
    })

    it('takes the focus from the link that was clicked to reach the page, so Enter opens the first row', () => {
        const link = document.createElement('a')
        link.href = '/things'
        document.body.append(link)
        link.focus()

        const { container } = render(
            <SurfaceProvider surface={surface()}>
                <NoerdList list={listData('zz')} />
            </SurfaceProvider>,
        )

        expect(document.activeElement).not.toBe(link)
        expect(row(container, 'zz', 0).classList.contains('outline-2')).toBe(true)
        link.remove()
    })

    it('leaves the focus in a field', () => {
        const field = document.createElement('input')
        document.body.append(field)
        field.focus()

        render(
            <SurfaceProvider surface={surface()}>
                <NoerdList list={listData('zz')} />
            </SurfaceProvider>,
        )

        expect(document.activeElement).toBe(field)
        field.remove()
    })

    it('scrolls the next row into sight before the highlighted one when an arrow key moves', () => {
        const scrolled: string[] = []
        const original = Element.prototype.scrollIntoView
        Element.prototype.scrollIntoView = function (this: Element) {
            scrolled.push((this as HTMLElement).dataset.noerdRow ?? '')
        }

        try {
            render(
                <SurfaceProvider surface={surface()}>
                    <NoerdList list={listData('zz', 3)} />
                </SurfaceProvider>,
            )
            expect(scrolled).toEqual([])

            fireEvent.keyDown(document.body, { key: 'ArrowDown' })
            expect(scrolled).toEqual(['2', '1'])

            fireEvent.keyDown(document.body, { key: 'ArrowDown' })
            expect(scrolled.slice(2)).toEqual(['2'])

            fireEvent.keyDown(document.body, { key: 'ArrowUp' })
            expect(scrolled.slice(3)).toEqual(['0', '1'])
        } finally {
            Element.prototype.scrollIntoView = original
        }
    })
})
