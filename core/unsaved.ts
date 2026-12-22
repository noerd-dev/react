import { reactivity } from './reactivity'
import type { Surface } from './surface'

/** Register whether a surface holds input that is not saved, while the caller is mounted. */
export function holdUnsaved(surface: Surface, unsaved: () => boolean): () => void {
    surface.guards ??= new Set()
    surface.guards.add(unsaved)

    return () => void surface.guards?.delete(unsaved)
}

/** The form that answers `unsaved` of its surface while it is shown; StrictMode makes it twice and drops one. */
export function claimUnsaved(surface: Surface, unsaved: () => boolean): void {
    reactivity.whileActive(() => {
        surface.unsaved = unsaved

        return () => {
            if (surface.unsaved === unsaved) {
                surface.unsaved = undefined
            }
        }
    })
}

/** Whether the surface, or a page embedded in it, holds input that is not saved. */
export function hasUnsavedInput(surface: Surface): boolean {
    return surface.unsaved?.() === true || [...(surface.guards ?? [])].some((unsaved) => unsaved()) || [...(surface.children ?? [])].some(hasUnsavedInput)
}
