import { Suspense, type SVGAttributes } from 'react'
import { icons } from '../../runtime/registry'
import { warn } from '../../runtime/warn'
import { resolveIcon } from './lucide'

/** An icon by name: a Lucide icon or a component a module registered, which wins. */
export default function Icon({ name, ...attrs }: { name: string | null | undefined } & SVGAttributes<SVGElement>) {
    const Component = !name ? null : icons.has(name) ? (icons.get(name) ?? null) : resolveIcon(name)

    if (!Component) {
        if (name) {
            warn(`The icon [${name}] is unknown.`)
        }

        return null
    }

    return (
        <Suspense fallback={null}>
            <Component {...attrs} aria-hidden="true" data-slot="icon" />
        </Suspense>
    )
}
