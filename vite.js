import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { searchForWorkspaceRoot } from 'vite'
import noerdIcons from './vite-icons.js'

// Inside the host's node_modules, or the package's own working copy when linked.
const packageDir = fileURLToPath(new URL('.', import.meta.url))

/** The packages the host finds from its root; a strict installer keeps the others below this package. */
function installedIn(root, names) {
    const folders = createRequire(join(root, 'package.json')).resolve.paths('react') ?? []

    return names.filter((name) => folders.some((folder) => existsSync(join(folder, name, 'package.json'))))
}

/**
 * The Vite settings every host of @noerd/react needs.
 *
 * @returns {import('vite').Plugin[]}
 */
export default function noerd() {
    const settings = {
        name: 'noerd-react',
        config(config) {
            return {
                // A linked package lies outside the host's root; setting fs.allow lists the workspace root again.
                server: {
                    fs: {
                        allow: [searchForWorkspaceRoot(config.root ?? process.cwd()), packageDir],
                    },
                },
                // Pre-bundled, the registries and the modal stack would exist twice.
                optimizeDeps: {
                    exclude: ['@noerd/react'],
                    // Vite finds no dependency of an excluded package, and the browser cannot load CommonJS.
                    include: ['react-dom/client', '@inertiajs/react', 'lucide-react', '@noerd/react > @tiptap/react', '@noerd/react > @tiptap/starter-kit'],
                },
                // One React, one Inertia and one copy of this package: the host's, with what draws through its React.
                resolve: {
                    dedupe: [
                        'react',
                        'react-dom',
                        '@inertiajs/react',
                        '@noerd/react',
                        ...installedIn(config.root ?? process.cwd(), ['lucide-react', '@tiptap/core', '@tiptap/pm', '@tiptap/react', '@tiptap/starter-kit']),
                    ],
                },
                // React and Inertia alone are most of the entry, which passes Vite's 500 kB.
                build: { chunkSizeWarningLimit: config.build?.chunkSizeWarningLimit ?? 600 },
                test: {
                    // Compile this package and inline the UI library, so a linked host loads no second React.
                    server: { deps: { inline: [/@noerd\/react/, /@ui-sdk\//] } },
                    // The DOM stubs jsdom lacks for the package's popups (testing/setup.ts).
                    setupFiles: [join(packageDir, 'testing', 'setup.ts')],
                },
            }
        },
    }

    return [settings, noerdIcons()]
}
