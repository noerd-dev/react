import { useEffect } from 'react'
import { holdUnsaved } from '../core/unsaved'
import { useLatest } from '../runtime/host'
import { useSurface } from './useSurface'

/** Tell that this component holds input that is not saved: leaving the page or closing its modal then asks first. */
export function useUnsaved(unsaved: boolean | (() => boolean)): void {
    const surface = useSurface()
    const latest = useLatest(unsaved)

    useEffect(() => holdUnsaved(surface, () => (typeof latest.current === 'function' ? latest.current() : latest.current)), [surface, latest])
}
