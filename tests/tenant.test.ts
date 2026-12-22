import { beforeEach, describe, expect, it, vi } from 'vitest'

const handlers: { request: ((config: any) => any) | null; navigate: ((event: any) => void) | null } = { request: null, navigate: null }
const reload = vi.fn()

vi.mock('@inertiajs/react', () => ({
    http: { onRequest: (handler: (config: any) => any) => (handlers.request = handler) },
    router: { on: (_name: string, handler: (event: any) => void) => (handlers.navigate = handler), reload },
}))

const { followTenant, TENANT_HEADER } = await import('../runtime/tenant')

describe('followTenant', () => {
    beforeEach(() => {
        reload.mockReset()
    })

    it('names the tenant of the page on every request and follows a visit to another one', () => {
        followTenant({ tenant: { id: 3, name: 'A' } })

        expect(handlers.request!({ method: 'get', url: '/x', headers: { Accept: 'text/html' } }).headers).toEqual({ Accept: 'text/html', [TENANT_HEADER]: '3' })

        handlers.navigate!(new CustomEvent('navigate', { detail: { page: { props: { tenant: { id: 7 } } } } }))

        expect(handlers.request!({ method: 'post', url: '/x' }).headers[TENANT_HEADER]).toBe('7')
    })

    it('sends no tenant for a page without one and asks again when the window comes back', () => {
        followTenant({ tenant: null })

        expect(handlers.request!({ method: 'get', url: '/x' }).headers).toBeUndefined()

        handlers.navigate!(new CustomEvent('navigate', { detail: { page: { props: { tenant: { id: 2 } } } } }))
        window.dispatchEvent(new Event('focus'))

        expect(reload).toHaveBeenCalledWith({ only: ['tenant'] })
    })
})
