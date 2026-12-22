import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/* `exports` of package.json is the public surface: every path named one by one, nothing reachable besides. */

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const exported = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).exports as Record<string, string | { types: string; default: string }>

describe('package exports', () => {
    it.each(Object.entries(exported))('answers %s with a file', (subpath, target) => {
        expect(subpath).not.toContain('*')

        for (const file of typeof target === 'string' ? [target] : Object.values(target)) {
            expect(existsSync(join(root, file))).toBe(true)
        }
    })

    it('opens no state of the package', () => {
        const closed = Object.keys(exported).filter((subpath) => /^\.\/(core|modal|shell|layouts|pages|fields)\b/.test(subpath))

        expect(closed).toEqual([])
    })

    // `noerd:make-theme` copies the look into a project and turns `../../../` into the package.
    it('exports what the look of the default theme imports', () => {
        const paths = Array.from(readFileSync(join(root, 'fields', 'themes', 'default', 'look.tsx'), 'utf8').matchAll(/from '\.\.\/\.\.\/\.\.\/([^']+)'/g), (match) => `./${match[1]}`)

        expect(paths.length).toBeGreaterThan(0)
        expect(paths.filter((path) => !(path in exported))).toEqual([])
    })
})
