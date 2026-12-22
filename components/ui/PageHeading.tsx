import type { ReactNode } from 'react'
import { useSurface } from '../../hooks/useSurface'

/** The title of a page as its heading: an embedded page stands one level below the page around it. */
export default function PageHeading({ id, className = 'contents', children }: { id?: string | undefined; className?: string; children?: ReactNode }) {
    const Level = useSurface().kind === 'embed' ? 'h2' : 'h1'

    return (
        <Level id={id} className={className}>
            {children}
        </Level>
    )
}
