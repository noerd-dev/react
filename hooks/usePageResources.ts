import { createPageResources, type PageResource, type ResourceWrites } from '../core/custom-page'
import { useCore, useLatest, usePropDerived } from '../runtime/host'
import { customPageServices } from './useCustomPage'
import { useSurface } from './useSurface'

export type { PageResource, RecordId, ResourceWrites } from '../core/custom-page'

/** The resources a custom page names, by key: `resources.invoice_position.create({ … })`. */
export function usePageResources<TKey extends string = string>(custom: { resources?: Partial<Record<TKey, PageResource>> } | undefined): Record<TKey, ResourceWrites> {
    const latest = useLatest(custom)
    // By its content: a page may build the object in every render.
    const offered = usePropDerived(JSON.stringify(custom))
    const surface = useSurface()

    return useCore(() => createPageResources<TKey>(() => latest.current, surface, customPageServices), [offered])
}
