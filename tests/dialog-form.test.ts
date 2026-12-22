import { describe, expect, it, vi } from 'vitest'
import type { DetailData } from '../components/detail/types'
import type { Surface } from '../hooks/useSurface'
import { reactivity } from '../core/reactivity'

vi.mock('@inertiajs/react', () => ({
    router: { visit: vi.fn() },
    usePage: () => ({ props: {}, url: '/' }),
}))

const frameWrite = vi.fn()

vi.mock('../runtime/frameWrite', () => ({
    frameWrite: (...args: unknown[]) => frameWrite(...args),
    firstErrors: () => ({}),
    refusalText: () => 'Failed',
    requestJson: vi.fn(),
}))

const { createRecordForm } = await import('../hooks/useDetailForm')

/*
 | A form shown as a dialog (hooks/useDetailForm.ts): a save the server
 | answers with `close: true` closes the frame and tells the pages beneath,
 | instead of following a redirect or reading the dialog again.
 */

function fakeSurface(): Surface {
    return {
        kind: 'modal',
        url: '/sales/orders/1/stage/lost',
        loading: false,
        parent: null,
        visit: vi.fn(async () => {}),
        reload: vi.fn(async () => {}),
        follow: vi.fn(),
        select: null,
        selectMany: null,
        close: vi.fn(),
        changed: vi.fn(async () => {}),
    } as unknown as Surface
}

const base = {
    page: { modelId: null },
    record: { comment: '' },
    version: null,
    form: { fields: ['comment'], panels: [], tabs: [] },
    urls: { save: '/sales/orders/1/stage/lost' },
}

const detail = reactivity.derived(() => base as unknown as DetailData)

describe('a dialog form', () => {
    it('closes when the server is done with it', async () => {
        frameWrite.mockResolvedValueOnce({ ok: true, status: 200, body: { close: true, redirect: null, flash: { message: 'Saved' } } })
        const surface = fakeSurface()

        const saved = await createRecordForm(detail, surface, { failed: 'Failed' }).save()

        expect(saved).toBe(true)
        expect(surface.close).toHaveBeenCalledOnce()
        expect(surface.changed).toHaveBeenCalledOnce()
        expect(surface.visit).not.toHaveBeenCalled()
        expect(surface.reload).not.toHaveBeenCalled()
    })

    it('goes on in its frame to the record the server names when it is done', async () => {
        frameWrite.mockResolvedValueOnce({ ok: true, status: 200, body: { close: true, redirect: '/sales/customers/7/edit', flash: { message: 'Qualified' } } })
        const surface = fakeSurface()

        expect(await createRecordForm(detail, surface, { failed: 'Failed' }).save()).toBe(true)

        expect(surface.changed).toHaveBeenCalledOnce()
        expect(surface.visit).toHaveBeenCalledWith('/sales/customers/7/edit')
        expect(surface.close).not.toHaveBeenCalled()
    })

    it('follows the redirect of a save that does not close', async () => {
        frameWrite.mockResolvedValueOnce({ ok: true, status: 200, body: { redirect: '/sales/customers/7/edit' } })
        const surface = fakeSurface()

        await createRecordForm(detail, surface, { failed: 'Failed' }).save()

        expect(surface.visit).toHaveBeenCalledWith('/sales/customers/7/edit')
        expect(surface.close).not.toHaveBeenCalled()
    })

    it('asks the question of an action that confirms before it sends', async () => {
        const askingData = { ...base, page: { ...base.page, saveConfirm: 'Send it?' } } as unknown as DetailData
        const asking = reactivity.derived(() => askingData)
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
        frameWrite.mockClear()

        const saved = await createRecordForm(asking, fakeSurface(), { failed: 'Failed' }).save()

        expect(confirm).toHaveBeenCalledWith('Send it?')
        expect(saved).toBe(false)
        expect(frameWrite).not.toHaveBeenCalled()
        confirm.mockRestore()
    })

    it('asks the question the caller names instead, and nothing when it names none', async () => {
        const askingData = { ...base, page: { ...base.page, saveConfirm: 'Send it?' } } as unknown as DetailData
        const asking = reactivity.derived(() => askingData)
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
        frameWrite.mockClear()

        expect(await createRecordForm(asking, fakeSurface(), { failed: 'Failed' }).save({ confirm: 'Send it to 1 employee?' })).toBe(false)
        expect(confirm).toHaveBeenCalledWith('Send it to 1 employee?')

        confirm.mockClear()
        frameWrite.mockResolvedValueOnce({ ok: true, status: 200, body: { close: true, redirect: null } })

        expect(await createRecordForm(asking, fakeSurface(), { failed: 'Failed' }).save({ confirm: null })).toBe(true)
        expect(confirm).not.toHaveBeenCalled()
        confirm.mockRestore()
    })
})
