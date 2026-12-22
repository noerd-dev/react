import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DetailData } from '../components/detail/types'
import type { Surface } from '../hooks/useSurface'
import { reactivity } from '../core/reactivity'

vi.mock('@inertiajs/react', () => ({
    router: { visit: vi.fn() },
    usePage: () => ({ props: {}, url: '/' }),
}))

const askFormChange = vi.fn()

vi.mock('../runtime/formChanges', () => ({ askFormChange: (...args: unknown[]) => askFormChange(...args) }))

const { createRecordForm, CHANGE_DELAY_MS } = await import('../hooks/useDetailForm')

/*
 | A watched field of a form (hooks/useDetailForm.ts, `form.watch`): once its
 | change paused, the form asks the server and fills in what it answers — and
 | a value it filled in asks nothing again.
 */

const surface = { kind: 'modal', url: '/expenses/create', loading: false } as unknown as Surface

function detail(watchFields: string[], change: string | null = '/expenses/changed') {
    // The detail of a page is one object until the page is read again (usePropDerived).
    const data = {
        page: { modelId: 7 },
        record: { party_id: null, category_id: null },
        version: null,
        form: { fields: ['party_id', 'category_id'], panels: [], tabs: [], watch: watchFields },
        urls: { save: '/expenses/7', change },
    } as unknown as DetailData

    return reactivity.derived(() => data)
}

const tick = () => reactivity.settled()

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
    vi.useRealTimers()
    askFormChange.mockReset()
})

describe('a watched field', () => {
    it('asks the server once the change paused and fills in its answer', async () => {
        askFormChange.mockResolvedValue({ values: { category_id: 12, party_id: 3 }, relations: { category_id: { id: 12, title: 'Travel' } } })
        const form = createRecordForm(detail(['party_id']), surface, { failed: 'Failed' })

        form.set('party_id', 2)
        await tick()
        form.set('party_id', 3)
        await tick()
        expect(askFormChange).not.toHaveBeenCalled()

        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS)

        expect(askFormChange).toHaveBeenCalledOnce()
        expect(askFormChange).toHaveBeenCalledWith('/expenses/changed', { field: 'party_id', modelId: 7, record: { party_id: 3, category_id: null } })
        expect(form.get('category_id')).toBe(12)
        expect(form.relations.category_id).toEqual({ id: 12, title: 'Travel' })

        // What the server filled in is no change of the person.
        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS * 2)
        expect(askFormChange).toHaveBeenCalledOnce()
    })

    it('asks nothing for a field nobody watches, or without a URL', async () => {
        const form = createRecordForm(detail(['party_id']), surface, { failed: 'Failed' })
        form.set('category_id', 4)
        await tick()

        const unwired = createRecordForm(detail(['party_id'], null), surface, { failed: 'Failed' })
        unwired.set('party_id', 9)
        await tick()

        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS * 2)
        expect(askFormChange).not.toHaveBeenCalled()
    })
})
