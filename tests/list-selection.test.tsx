import { afterEach, describe, expect, it, vi, type Mock } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import type { BulkAction, ListData } from '../components/list/types'
import type { OpenOptions, Surface } from '../hooks/useSurface'
import type { ListContextValue } from '../components/list/context'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, http: { getClient: () => ({ request: vi.fn() }) } }))

const postAction = vi.fn(async () => ({ ok: true, redirect: null }))

vi.mock('../runtime/actions', () => ({ postAction: (...args: unknown[]) => postAction(...(args as [])) }))

const { useCreateListContext } = await import('../components/list/context')

/*
 | The ticked rows of a list (components/list/context.ts): a bulk action with
 | `modal` opens its dialog with the ids instead of posting them, and a list
 | opened to pick several (`returnsSelection`) ticks a row on click and hands
 | the ticked ids to the page that opened it.
 */

afterEach(() => {
    cleanup()
    postAction.mockClear()
})

function fakeSurface(selectMany: Surface['selectMany'] = null): Surface & { follow: Mock<Surface['follow']>; reload: Mock<Surface['reload']> } {
    return {
        kind: 'modal',
        url: '/sales/orders',
        loading: false,
        parent: null,
        visit: vi.fn(async () => true),
        reload: vi.fn<Surface['reload']>(async () => true),
        follow: vi.fn<Surface['follow']>(),
        close: vi.fn(),
        changed: vi.fn(async () => {}),
        select: null,
        selectMany,
        children: new Set(),
    } as unknown as Surface & { follow: Mock<Surface['follow']>; reload: Mock<Surface['reload']> }
}

function listData(overrides: Partial<ListData> = {}): ListData {
    return {
        rows: [
            { id: '1', cells: [], link: null, values: null },
            { id: '2', cells: [], link: null, values: null },
        ],
        multiSelect: true,
        select: false,
        search: '',
        view: null,
        header: null,
        ...overrides,
    } as unknown as ListData
}

/** The list as its last render hands it out. */
function context(data: ListData, surface: Surface): { current: ListContextValue } {
    const created = {} as { current: ListContextValue }
    function Host() {
        created.current = useCreateListContext(data, surface)

        return <div />
    }
    render(<Host />)

    return created
}

const dialog: BulkAction = { name: 'sales.tasks.batch', label: 'Create task', icon: null, variant: 'secondary', confirm: null, url: '/sales/tasks/batch?origin=leads', modal: true }

describe('a bulk action that opens a dialog', () => {
    it('opens the dialog with the ticked ids and posts nothing', async () => {
        const surface = fakeSurface()
        const list = context(listData(), surface)

        act(() => {
            list.current.toggleSelected('1')
            list.current.toggleSelected('2')
        })
        await act(() => list.current.runBulkAction(dialog))

        expect(postAction).not.toHaveBeenCalled()
        expect(surface.follow).toHaveBeenCalledTimes(1)

        const [link] = surface.follow.mock.calls[0]!
        const url = new URL(link!.url, 'http://x')

        expect(link!.modal).toBe(true)
        expect(url.pathname).toBe('/sales/tasks/batch')
        expect(url.searchParams.get('origin')).toBe('leads')
        expect([url.searchParams.get('ids[0]'), url.searchParams.get('ids[1]')]).toEqual(['1', '2'])
    })

    it('forgets the selection and reads the list again once the dialog closed', async () => {
        const surface = fakeSurface()
        const list = context(listData(), surface)

        act(() => list.current.toggleSelected('1'))
        await act(() => list.current.runBulkAction(dialog))
        await act(async () => {
            ;(surface.follow.mock.calls[0]![1] as OpenOptions).onClose!()
        })

        expect(list.current.selected).toEqual([])
        expect(surface.reload).toHaveBeenCalled()
    })

    it('posts an action without a dialog as before', async () => {
        const surface = fakeSurface()
        const list = context(listData(), surface)

        act(() => list.current.toggleSelected('2'))
        await act(() => list.current.runBulkAction({ ...dialog, modal: false, url: '/sales/orders/bulk/delete_selected' }))

        expect(postAction).toHaveBeenCalledWith('/sales/orders/bulk/delete_selected', { ids: ['2'] })
        expect(surface.follow).not.toHaveBeenCalled()
    })
})

describe('a list opened to pick several', () => {
    it('ticks a row on click instead of opening it', () => {
        const surface = fakeSurface(vi.fn())
        const list = context(listData({ returnsSelection: true, select: true }), surface)

        act(() => list.current.open({ id: '2', cells: [], link: { url: '/sales/orders/2/edit' }, values: {} } as never))

        expect(list.current.selected).toEqual(['2'])
        expect(surface.follow).not.toHaveBeenCalled()
    })

    it('hands the ticked ids and their rows to the page that opened it', () => {
        const selectMany = vi.fn()
        const rows = [
            { id: '1', cells: [], link: null, values: { name: 'Ada' } },
            { id: '2', cells: [], link: null, values: null },
            { id: '3', cells: [], link: null, values: { name: 'Grace' } },
        ]
        const list = context(listData({ returnsSelection: true, select: true, rows } as unknown as Partial<ListData>), fakeSurface(selectMany))

        act(() => {
            list.current.toggleSelected('1')
            list.current.toggleSelected('2')
        })
        list.current.returnSelection()

        expect(selectMany).toHaveBeenCalledWith(
            ['1', '2'],
            [
                { id: '1', values: { name: 'Ada' } },
                { id: '2', values: {} },
            ],
        )
    })

    it('hands nothing back while no row is ticked', () => {
        const selectMany = vi.fn()
        const list = context(listData({ returnsSelection: true, select: true }), fakeSurface(selectMany))

        list.current.returnSelection()

        expect(selectMany).not.toHaveBeenCalled()
    })
})

describe('a button of the list header', () => {
    const direct = { index: 1, label: 'Reset', icon: null, link: null, url: '/zz/bulk?action=reset', confirm: 'Reset every item?', secondary: true, shortcut: null }

    it('posts a direct action once after the question it asks', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
        const surface = fakeSurface()

        await context(listData(), surface).current.runHeaderAction(direct)

        expect(confirm).toHaveBeenCalledWith('Reset every item?')
        expect(postAction).toHaveBeenCalledWith('/zz/bulk?action=reset')
        expect(surface.follow).not.toHaveBeenCalled()
        confirm.mockRestore()
    })

    it('posts nothing when the question is declined', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

        await context(listData(), fakeSurface()).current.runHeaderAction(direct)

        expect(postAction).not.toHaveBeenCalled()
        confirm.mockRestore()
    })

    it('follows its link', async () => {
        const surface = fakeSurface()

        await context(listData(), surface).current.runHeaderAction({ ...direct, url: null, confirm: null, link: { url: '/zz/bulk/import', modal: true } })

        expect(surface.follow).toHaveBeenCalledWith({ url: '/zz/bulk/import', modal: true })
        expect(postAction).not.toHaveBeenCalled()
    })
})
