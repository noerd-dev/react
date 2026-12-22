import { useEffect, useState } from 'react'
import { SurfaceProvider, type FrameSurface } from '../hooks/useSurface'
import { useWatched } from '../runtime/host'
import { pages, type AnyComponent } from '../runtime/registry'
import PageErrorBoundary from './PageErrorBoundary'

type Resolved = { name: string; component: AnyComponent } | { name: string; error: unknown }

function Failed({ error }: { error: unknown }): never {
    throw error
}

/** The page of a frame, rendered with the props of its page object. */
export default function FrameView({ surface }: { surface: FrameSurface }) {
    const page = useWatched(() => surface.page)
    const name = page?.component
    const [resolved, setResolved] = useState<Resolved | null>(null)

    useEffect(() => {
        if (!name || name === resolved?.name) {
            return
        }

        let current = true
        const settle = (next: Resolved): void => {
            if (current) {
                setResolved(next)
            }
        }

        pages.resolve(name, surface.page?.props.screen).then(
            (component) => settle({ name, component }),
            (error: unknown) => settle({ name, error }),
        )

        return () => {
            current = false
        }
    }, [name, resolved?.name, surface])

    // Until the page of another kind is resolved, its props are never handed to the component before.
    const shown = resolved?.name === name ? resolved : null

    const drawn = shown !== null
    useEffect(() => {
        if (drawn) {
            surface.drawn = true
        }
    }, [drawn, surface])

    return (
        <SurfaceProvider surface={surface}>
            <PageErrorBoundary resetKey={`${name ?? ''} ${page?.url ?? ''}`}>
                {shown && page ? 'component' in shown ? <shown.component {...page.props} /> : <Failed error={shown.error} /> : null}
            </PageErrorBoundary>
        </SurfaceProvider>
    )
}
