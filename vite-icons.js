import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const LOADER = 'virtual:noerd-icons'
const ICON = 'virtual:noerd-icon/'

/** The folder of the installed lucide-react: the host's, wherever npm put it, else the one of this package. */
function findLucide(root) {
    for (const from of [join(root, 'package.json'), fileURLToPath(import.meta.url)]) {
        try {
            const entry = createRequire(from).resolve('lucide-react')
            const folder = entry.slice(0, entry.lastIndexOf('lucide-react') + 'lucide-react'.length)
            const dist = join(entry.includes(`${join('dist', 'cjs')}`) ? dirname(dirname(dirname(entry))) : folder, 'dist', 'esm', 'icons')

            if (existsSync(dist)) {
                return { icons: dist, version: JSON.parse(readFileSync(join(dist, '..', '..', '..', 'package.json'), 'utf8')).version }
            }
        } catch {
            // Not installed there: the next place is asked.
        }
    }

    throw new Error('@noerd/react needs lucide-react: npm install lucide-react')
}

/** What a file of Lucide draws, without the component around it; null for a file that is no icon. */
function iconData(folder, name) {
    const file = join(folder, `${name}.mjs`)
    const source = existsSync(file) ? readFileSync(file, 'utf8') : ''
    const alias = /from '\.\/([a-z0-9-]+)\.mjs'/.exec(source)

    return alias ? iconData(folder, alias[1]) : (/const __iconData = (\{.*?\n\});/s.exec(source)?.[1] ?? null)
}

/**
 * Every Lucide icon as a small file under a fixed name (`icons-{version}/{name}.js`): the server names
 * icons freely, and neither the app carries a table of them nor a new build renames them.
 *
 * @returns {import('vite').Plugin}
 */
export default function noerdIcons() {
    let config
    let lucide

    return {
        name: 'noerd-react-icons',
        configResolved(resolved) {
            config = resolved
            lucide = findLucide(resolved.root)
        },
        resolveId(id) {
            return id === LOADER || id.startsWith(ICON) ? `\0${id}` : null
        },
        load(id) {
            if (id.startsWith(`\0${ICON}`)) {
                return `export default ${iconData(lucide.icons, id.slice(ICON.length + 1)) ?? 'null'}`
            }

            if (id !== `\0${LOADER}`) {
                return null
            }

            if (config.command === 'serve') {
                const address = process.env.VITEST ? ICON : `${config.base}@id/${ICON}`

                return `export const load = (name) => import(/* @vite-ignore */ ${JSON.stringify(address)} + name)`
            }

            const folder = `${config.build.assetsDir}/icons-${lucide.version}`
            const names = readdirSync(lucide.icons)
                .filter((file) => file.endsWith('.mjs') && file !== 'index.mjs')
                .map((file) => file.slice(0, -'.mjs'.length))

            const [first] = names.flatMap((name) => {
                const data = iconData(lucide.icons, name)

                return data === null ? [] : [this.emitFile({ type: 'asset', fileName: `${folder}/${name}.js`, source: `export default ${data}\n` })]
            })

            return [
                `const folder = new URL('.', new URL(import.meta.ROLLUP_FILE_URL_${first}, import.meta.url))`,
                'export const load = (name) => import(/* @vite-ignore */ new URL(`${name}.js`, folder).href)',
            ].join('\n')
        },
    }
}
