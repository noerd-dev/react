/** Whether the browser resolves the address to this host; it strips tabs and line breaks, so the text alone does not tell. */
export function isOwnAddress(url: string): boolean {
    try {
        return new URL(url, window.location.origin).origin === window.location.origin
    } catch {
        return false
    }
}

/** The address as the browser resolves it while it is a web address (http, https), else null: a `javascript:` address would run in the session. */
export function webAddress(url: string): string | null {
    try {
        const { protocol, href } = new URL(url, window.location.href)

        return ['http:', 'https:'].includes(protocol) ? href : null
    } catch {
        return null
    }
}

/** Load the browser page anew, or go to `url`; a `javascript:` address would run in the session. */
export function leavePage(url: string | null, location: { assign(url: string): void; reload(): void } = window.location): void {
    const target = url === null ? null : webAddress(url)

    if (target === null) {
        location.reload()
    } else {
        location.assign(target)
    }
}
