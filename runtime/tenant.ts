import { http, router } from '@inertiajs/react'

/** The header naming the tenant the browser page was rendered for. */
export const TENANT_HEADER = 'X-Noerd-Tenant'

let tenantId: number | null = null

/** The tenant of a page's props, null for a page without one (a guest). */
export function tenantOf(props: unknown): number | null {
    const id = (props as { tenant?: { id?: unknown } | null } | null)?.tenant?.id

    return typeof id === 'number' ? id : null
}

export function currentTenant(): number | null {
    return tenantId
}

/** Every request names the tenant of its page, so a switch elsewhere loads the new tenant's page instead of touching the old one. */
export function followTenant(initialProps: unknown): void {
    tenantId = tenantOf(initialProps)

    router.on('navigate', (event) => {
        tenantId = tenantOf((event as CustomEvent).detail.page.props)
    })

    http.onRequest((config) => {
        if (tenantId !== null) {
            config.headers = { ...(config.headers ?? {}), [TENANT_HEADER]: String(tenantId) }
        }

        return config
    })

    if (typeof window !== 'undefined') {
        window.addEventListener('focus', () => {
            if (tenantId !== null) {
                router.reload({ only: ['tenant'] })
            }
        })
    }
}
