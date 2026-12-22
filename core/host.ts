/** The part of Inertia the core uses; tests answer it from memory. */

export interface HostRequest {
    method: 'get' | 'post' | 'put' | 'patch' | 'delete'
    url: string
    data?: unknown
    headers?: Record<string, string>
    signal?: AbortSignal
}

export interface HostResponse {
    status?: number
    data: unknown
    headers?: Record<string, string | undefined>
}

export interface HostVisit {
    method?: 'get' | 'post' | 'put' | 'patch' | 'delete'
    data?: Record<string, unknown>
    only?: string[]
    headers?: Record<string, string>
    preserveState?: boolean
    preserveScroll?: boolean
    replace?: boolean
    preserveUrl?: boolean
    /** Runs beside the other visits and gives way to the next one that is not in the background. */
    background?: boolean
    onSuccess?: () => void
    onError?: (errors: Record<string, string | string[]>) => void
    /** The server could not be reached. */
    onNetworkError?: () => void
    onFinish?: () => void
}

export interface Host {
    /** Rejects with `response` for a refused request. */
    request(request: HostRequest): Promise<HostResponse>
    visit(url: string, options?: HostVisit): void
    /** The browser page being shown. */
    page(): { url: string; version?: string | null }
}

export type Translate = (key: string, replace?: Record<string, string | number>) => string
