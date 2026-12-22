import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { Surface } from '../hooks/useSurface'
import type { ActionAnswer } from '../runtime/actions'
import type { PageResource, ResourceWrites } from '../hooks/usePageResources'

const postAction = vi.fn<(url: string, data: Record<string, unknown>, options: Record<string, unknown>) => Promise<ActionAnswer>>()
const sendAction = vi.fn<(method: string, url: string, data: Record<string, unknown>, options: Record<string, unknown>) => Promise<ActionAnswer>>()

vi.mock('@inertiajs/react', () => ({
    router: { visit: vi.fn() },
    http: { getClient: () => ({ request: vi.fn() }) },
}))
vi.mock('../runtime/actions', async (original) => ({ ...(await original<typeof import('../runtime/actions')>()), postAction, sendAction }))

const { SurfaceProvider } = await import('../hooks/useSurface')
const { usePageResources } = await import('../hooks/usePageResources')
const { hostQuestions, question } = await import('../runtime/confirm')

/*
 | The resources of a custom page (composables/usePageResources.ts): the page
 | writes through the routes of the resource and is read again, and it offers
 | nothing the server did not name.
 */

afterEach(() => {
    cleanup()
    postAction.mockReset()
    sendAction.mockReset()
    vi.restoreAllMocks()
})

const ok: ActionAnswer = { ok: true, redirect: null, body: {}, errors: {} }

const task: PageResource = {
    list: '/tasks?scope=1',
    create: '/tasks',
    update: '/tasks/:id',
    delete: '/tasks/:id',
    actions: {
        close_task: { url: '/tasks/:id/actions/close_task', confirm: 'Close it?', destructive: false, dialog: false },
        assign_task: { url: '/tasks/:id/dialogs/assign_task', confirm: null, destructive: false, dialog: true },
    },
}

function withResources() {
    const surface = { follow: vi.fn(), reload: vi.fn(async () => {}), children: new Set() } as unknown as Surface
    let resources!: Record<'task' | 'hidden', ResourceWrites>

    function Child() {
        resources = usePageResources<'task' | 'hidden'>({ resources: { task } })

        return <div />
    }

    render(
        <SurfaceProvider surface={surface}>
            <Child />
        </SurfaceProvider>,
    )

    return { resources, surface }
}

