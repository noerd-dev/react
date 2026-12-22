import { lazy } from 'react'
import { LOOK_ELEMENTS } from './runtime/looks'
import type { NoerdModuleApi } from './runtime/registry'

/** The core's pages, theme field elements and named icons for the client registries. */
export default function registerCore(api: NoerdModuleApi): void {
    api.pages.registerGlob(import.meta.glob('./pages/**/*.tsx'))
    api.fields.registerGlob(import.meta.glob('./fields/themes/**/*.tsx'), { prefix: 'noerd' })

    const DisplayValue = lazy(() => import('./components/detail/DisplayValue'))
    for (const element of [...LOOK_ELEMENTS, 'checkbox']) {
        const key = `noerd::themes.display.${element}`
        if (!api.fields.has(key)) {
            api.fields.register(key, DisplayValue)
        }
    }

    for (const [path, module] of Object.entries(import.meta.glob<{ default: never }>('./components/ui/icons/*.tsx', { eager: true }))) {
        const pascal = path.slice(path.lastIndexOf('/') + 1).replace(/\.tsx$/, '')
        const kebab = pascal.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
        api.icons.register(`noerd::icons.${kebab}`, module.default)
    }
}
