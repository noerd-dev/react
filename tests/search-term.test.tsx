import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn(), on: () => () => {} }, http: { getClient: () => ({ request: vi.fn() }) } }))

const { SEARCH_DELAY_MS, useSearchTerm } = await import('../hooks/useSearchTerm')

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
    cleanup()
    vi.useRealTimers()
})

function field(answered = '') {
    const search = vi.fn()
    const hook = renderHook(({ term }: { term: string }) => useSearchTerm(term, search), { initialProps: { term: answered } })

    return {
        search,
        text: () => hook.result.current[0],
        type: (text: string) => act(() => hook.result.current[1](text)),
        pause: () => act(() => void vi.advanceTimersByTime(SEARCH_DELAY_MS)),
        answer: (term: string) => hook.rerender({ term }),
    }
}

describe('a search field', () => {
    it('keeps what is typed while the answer to the term before arrives', () => {
        const { search, text, type, pause, answer } = field()

        type('ab')
        pause()
        type('abc')
        answer('ab')
        expect(text()).toBe('abc')

        pause()
        expect(search.mock.calls).toEqual([['ab'], ['abc']])
        answer('abc')
        expect(text()).toBe('abc')
    })

    it('keeps a blank the server cuts off', () => {
        const { text, type, pause, answer } = field()

        type('foo ')
        pause()
        answer('foo')

        expect(text()).toBe('foo ')
    })

    it('shows a term that comes from elsewhere', () => {
        const { text, type, pause, answer } = field('old')

        type('new')
        pause()
        answer('new')
        answer('')

        expect(text()).toBe('')
    })

    it('asks nothing for a text typed and taken back', () => {
        const { search, type, pause } = field('a')

        type('ab')
        type('a')
        pause()

        expect(search).not.toHaveBeenCalled()
    })
})
