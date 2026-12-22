import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import FrameView from '../../components/FrameView'
import Spinner from '../../components/Spinner'
import { useSurface } from '../../hooks/useSurface'
import { useView, useWatched } from '../../runtime/host'
import { closeTopModal, measurePreModalScrollbarWidth, modalLoading, modalOptions, modalPanel, modals, restoreModalsFromAddress } from '../store'
import ConfirmDialog from './ConfirmDialog'
import ModalPanel from './ModalPanel'

/** The modal stack: the loading overlay and one panel per open modal. */
export default function ModalStack() {
    const shown = useView(modals)
    const loading = useWatched(() => modalLoading.value)
    const Panel = useWatched(() => modalPanel.value) ?? ModalPanel
    const __ = (key: string) => modalOptions().translate(key)
    const surface = useSurface()

    useEffect(() => {
        /** Escape closes the top modal unless an element handled the key; on window, so the library's document listeners speak first. */
        const onKeydown = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape' || event.defaultPrevented || modals.length === 0) {
                return
            }

            event.preventDefault()
            closeTopModal()
        }

        window.addEventListener('keydown', onKeydown)
        window.addEventListener('resize', measurePreModalScrollbarWidth)
        window.addEventListener('scroll', measurePreModalScrollbarWidth, { passive: true })
        measurePreModalScrollbarWidth()
        void restoreModalsFromAddress(surface)

        return () => {
            window.removeEventListener('keydown', onKeydown)
            window.removeEventListener('resize', measurePreModalScrollbarWidth)
            window.removeEventListener('scroll', measurePreModalScrollbarWidth)
        }
    }, [surface])

    return (
        <div aria-busy={loading ? 'true' : 'false'}>
            {loading && <Spinner label={__('Loading')} className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center" />}

            {typeof document !== 'undefined' &&
                createPortal(
                    shown.map((modal) => (
                        <div key={modal.key} data-noerd-layer="">
                            <Panel modal={modal}>
                                <FrameView surface={modal.surface} />
                            </Panel>
                        </div>
                    )),
                    document.body,
                )}

            <ConfirmDialog />
        </div>
    )
}
