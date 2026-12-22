import type { AnyComponent } from '../runtime/registry'
import { setOpener } from '../hooks/useSurface'
import { watchUnsaved } from '../runtime/leaving'
import { anyUnsavedInput, configureModals, onHistoryStep, openModal, resetAfterNavigation, restoreFullscreen, setModalPanel, type ModalOptions } from './store'

export * from './store'
export * from './context'
export { createFocusTrap, type FocusTrap } from '../core/focus-trap'
export { POPUP_ATTRIBUTE, isInsidePopup } from '../core/popup'
export { default as ModalStack } from './components/ModalStack'
export { default as ModalPanel } from './components/ModalPanel'

/** The part of Inertia's router the stack needs. */
export interface ModalRouter {
    on(event: 'navigate', callback: (event: { detail: { type?: string } }) => void): unknown
}

export interface InstallModalOptions extends Partial<ModalOptions> {
    router?: ModalRouter
    panel?: AnyComponent | null
}

let installed = false

/** Install the stack; a visit to another page closes it. */
export function installModals(install: InstallModalOptions = {}): void {
    const { router, panel, ...modalOptions } = install

    configureModals(modalOptions)
    setOpener((url, opener, options) => void openModal(url, opener, options))

    if (panel !== undefined) {
        setModalPanel(panel)
    }

    if (installed || typeof window === 'undefined') {
        return
    }
    installed = true
    restoreFullscreen()
    // Captured, so the stack hears a step through the history before Inertia does.
    window.addEventListener('popstate', onHistoryStep, true)
    watchUnsaved(anyUnsavedInput)

    // A partial reload fires no `navigate`: only a visit to another page closes the stack.
    router?.on('navigate', (event) => {
        if (event.detail.type !== 'initial') {
            resetAfterNavigation(event.detail.type)
        }
    })
}
