import manifest from '../fields/themes/themes.json'
import { getCurrentPage } from './host'

/** The field themes of a form; the manifest carries the text of each `theme.yml`. */
export interface Theme {
    name: string
    /** Spacing of the field grid. */
    gridClasses: string
    /** Size of the buttons on a page of this theme, null for the default. */
    buttonClasses: string | null
}

type Manifest = Record<string, { config: string }>

/** A theme.yml is a flat list of `key: value` lines. */
export function parseThemeConfig(text: string): Record<string, string | boolean> {
    const config: Record<string, string | boolean> = {}

    for (const line of text.split('\n')) {
        const match = /^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/.exec(line.trim())
        if (!match) {
            continue
        }

        const [, key = '', text = ''] = match
        const raw = text.trim()
        const value = /^'.*'$|^".*"$/.test(raw) ? raw.slice(1, -1) : raw

        config[key] = value === 'true' ? true : value === 'false' ? false : value
    }

    return config
}

const DEFAULT_GRID = 'pt-4 gap-6'

const themes = new Map<string, Theme>()

for (const [name, entry] of Object.entries(manifest as Manifest)) {
    const config = parseThemeConfig(entry.config)

    themes.set(name, {
        name,
        gridClasses: typeof config.gridClasses === 'string' ? config.gridClasses : DEFAULT_GRID,
        buttonClasses: typeof config.buttonClasses === 'string' ? config.buttonClasses : null,
    })
}

export const FALLBACK_THEME = 'default'

/** The theme of the installation as its `theme.yml` says it: one of a project or a module is in no manifest of this package. */
function installedTheme(): (Partial<Theme> & { name: string }) | undefined {
    return (getCurrentPage()?.props as { app?: { theme?: Theme } } | undefined)?.app?.theme
}

/** The theme `name`, the default one when no such theme exists. */
export function theme(name: string | null | undefined): Theme {
    const installed = installedTheme()
    if (installed && installed.name === name) {
        return {
            name: installed.name,
            gridClasses: installed.gridClasses ?? DEFAULT_GRID,
            buttonClasses: installed.buttonClasses ?? null,
        }
    }

    return themes.get(name ?? FALLBACK_THEME) ?? themes.get(FALLBACK_THEME)!
}
