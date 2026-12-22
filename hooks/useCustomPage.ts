import { createPageTools, type CustomPage, type CustomPageProps, type CustomPageServices } from '../core/custom-page'
import { postAction, sendAction } from '../runtime/actions'
import { ask } from '../runtime/confirm'
import { flash } from '../runtime/flash'
import { refusalText, requestJson } from '../runtime/frameWrite'
import { useCore, useLatest, usePropDerived } from '../runtime/host'
import { __ } from '../runtime/i18n'
import { useSurface } from './useSurface'

export { reloadWithEmbedded } from '../core/custom-page'
export type { CustomPage, CustomPageProps, CustomPageTool, ToolState } from '../core/custom-page'

export const customPageServices: CustomPageServices = {
    flash: (...message) => flash(...message),
    ask,
    postAction: (...action) => postAction(...action),
    sendAction: (...action) => sendAction(...action),
    requestJson: (...request) => requestJson(...request),
    refusalText: (...refusal) => refusalText(...refusal),
    translate: (...text) => __(...text),
}

/** The tools of the custom page by the name of their PHP method: `page.addNote.run({ note })`. */
export function useCustomPage<TTools extends Record<string, unknown> = Record<string, unknown>>(custom: CustomPageProps | undefined): CustomPage<TTools> {
    const latest = useLatest(custom)
    // By its content: a page may build the object in every render.
    const offered = usePropDerived(JSON.stringify(custom))
    const surface = useSurface()

    return useCore(() => createPageTools<TTools>(() => latest.current, surface, customPageServices), [offered])
}
