// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- a host checks this file without knowing the virtual module
/// <reference path="./icons.d.ts" />
import { createElement, lazy, Suspense, type ComponentType } from 'react'
import { createLucideIcon, type LucideProps } from 'lucide-react'
import { load } from 'virtual:noerd-icons'
import { warn } from '../../runtime/warn'

const cache = new Map<string, ComponentType<LucideProps>>()

/** The Lucide name of an icon value; a value with `::` names a registered component instead. */
export function parseIconName(icon: string | null | undefined): string | null {
    if (!icon || icon.includes('::')) {
        return null
    }

    const name = icon.startsWith('lucide:') ? icon.slice('lucide:'.length) : icon

    return /^[a-z0-9-]+$/.test(name) ? name : null
}

/** An icon that cannot be loaded (an unknown name, an old page after a deployment) draws nothing instead of failing the page. */
async function loadIcon(name: string): Promise<{ default: ComponentType<LucideProps> }> {
    const icon = await load(name).then(
        (file) => file.default,
        () => null,
    )

    if (icon === null) {
        warn(`The icon [${name}] is unknown.`)

        return { default: () => null }
    }

    return { default: createLucideIcon(icon) }
}

/** The component of a Lucide icon, which waits for its file itself; null for a value that names none. */
export function resolveIcon(icon: string | null | undefined): ComponentType<LucideProps> | null {
    const name = parseIconName(icon)
    if (name === null) {
        return null
    }

    let component = cache.get(name)
    if (!component) {
        const Lazy = lazy(() => loadIcon(name))
        component = (props) => createElement(Suspense, { fallback: null }, createElement(Lazy, props))
        component.displayName = `LucideIcon(${name})`
        cache.set(name, component)
    }

    return component
}
