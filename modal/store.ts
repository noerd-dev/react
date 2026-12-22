import { createModalStack } from '../core/modal-stack'
import type { AnyComponent } from '../runtime/registry'
import { createFrameSurface } from '../hooks/useSurface'
import { ask } from '../runtime/confirm'
import { flash } from '../runtime/flash'
import { reactivity } from '../core/reactivity'

export type { ModalEntry, ModalOptions } from '../core/modal-stack'

/** The modal stack of the browser page. */
export const {
    modals,
    modalFullscreen,
    modalLoading,
    configureModals,
    modalOptions,
    showModalLoading,
    hideModalLoading,
    measurePreModalScrollbarWidth,
    openModal,
    modalUrlsInAddress,
    restoreModalsFromAddress,
    onHistoryStep,
    closeModal,
    dismissModal,
    anyUnsavedInput,
    closeTopModal,
    resizeTopModal,
    isNarrowModal,
    isRightModal,
    topModal,
    isTopModal,
    modalDepth,
    toggleFullscreen,
    restoreFullscreen,
    resetAfterNavigation,
    resetForTests,
} = createModalStack({ createFrameSurface: (...frame) => createFrameSurface(...frame), flash: (...message) => flash(...message), ask })

/** A customised panel replaces ModalPanel for every modal and keeps its contract: the `modal` prop, `children` and ModalContext. */
export const modalPanel = reactivity.cell<AnyComponent | null>(null)

export function setModalPanel(panel: AnyComponent | null): void {
    modalPanel.value = panel
}
