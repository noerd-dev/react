import { choose, translate } from '../core/translate'
import { getCurrentPage } from './host'

let current: Record<string, string> = {}
let readFrom: ReturnType<typeof getCurrentPage> = null

/** The translations of a page about to be drawn (or of a test), until the next page is the current one. */
export function setTranslations(translations: Record<string, string>): void {
    readFrom = getCurrentPage()
    current = translations
}

function translations(): Record<string, string> {
    const page = getCurrentPage()

    if (page !== readFrom) {
        readFrom = page
        const shared = (page?.props as { translations?: unknown } | undefined)?.translations

        if (shared && typeof shared === 'object') {
            current = shared as Record<string, string>
        }
    }

    return current
}

/** Laravel's __(): English text as key, `:name` replacements. */
export function __(key: string | null | undefined, replace: Record<string, string | number> = {}): string {
    return translate(translations(), key, replace)
}

/** Laravel's trans_choice() for the simple `one|many` form. */
export function transChoice(key: string, count: number, replace: Record<string, string | number> = {}): string {
    return choose(__(key, { ...replace, count }), count)
}
