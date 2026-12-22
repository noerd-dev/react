import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import type { Surface } from '../hooks/useSurface'
import type { ActionAnswer } from '../runtime/actions'
import type { CustomPageProps } from '../hooks/useCustomPage'

const postAction = vi.fn<(url: string, data: Record<string, unknown>, options: Record<string, unknown>) => Promise<ActionAnswer>>()
const request = vi.fn()

vi.mock('@inertiajs/react', () => ({
    router: { visit: vi.fn() },
    http: { getClient: () => ({ request }) },
}))
vi.mock('../runtime/actions', async (original) => ({ ...(await original<typeof import('../runtime/actions')>()), postAction }))

const { SurfaceProvider } = await import('../hooks/useSurface')
const { useCustomPage } = await import('../hooks/useCustomPage')
const { hostQuestions, question } = await import('../runtime/confirm')

/*
 | The tools of a custom page (composables/useCustomPage.ts), called by the name
 | of their PHP method: one that writes asks first, shows errors at its
 | parameters and reads the page and the pages embedded in it again; a
 | read-only one answers its data.
 */

afterEach(() => {
    cleanup()
    postAction.mockReset()
    request.mockReset()
    vi.restoreAllMocks()
})

function answer(overrides: Partial<ActionAnswer> = {}): ActionAnswer {
    return { ok: true, redirect: null, body: {}, errors: {}, ...overrides }
}

const props: CustomPageProps = {
    tools: {
        addNote: { url: '/customers/1/file/tools/add_note', readOnly: false, confirm: null, destructive: false },
        similarCustomers: { url: '/customers/1/file/tools/similar_customers', readOnly: true, confirm: null, destructive: false },
        forget: { url: '/customers/1/file/tools/forget', readOnly: false, confirm: 'Really?', destructive: true },
    },
}

function withPage(custom: CustomPageProps | undefined = props) {
    const embedded = { reload: vi.fn(async () => {}) } as unknown as Surface
    const surface = { follow: vi.fn(), reload: vi.fn(async () => {}), children: new Set([embedded]) } as unknown as Surface
    let page!: ReturnType<typeof useCustomPage<{ addNote: null; similarCustomers: { id: number }[]; forget: null; missing: null }>>

    function Child({ custom }: { custom: CustomPageProps | undefined }) {
        page = useCustomPage(custom)

        return <div />
    }

    const tree = (value: CustomPageProps | undefined) => (
        <SurfaceProvider surface={surface}>
            <Child custom={value} />
        </SurfaceProvider>
    )
    const view = render(tree(custom))

    return { page, surface, embedded, rerender: (value: CustomPageProps | undefined) => view.rerender(tree(value)) }
}

describe('a tool that writes', () => {
    it('posts its parameters and reads the page and its embedded pages again', async () => {
        postAction.mockResolvedValue(answer({ body: { data: { done: true } } }))
        const { page, surface, embedded } = withPage()

        expect(await page.addNote.run({ note: 'Called back' })).toEqual({ done: true })
        expect(postAction).toHaveBeenCalledWith('/customers/1/file/tools/add_note', { note: 'Called back' }, { fieldErrors: true, follow: false })
        expect(page.addNote.data).toEqual({ done: true })
        expect(surface.reload).toHaveBeenCalled()
        expect(embedded.reload).toHaveBeenCalled()
    })

    it('asks its question first and sends nothing when it is declined', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(false)
        const { page } = withPage()

        expect(await page.forget.run()).toBeNull()
        expect(window.confirm).toHaveBeenCalledWith('Really?')
        expect(postAction).not.toHaveBeenCalled()
    })

    it('marks the question of a destructive tool', async () => {
        const unhost = hostQuestions()
        const { page } = withPage()

        const ran = page.forget.run()
        await vi.waitFor(() => expect(question.value).toMatchObject({ text: 'Really?', destructive: true }))
        question.value?.answer(false)

        expect(await ran).toBeNull()
        unhost()
    })

    it('keeps the validation errors by parameter and reads nothing again', async () => {
        postAction.mockResolvedValue(answer({ ok: false, errors: { note: 'The note field is required.' } }))
        const { page, surface } = withPage()

        expect(await page.addNote.run({})).toBeNull()
        expect(page.addNote.errors).toEqual({ note: 'The note field is required.' })
        expect(surface.reload).not.toHaveBeenCalled()
    })
})

describe('a read-only tool', () => {
    it('reads its data with the parameters in the query', async () => {
        request.mockResolvedValue({ data: JSON.stringify({ data: [{ id: 2 }] }) })
        const { page, surface } = withPage()

        expect(await page.similarCustomers.run({ limit: 5 })).toEqual([{ id: 2 }])
        expect(page.similarCustomers.data).toEqual([{ id: 2 }])
        expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'get', url: '/customers/1/file/tools/similar_customers?limit=5' }))
        expect(surface.reload).not.toHaveBeenCalled()
    })
})

describe('a tool the person may not call', () => {
    it('is not available and runs nothing', async () => {
        const { page } = withPage()

        expect(page.missing.available).toBe(false)
        expect(page.addNote.available).toBe(true)
        expect(await page.missing.run()).toBeNull()
        expect(postAction).not.toHaveBeenCalled()
    })

    it('follows the props when the page reads them again', async () => {
        const { page, rerender } = withPage({ tools: {} })

        expect(page.addNote.available).toBe(false)
        act(() => rerender(props))
        expect(page.addNote.available).toBe(true)
    })
})