describe('the resources of a custom page', () => {
    it('creates and updates a record and reads the page again, unless it is quiet', async () => {
        postAction.mockResolvedValue(ok)
        sendAction.mockResolvedValue(ok)
        const { resources, surface } = withResources()

        expect(await resources.task.create({ name: 'A' })).toBe(true)
        expect(postAction).toHaveBeenCalledWith('/tasks', { record: { name: 'A' } }, { fieldErrors: true, follow: false })
        expect(surface.reload).toHaveBeenCalledTimes(1)

        expect(await resources.task.update(7, { name: 'B' }, { quiet: true })).toBe(true)
        expect(sendAction).toHaveBeenCalledWith('put', '/tasks/7', { record: { name: 'B' } }, { fieldErrors: true, follow: false })
        expect(surface.reload).toHaveBeenCalledTimes(1)
    })

    it('keeps the errors by field and does not read again', async () => {
        sendAction.mockResolvedValue({ ok: false, redirect: null, body: {}, errors: { name: 'Required.' } })
        const { resources, surface } = withResources()

        expect(await resources.task.update(7, { name: '' })).toBe(false)
        expect(resources.task.errors).toEqual({ name: 'Required.' })
        expect(surface.reload).not.toHaveBeenCalled()
    })

    it('sends the version the record was read in and says when somebody else changed it meanwhile', async () => {
        sendAction.mockResolvedValue({ ok: false, redirect: null, body: { message: 'Changed meanwhile.', conflict: true }, errors: {} })
        const { resources, surface } = withResources()

        expect(await resources.task.update(7, { name: 'B' }, { version: 'v1' })).toBe(false)
        expect(sendAction).toHaveBeenCalledWith('put', '/tasks/7', { record: { name: 'B' }, version: 'v1' }, { fieldErrors: true, follow: false })
        expect(resources.task.conflict).toBe(true)
        expect(surface.reload).not.toHaveBeenCalled()

        sendAction.mockResolvedValue(ok)
        await resources.task.update(7, { name: 'B' })
        expect(resources.task.conflict).toBe(false)
    })

    it('asks before it deletes or runs an action that asks', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
        postAction.mockResolvedValue({ ...ok, redirect: '/tasks/8' })
        const { resources, surface } = withResources()

        expect(await resources.task.remove(7)).toBe(false)
        expect(await resources.task.run('close_task', 7)).toBe(false)
        expect(sendAction).not.toHaveBeenCalled()

        confirm.mockReturnValue(true)
        expect(await resources.task.run('close_task', 7)).toBe(true)
        expect(postAction).toHaveBeenCalledWith('/tasks/7/actions/close_task', { data: {} }, { follow: false })
        expect(surface.follow).toHaveBeenCalledWith({ url: '/tasks/8' })
    })

    it('marks the question of a delete, and of an action only when it is destructive', async () => {
        const unhost = hostQuestions()
        const { resources } = withResources()

        for (const [ask, destructive] of [
            [() => resources.task.remove(7), true],
            [() => resources.task.run('close_task', 7), false],
        ] as const) {
            const ran = ask()
            await vi.waitFor(() => expect(question.value?.destructive).toBe(destructive))
            question.value?.answer(false)
            expect(await ran).toBe(false)
        }
        unhost()
    })

    it('opens a dialog and a picker as a modal', async () => {
        const { resources, surface } = withResources()
        await resources.task.run('assign_task', 7)
        const picked = vi.fn()
        resources.task.pick(picked)

        const calls = vi.mocked(surface.follow).mock.calls
        expect(calls[0][0]).toEqual({ url: '/tasks/7/dialogs/assign_task', modal: true })
        expect(calls[1][0]).toEqual({ url: '/tasks?scope=1&select=1', modal: true })
        calls[1][1]?.onSelect?.({ id: '9', values: { name: 'N' } })
        expect(picked).toHaveBeenCalledWith(9, { name: 'N' })
    })

    it('offers nothing of a resource the server left out', async () => {
        const { resources } = withResources()

        expect(resources.task.mayCreate).toBe(true)
        expect(resources.hidden.mayCreate).toBe(false)
        expect(resources.hidden.offers('close_task')).toBe(false)
        expect(await resources.hidden.create({})).toBe(false)
        expect(postAction).not.toHaveBeenCalled()
    })

    it('stores a value changed while another one is being stored, and reads the page once afterwards', async () => {
        let answer!: (value: ActionAnswer) => void
        sendAction.mockReturnValueOnce(new Promise((resolve) => (answer = resolve))).mockResolvedValue(ok)
        const { resources, surface } = withResources()

        const first = resources.task.update(1, { amount: 2 })
        const second = resources.task.update(2, { amount: 5 })
        await Promise.resolve()
        expect(sendAction).toHaveBeenCalledTimes(1)

        answer(ok)
        expect(await Promise.all([first, second])).toEqual([true, true])
        expect(sendAction).toHaveBeenLastCalledWith('put', '/tasks/2', { record: { amount: 5 } }, expect.anything())
        expect(surface.reload).toHaveBeenCalledTimes(1)
    })

    it('creates one record on a double click', async () => {
        postAction.mockResolvedValue(ok)
        const { resources } = withResources()

        expect(await Promise.all([resources.task.create({ name: 'A' }), resources.task.create({ name: 'A' })])).toEqual([true, false])
        expect(postAction).toHaveBeenCalledTimes(1)
    })

    it('names the errors of each record and runs no action on a value that was refused', async () => {
        sendAction.mockResolvedValue({ ok: false, redirect: null, body: {}, errors: { name: 'Required.' } })
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        const { resources } = withResources()

        const update = resources.task.update(7, { name: '' })
        const run = resources.task.run('close_task', 7)

        expect(await Promise.all([update, run])).toEqual([false, false])
        expect(postAction).not.toHaveBeenCalled()
        expect(resources.task.errorsOf(7)).toEqual({ name: 'Required.' })
        expect(resources.task.errorsOf(8)).toEqual({})
    })
})
