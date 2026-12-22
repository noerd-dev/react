// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

/*
 | The core (core/) holds the behaviour of forms, lists, frames and modals
 | without a component, so it is tested on its own. It imports nothing but its
 | own files.
 */

const core = fileURLToPath(new URL('../../core', import.meta.url))

function filesOf(path: string): string[] {
    return readdirSync(path).flatMap((name) => {
        const file = join(path, name)

        return statSync(file).isDirectory() ? filesOf(file) : [file]
    })
}

it('imports nothing but its own files', () => {
    const files = filesOf(core)
    const foreign = files.flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)]
            .map((match) => match[1])
            .filter((source) => !source.startsWith('.') || !resolve(dirname(file), source).startsWith(core + sep))
            .map((source) => `${relative(core, file)}: ${source}`),
    )

    expect(files.length).toBeGreaterThan(15)
    expect(foreign).toEqual([])
})
