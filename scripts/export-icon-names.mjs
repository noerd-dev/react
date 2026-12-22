import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Writes the names of the icons of the installed lucide-react, as the PHP core ships them. */
const target = process.argv[2]

if (!target) {
    console.error('Usage: node scripts/export-icon-names.mjs <file.json>')
    process.exit(1)
}

const folder = fileURLToPath(new URL('../node_modules/lucide-react/dist/esm/icons/', import.meta.url))
const names = readdirSync(folder)
    .filter((file) => file.endsWith('.mjs') && file !== 'index.mjs')
    .map((file) => file.slice(0, -'.mjs'.length))
    // An older name of an icon only points to the one in use.
    .filter((name) => readFileSync(`${folder}${name}.mjs`, 'utf8').includes('createLucideIcon'))
    .sort()

writeFileSync(target, `${JSON.stringify(names, null, 4)}\n`)
console.log(`${names.length} icons`)
