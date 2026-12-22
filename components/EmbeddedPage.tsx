import { useEffect, useRef, useState } from 'react'
import { createFrameSurface, useSurface } from '../hooks/useSurface'
import { useWatched } from '../runtime/host'
import { __ } from '../runtime/i18n'
import FrameView from './FrameView'
import Spinner from './Spinner'
import { TabStopsContext } from './ui/context'

/** A page inside another page, loaded once it shows and reloaded after a write above it. */
export default function EmbeddedPage({
    url,
    active = true,
    fieldsOnly = false,
    removed,
    className,
}: {
    url: string
    active?: boolean
    fieldsOnly?: boolean
    removed?: () => Promise<void>
    /** Classes of the wrapper. */
    className?: string
}) {
    const parent = useSurface()
    const [surface] = useState(() => createFrameSurface('embed', parent, { fieldsOnly, removed }))
    const shown = useWatched(() => surface.page !== null)
    const failed = useWatched(() => surface.failed !== null)
    const loaded = useRef('')

    useEffect(() => {
        parent.children.add(surface)

        return () => void parent.children.delete(surface)
    }, [parent, surface])

    useEffect(() => {
        if (active && url !== loaded.current) {
            loaded.current = url
            void surface.load(url).then((shown) => {
                // A page that could not be loaded is asked for again when its tab opens again.
                if (!shown && loaded.current === url) {
                    loaded.current = ''
                }
            })
        }
    }, [url, active, surface])

    return (
        <div className={className} data-noerd-embed="">
            {shown ? (
                <TabStopsContext.Provider value="all">
                    <FrameView surface={surface} />
                </TabStopsContext.Provider>
            ) : failed ? (
                <p className="py-6 text-sm text-gray-500">{__('The page could not be loaded.')}</p>
            ) : active ? (
                <Spinner label={__('Loading')} className="flex justify-center py-6" />
            ) : null}
        </div>
    )
}
