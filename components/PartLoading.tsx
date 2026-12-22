import { useEffect } from 'react'
import { useSurface } from '../hooks/useSurface'

/** Stands where the file of a part is still loading: a modal opens once none is left. */
export default function PartLoading() {
    const { awaited } = useSurface()

    useEffect(() => {
        const part = {}
        awaited?.add(part)

        return () => void awaited?.delete(part)
    }, [awaited])

    return null
}
