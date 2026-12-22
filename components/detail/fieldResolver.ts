import { fields, type AnyComponent } from '../../runtime/registry'
import { FALLBACK_THEME } from '../../runtime/themes'
import { warn } from '../../runtime/warn'
import type { FieldEntry } from './types'

type Named = Pick<FieldEntry, 'element' | 'module' | 'theme' | 'type'>

/** The registry keys an element may be registered under, most specific first. */
export function fieldCandidates(entry: Named): string[] {
    const candidates = [`${entry.module}::themes.${entry.theme}.${entry.element}`, `${entry.module}::themes.${FALLBACK_THEME}.${entry.element}`, `${entry.module}::${entry.element}`]

    if (entry.type) {
        candidates.push(entry.type)
    }

    return candidates
}

/** The component of an element; nothing for an unknown one, whose value no other input could hold. */
export function resolveFieldComponent(entry: Named): AnyComponent | undefined {
    for (const key of fieldCandidates(entry)) {
        const component = fields.get(key)
        if (component) {
            return component
        }
    }

    warn(`The field element [${entry.module}::${entry.element}] is not registered.`)

    return undefined
}

/** The row of the theme around an element the theme does not draw itself; a whole row belongs to the element of a module. */
export function resolveFieldRow(entry: Named & Pick<FieldEntry, 'span'>): AnyComponent | undefined {
    const theme = `noerd::themes.${entry.theme}`
    const drawsItself = entry.module === 'noerd' ? fields.has(`${theme}.${entry.element}`) : entry.span === 12

    return drawsItself || entry.theme === FALLBACK_THEME ? undefined : fields.get(`${theme}.row`)
}
