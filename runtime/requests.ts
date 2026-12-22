import type { HostRequest } from '../core/host'
import type { FrameWriteBody } from '../core/requests'
import type { Surface } from '../core/surface'
import { frameWrite } from './frameWrite'

export type JsonAnswer<T> = { ok: true; status: number; body: T } | { ok: false; status: number; body: FrameWriteBody }

/**
 * A JSON request of a page; an ended session (401/419) and a page of another tenant are handled as for every write.
 * With the `surface` of the page the server answers as for a write of that frame. It never throws: a server that cannot be reached answers `ok: false` with the status 0.
 */
export async function sendJson<T = FrameWriteBody>(method: HostRequest['method'], url: string, data?: unknown, options: { surface?: Pick<Surface, 'kind'> } = {}): Promise<JsonAnswer<T>> {
    return (await frameWrite(method, url, data, options.surface?.kind ?? 'page').catch(() => ({ ok: false, status: 0, body: {} }))) as JsonAnswer<T>
}
