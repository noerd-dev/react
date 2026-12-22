// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/*
 | The capsule around the UI library (@ui-sdk/react, @ui-sdk/core): only the UI
 | components (components/ui/) import it. Checked over every file the package ships (`files` of package.json).
 */

const root = fileURLToPath(new URL('..', import.meta.url))

const ALLOWED = [/^components\/ui\//]

const ALLOWED_STYLESHEETS = ['css/layers.css']

const SOURCE = /\.(ts|tsx|js|mjs|css)$/

const SDK_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+(?:url\(\s*)?)['"]@ui-sdk\//

function importsSdk(source: string): boolean {
    return SDK_IMPORT.test(source)
}

function shippedFiles(): string[] {
    const entries: string[] = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).files
    const files: string[] = []

    const walk = (path: string): void => {
        if (statSync(path).isDirectory()) {
            for (const name of readdirSync(path)) {
                if (name !== 'node_modules') {
                    walk(join(path, name))
                }
            }
        } else if (SOURCE.test(path)) {
            files.push(relative(root, path).split(sep).join('/'))
        }
    }

    entries.forEach((entry) => walk(join(root, entry)))

    return files
}

describe('ui-sdk boundary', () => {
    it('recognises every form of an import of the library', () => {
        expect(importsSdk("import { Menu } from '@ui-sdk/react/menu'")).toBe(true)
        expect(importsSdk('import type { MenuProps } from "@ui-sdk/react/menu"')).toBe(true)
        expect(importsSdk("import '@ui-sdk/react/tooltip'")).toBe(true)
        expect(importsSdk("const menu = await import('@ui-sdk/react/menu')")).toBe(true)
        expect(importsSdk("export { Tabs } from '@ui-sdk/react/tabs'")).toBe(true)
        expect(importsSdk('@import "@ui-sdk/core/layer.css";')).toBe(true)
        expect(importsSdk('inline: [/@noerd\\/react/, /@ui-sdk\\//]')).toBe(false)
        expect(importsSdk("import Button from '../components/ui/Button'")).toBe(false)
    })

    it('imports the library only inside components/ui', () => {
        const files = shippedFiles()
        const offenders = files.filter((file) => !ALLOWED.some((allowed) => allowed.test(file)) && !ALLOWED_STYLESHEETS.includes(file) && importsSdk(readFileSync(join(root, file), 'utf8')))

        expect(files.length).toBeGreaterThan(50)
        expect(files).toContain('components/ui/Button.tsx')
        expect(files).toContain('fields/themes/default/look.tsx')
        expect(offenders).toEqual([])
    })
})
