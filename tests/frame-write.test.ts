import { beforeEach, describe, expect, it, vi } from 'vitest'

const request = vi.fn()

vi.mock('@inertiajs/react', () => ({
    http: { getClient: () => ({ request }) },
    usePage: () => ({ version: null }),
}))

const leave = vi.fn()

vi.mock('../runtime/transport', () => ({ leave }))

const { firstErrors, frameWrite } = await import('../runtime/frameWrite')
const { sendJson } = await import('../runtime/requests')
const { flashMessages } = await import('../runtime/flash')

function refused(status: number, body: unknown) {
    return Object.assign(new Error(`Request failed with status ${status}`), { response: { status, data: JSON.stringify(body) } })
}

describe('frameWrite', () => {
    beforeEach(() => {
        request.mockReset()
        leave.mockReset()
    })

    it('sends JSON with the frame header and reads the answer', async () => {
        request.mockResolvedValue({ status: 200, data: JSON.stringify({ flash: { message: 'Saved' }, close: true }) })

        const answer = await frameWrite('post', '/x', { a: 1 }, 'modal')

        expect(answer).toEqual({ ok: true, status: 200, body: { flash: { message: 'Saved' }, close: true } })
        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({ method: 'post', url: '/x', data: '{"a":1}', headers: expect.objectContaining({ 'X-Noerd-Frame': 'modal', Accept: 'application/json' }) }),
        )
    })

    it('keeps the reason of a refusal that useHttp would swallow', async () => {
        request.mockImplementation(() => Promise.reject(refused(422, { message: 'Only once per minute', conflict: false })))

        const answer = await frameWrite('post', '/x', {}, 'modal')

        expect(answer).toEqual({ ok: false, status: 422, body: { message: 'Only once per minute', conflict: false } })
    })

    it('hands validation messages over one per field', async () => {
        request.mockImplementation(() => Promise.reject(refused(422, { message: 'Invalid', errors: { 'record.name': ['Required', 'Too short'], email: 'Wrong' } })))

        const answer = await frameWrite('put', '/x', {}, 'embed')

        expect(firstErrors(answer.body)).toEqual({ 'record.name': 'Required', email: 'Wrong' })
    })

    it('loads the page of the tenant the person switched to', async () => {
        request.mockImplementation(() => Promise.reject(refused(409, { message: 'Nothing was saved', conflict: true, location: '/sales' })))

        const answer = await frameWrite('post', '/x', {}, 'modal')

        expect(answer.ok).toBe(false)
        expect(leave).toHaveBeenCalledWith('/sales', 'tenant')
    })

    it('throws when no answer came at all', async () => {
        request.mockImplementation(() => Promise.reject(new Error('offline')))

        await expect(frameWrite('delete', '/x', undefined, 'modal')).rejects.toThrow('offline')
    })
})

describe('sendJson', () => {
    beforeEach(() => {
        request.mockReset()
        flashMessages.splice(0)
    })

    it('reads the JSON a page asked for', async () => {
        request.mockResolvedValue({ status: 200, data: JSON.stringify({ url: '/preview/1' }) })

        const answer = await sendJson<{ url: string }>('get', '/preview')

        expect(answer).toEqual({ ok: true, status: 200, body: { url: '/preview/1' } })
        expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'get', url: '/preview', headers: expect.objectContaining({ Accept: 'application/json' }) }))
    })

    it('answers instead of throwing when the server cannot be reached', async () => {
        request.mockImplementation(() => Promise.reject(new Error('offline')))

        expect(await sendJson('get', '/feed')).toEqual({ ok: false, status: 0, body: {} })
    })

    it('takes a page it was led to for no answer', async () => {
        request.mockResolvedValue({ status: 200, data: '<html></html>', headers: { 'content-type': 'text/html; charset=UTF-8' } })

        expect((await sendJson('post', '/x')).ok).toBe(false)
    })

    it('says that the session ended', async () => {
        request.mockImplementation(() => Promise.reject(refused(419, { message: 'Page expired' })))

        const answer = await sendJson('post', '/x', { a: 1 })

        expect(answer).toEqual({ ok: false, status: 419, body: { message: 'Page expired' } })
        expect(flashMessages.some((message) => message.sticky)).toBe(true)
    })
})
