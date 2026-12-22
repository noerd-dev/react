import { createContext, createElement, useContext, type ReactNode } from 'react'
import { createSurfaces, type Surface } from '../core/surface'
import { hasUnsavedInput } from '../core/unsaved'
import { host } from '../runtime/host'
import { watchUnsaved } from '../runtime/leaving'
import { sessionEnded } from '../runtime/session'
import { leave, requestFrame } from '../runtime/transport'

export type { FrameSurface, Link, OpenOptions, Surface } from '../core/surface'

const SurfaceContext = createContext<Surface | null>(null)

export const { setOpener, createPageSurface, createFrameSurface } = createSurfaces({
    host,
    requestFrame: (...request) => requestFrame(...request),
    leave: (url, reason) => leave(url, reason),
    sessionEnded: () => sessionEnded(),
})

let pageSurface: Surface | null = null

watchUnsaved(() => pageSurface !== null && hasUnsavedInput(pageSurface))

/** The surface of everything below: a frame's own, the browser page's otherwise. */
export function SurfaceProvider({ surface, children }: { surface: Surface; children?: ReactNode }) {
    return createElement(SurfaceContext.Provider, { value: surface }, children)
}

export function useSurface(): Surface {
    return useContext(SurfaceContext) ?? (pageSurface ??= createPageSurface())
}

/** For tests: forget the browser page surface. */
export function resetSurfaceForTests(): void {
    pageSurface = null
}
