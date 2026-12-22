import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createLeaving } from '../../core/leaving'
import { createSurfaces } from '../../core/surface'
import { hasUnsavedInput, holdUnsaved } from '../../core/unsaved'

const link = { url: '/other', method: 'get' }

function leaving(unsaved = true, yes = true) {
    const services = { unsaved: () => unsaved, page: () => '/customers/7/edit', ask: vi.fn(async () => yes), keep: vi.fn(), leave: vi.fn() }

    return { services, guard: createLeaving(services) }
}

describe('leaving a page with unsaved input', () => {
    beforeEach(() => window.history.replaceState(null, '', '/customers/7/edit'))

    it('asks before a link and follows it once agreed', async () => {
        const { services, guard } = leaving()
        const again = vi.fn(() => expect(guard.allowVisit(link, again)).toBe(true))

        expect(guard.allowVisit(link, again)).toBe(false)
        await vi.waitFor(() => expect(again).toHaveBeenCalledTimes(1))
        expect(services.ask).toHaveBeenCalledTimes(1)
        expect(guard.allowVisit(link, vi.fn())).toBe(false)
    })

    it('stays when the person does not agree', async () => {
        const { guard } = leaving(true, false)
        const again = vi.fn()

        expect(guard.allowVisit(link, again)).toBe(false)
        await Promise.resolve()
        expect(again).not.toHaveBeenCalled()
        expect(await guard.mayLeave()).toBe(false)
    })

    it('never stands in the way of a step of the page itself or of a page without input', () => {
        const { guard } = leaving()

        expect(guard.allowVisit({ ...link, preserveState: true }, vi.fn())).toBe(true)
        expect(guard.allowVisit({ ...link, async: true }, vi.fn())).toBe(true)
        expect(guard.allowVisit({ ...link, method: 'post', async: true }, vi.fn())).toBe(true)
        expect(leaving(false).guard.allowVisit({ ...link, method: 'post' }, vi.fn())).toBe(true)
        expect(leaving(false).guard.allowVisit(link, vi.fn())).toBe(true)
    })

    it('asks before a post, which the server may answer with another page, also when it keeps the state', () => {
        const { services, guard } = leaving()

        expect(guard.allowVisit({ ...link, method: 'post', preserveState: true }, vi.fn())).toBe(false)
        expect(guard.allowVisit({ ...link, method: 'delete' }, vi.fn())).toBe(false)
        expect(services.ask).toHaveBeenCalledTimes(2)
    })

    it('never asks the submit of the input to discard it', () => {
        const { services, guard } = leaving()

        expect(guard.saving(() => guard.allowVisit({ ...link, method: 'put', preserveState: true }, vi.fn()))).toBe(true)
        expect(guard.allowVisit({ ...link, method: 'put' }, vi.fn())).toBe(false)
        expect(services.ask).toHaveBeenCalledTimes(1)
    })

    it('keeps the page although new assets were deployed, and loads it anew without input', () => {
        const { services, guard } = leaving()
        guard.leaveUnlessUnsaved('/x', 'version')
        expect(services.keep).toHaveBeenCalledWith('version')
        expect(services.leave).not.toHaveBeenCalled()

        const clean = leaving(false)
        clean.guard.leaveUnlessUnsaved('/x', 'version')
        expect(clean.services.leave).toHaveBeenCalledWith('/x')
    })

    it('lets the browser ask before the tab closes', () => {
        const closing = new Event('beforeunload', { cancelable: true })
        leaving().guard.onBeforeUnload(closing)
        expect(closing.defaultPrevented).toBe(true)

        const clean = new Event('beforeunload', { cancelable: true })
        leaving(false).guard.onBeforeUnload(clean)
        expect(clean.defaultPrevented).toBe(false)
    })

    it('comes back from the back button until the person agreed', async () => {
        let answer!: (yes: boolean) => void
        const services = { unsaved: () => true, page: () => '/customers/7/edit', ask: vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve))), keep: vi.fn(), leave: vi.fn() }
        const guard = createLeaving(services)
        const inertia = vi.fn()
        window.history.replaceState(null, '', '/customers')
        window.history.pushState(null, '', '/customers/7/edit')
        window.addEventListener('popstate', guard.onHistoryStep, true)
        window.addEventListener('popstate', inertia)

        try {
            window.history.back()
            await vi.waitFor(() => expect(services.ask).toHaveBeenCalledTimes(1))
            await vi.waitFor(() => expect(window.location.pathname).toBe('/customers/7/edit'))
            expect(inertia).not.toHaveBeenCalled()

            answer(true)
            await vi.waitFor(() => expect(inertia).toHaveBeenCalledTimes(1))
            expect(window.location.pathname).toBe('/customers')
        } finally {
            window.removeEventListener('popstate', guard.onHistoryStep, true)
            window.removeEventListener('popstate', inertia)
        }
    })
})

describe('unsaved input', () => {
    it('is found in a guard of the page and in what is embedded in it', () => {
        const services = { host: { page: () => ({ url: '/' }) }, requestFrame: vi.fn(), leave: vi.fn(), sessionEnded: vi.fn() } as never
        const { createFrameSurface, createPageSurface } = createSurfaces(services)
        const page = createPageSurface()
        const embedded = createFrameSurface('embed', page)
        page.children.add(embedded)
        expect(hasUnsavedInput(page)).toBe(false)

        const release = holdUnsaved(embedded, () => true)
        expect(hasUnsavedInput(page)).toBe(true)
        release()
        expect(hasUnsavedInput(page)).toBe(false)
    })
})
