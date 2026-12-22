import { useEffect, useRef, useState, type ComponentType, type RefObject } from 'react'
import { loadWhenIdle, standInTriggerProps, useLoadedPopup, type LazyPopup, type OpenIntent } from './lazy-popup'

/** Runs once when the library's half arrives, with whether the focus stood on the stand-in just before. */
function useArrival<P>(popup: LazyPopup<P>, stoodInFocus: () => boolean, arrived: (focused: boolean) => void): ComponentType<P> | null {
    const Loaded = useLoadedPopup(popup)
    const focused = useRef(false)
    const latest = useRef({ stoodInFocus, arrived })
    latest.current = { stoodInFocus, arrived }

    useEffect(() => popup.subscribe(() => void (focused.current = latest.current.stoodInFocus())), [popup])

    useEffect(() => {
        if (Loaded) {
            latest.current.arrived(focused.current)
            focused.current = false
        }
    }, [Loaded])

    return Loaded
}

/** A popup behind a trigger: the focus stays on the trigger, and an opening asked for meanwhile happens then. */
export function usePopupHandover<P>(popup: LazyPopup<P>, haspopup: 'menu' | 'listbox' | 'dialog', triggerSlot: string, openFor: (intent: OpenIntent) => void) {
    const root = useRef<HTMLDivElement | null>(null)
    const pending = useRef<OpenIntent | null>(null)

    function request(intent: OpenIntent | null): void {
        pending.current = intent ?? pending.current
        void popup.load()
    }

    function triggerElement(): HTMLElement | null {
        return root.current?.querySelector<HTMLElement>(`[data-slot="${triggerSlot}"]`) ?? null
    }

    const Loaded = useArrival(
        popup,
        () => !!root.current && root.current.contains(document.activeElement),
        (focused) => {
            const intent = pending.current
            pending.current = null

            if (focused || intent !== null) {
                triggerElement()?.focus({ preventScroll: true })
            }
            if (intent !== null) {
                openFor(intent)
            }
        },
    )

    useEffect(() => loadWhenIdle(popup), [popup])

    const [standInProps] = useState(() => standInTriggerProps(haspopup, request))

    return { Loaded, root, triggerElement, standInProps }
}

/** A field that stands in for a searchable one: a person who focused it keeps the focus in the real field. */
export function useFieldHandover<P>(popup: LazyPopup<P>): { Loaded: ComponentType<P> | null; standIn: RefObject<HTMLInputElement | null>; combobox: RefObject<HTMLDivElement | null> } {
    const standIn = useRef<HTMLInputElement | null>(null)
    const combobox = useRef<HTMLDivElement | null>(null)

    const Loaded = useArrival(
        popup,
        () => !!standIn.current && document.activeElement === standIn.current,
        (focused) => {
            if (focused) {
                combobox.current?.querySelector<HTMLInputElement>('[data-slot="combobox-input"]')?.focus()
            }
        },
    )

    return { Loaded, standIn, combobox }
}
