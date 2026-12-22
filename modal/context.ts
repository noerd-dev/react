import { createContext, useContext } from 'react'

/** What a modal's content may know about the panel around it. */
export interface ModalContextValue {
    isModal: boolean
    isRight: boolean
    modalControlsClass: string
    modalTitleId: string
    modalFullscreen: boolean
    modalKey: string
}

export const ModalContext = createContext<ModalContextValue | null>(null)

export function useModalContext(): ModalContextValue | null {
    return useContext(ModalContext)
}
