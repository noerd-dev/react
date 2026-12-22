import { describe, expect, it } from 'vitest'
import { FRAME_HEADER, FrameError, frameHeaders, loadFrame, mergeFramePage, type FrameResponse, type FrameTransport } from '../../core/frames'

const page = { component: 'customer/CustomerDetail', props: { detail: { record: { id: 1 } } }, url: '/customers/1/edit', version: 'v1' }

function answering(response: Partial<FrameResponse>, seen: Array<Record<string, string>> = []): FrameTransport {
    return async (request) => {
        seen.push(request.headers)

        return { status: 200, data: JSON.stringify(page), headers: { 'x-inertia': 'true' }, ...response }
    }
}

describe('frameHeaders', () => {
    it('asks for the page with the Inertia protocol and names the frame', () => {
        const headers = frameHeaders({ url: '/customers/1/edit', kind: 'modal', version: 'v1' })

        expect(headers['X-Inertia']).toBe('true')
        expect(headers['X-Inertia-Version']).toBe('v1')
        expect(headers[FRAME_HEADER]).toBe('modal')
        expect(headers['X-Inertia-Partial-Data']).toBeUndefined()
    })

    it('asks for single props of a known page', () => {
        const headers = frameHeaders({ url: '/customers', kind: 'embed', version: null, only: ['list'], component: 'customer/CustomersList' })

        expect(headers['X-Inertia-Partial-Component']).toBe('customer/CustomersList')
        expect(headers['X-Inertia-Partial-Data']).toBe('list')
        expect(headers['X-Inertia-Version']).toBeUndefined()
    })
})

describe('loadFrame', () => {
    it('answers with the page', async () => {
        const seen: Array<Record<string, string>> = []
        const outcome = await loadFrame(answering({}, seen), { url: '/customers/1/edit', kind: 'modal', version: 'v1' })

        expect(outcome).toEqual({ type: 'page', page })
        expect(seen[0][FRAME_HEADER]).toBe('modal')
    })

    it('leaves for the named page when the assets changed', async () => {
        const outcome = await loadFrame(answering({ status: 409, data: '', headers: { 'X-Inertia-Location': '/customers/1/edit' } }), { url: '/customers/1/edit', kind: 'modal', version: 'old' })

        expect(outcome).toEqual({ type: 'leave', url: '/customers/1/edit', reason: 'tenant' })

        const deployed = await loadFrame(answering({ status: 409, data: '', headers: { 'X-Inertia-Location': '/customers/1/edit', 'X-Inertia-Version': 'new' } }), {
            url: '/customers/1/edit',
            kind: 'modal',
            version: 'old',
        })

        expect(deployed).toEqual({ type: 'leave', url: '/customers/1/edit', reason: 'version' })
    })

    it.each([401, 419])('keeps the page beneath when the session ended (%i)', async (status) => {
        expect(await loadFrame(answering({ status, data: '', headers: {} }), { url: '/customers/1/edit', kind: 'modal', version: 'v1' })).toEqual({ type: 'expired' })
    })

    it('fails on anything that is not an Inertia page', async () => {
        await expect(loadFrame(answering({ status: 403, data: 'Forbidden', headers: {} }), { url: '/customers/1/edit', kind: 'modal', version: 'v1' })).rejects.toBeInstanceOf(FrameError)
        await expect(loadFrame(answering({ data: '<html></html>', headers: {} }), { url: '/customers/1/edit', kind: 'modal', version: 'v1' })).rejects.toBeInstanceOf(FrameError)
    })
})

describe('mergeFramePage', () => {
    it('lays the props of a partial reload over the shown ones', () => {
        const current = { component: 'customer/CustomersList', props: { list: { rows: [] }, extra: 1 }, url: '/customers', version: 'v1' }
        const next = { component: 'customer/CustomersList', props: { list: { rows: [1] } }, url: '/customers?page=2', version: 'v1' }

        expect(mergeFramePage(current, next, true)).toEqual({ ...next, props: { list: { rows: [1] }, extra: 1 } })
        expect(mergeFramePage(current, next, false)).toBe(next)
        expect(mergeFramePage(current, { ...next, component: 'other' }, true).props).toEqual({ list: { rows: [1] } })
    })
})
