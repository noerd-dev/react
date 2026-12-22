import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

/** Installs the packed package into a small host, builds it and holds the result against the budget (KB, gzip). */
const BUDGET = { 'app.js': 160, 'app.css': 25 }

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const host = mkdtempSync(join(tmpdir(), 'noerd-react-host-'))
const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' })

try {
    cpSync(join(root, 'scripts', 'host'), host, { recursive: true })
    const [{ filename }] = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', host], root))
    const { peerDependencies, devDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

    writeFileSync(
        join(host, 'package.json'),
        JSON.stringify({
            private: true,
            type: 'module',
            dependencies: { '@noerd/react': `file:${filename}`, ...peerDependencies },
            devDependencies: { '@tailwindcss/forms': '^0.5.11', '@tailwindcss/vite': '^4.0.0', '@vitejs/plugin-react': devDependencies['@vitejs/plugin-react'], tailwindcss: '^4.0.0' },
        }),
    )
    run('npm', ['install', '--no-audit', '--no-fund'], host)
    run('npx', ['vite', 'build'], host)

    const assets = join(host, 'dist', 'assets')
    const files = readdirSync(assets)
    const failures = []

    for (const [name, budget] of Object.entries(BUDGET)) {
        const size = existsSync(join(assets, name)) ? gzipSync(readFileSync(join(assets, name))).length / 1024 : Infinity
        console.log(`${name}: ${size.toFixed(1)} KB of ${budget} KB`)

        if (size > budget) {
            failures.push(`${name} is over its budget.`)
        }
    }

    // A host that resolves no icon still builds: the icons would be missing without a word.
    const icons = files.find((file) => file.startsWith('icons-'))
    if (!icons || readdirSync(join(assets, icons)).length < 1000) {
        failures.push('The icons are missing in the build.')
    }

    // The dev server pre-bundles what the browser cannot load as it is; a build would not notice.
    run('npx', ['vite', 'optimize', '--force'], host)
    const { optimized } = JSON.parse(readFileSync(join(host, 'node_modules', '.vite', 'deps', '_metadata.json'), 'utf8'))
    for (const name of ['react-dom/client', '@noerd/react > @tiptap/react']) {
        if (!optimized[name]) {
            failures.push(`${name} is not pre-bundled for the dev server.`)
        }
    }

    if (failures.length > 0) {
        console.error(failures.join('\n'))
        process.exitCode = 1
    }
} finally {
    rmSync(host, { recursive: true, force: true })
}
