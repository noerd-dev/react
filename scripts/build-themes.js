import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'fields', 'themes')

/** Where the manifest lives: shipped with the package, copied by every backend. */
export const manifestPath = join(root, 'themes.json')

/** The field themes as a backend needs them; a folder without a `theme.yml` is no theme. */
export function buildThemes() {
    const themes = {}

    for (const name of readdirSync(root).sort()) {
        const folder = join(root, name)
        const config = join(folder, 'theme.yml')

        if (!statSync(folder).isDirectory() || !existsSync(config)) {
            continue
        }

        themes[name] = { config: readFileSync(config, 'utf8') }
    }

    return themes
}

/** The manifest as it is written: stable order, one trailing newline. */
export function renderThemes() {
    return `${JSON.stringify(buildThemes(), null, 4)}\n`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    writeFileSync(manifestPath, renderThemes())
    console.log(`Wrote ${manifestPath}`)
}
