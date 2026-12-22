import { useEffect, useRef, useState, type ReactNode } from 'react'
import { popoverPopup, PopupStandIn, type PopupTrigger } from './lazy-popup'
import { usePopupHandover } from './popup-handover'

/** A panel of the caller's own content beside a trigger; bind the `trigger`'s `props` to the element that opens it. */
export default function Popover({
    open,
    onOpenChange,
    align = 'left',
    side = 'bottom',
    width = 'w-56',
    panelClass = null,
    wrapperClass = 'relative inline-block text-left',
    initialFocus = 'auto',
    trigger,
    children,
}: {
    /** Whether it is open; leave it out to let the popover keep its own state. */
    open?: boolean | undefined
    onOpenChange?: (open: boolean) => void
    /** `left`: the panel lines up with the trigger's start; `right`: with its end; `center`. */
    align?: 'left' | 'right' | 'center' | string
    /** The side of the trigger the panel opens on; it flips when there is no room. */
    side?: 'bottom' | 'top' | 'left' | 'right'
    /** The width class of the panel. */
    width?: string
    /** Further classes of the panel — its padding among them. */
    panelClass?: string | null
    wrapperClass?: string
    /** Where the focus goes on opening: `auto` (the first control), `content`, `none` or a CSS selector inside the panel. */
    initialFocus?: string
    trigger?: PopupTrigger
    children?: ReactNode | ((scope: { close: () => void }) => ReactNode)
}) {
    const [ownOpen, setOwnOpen] = useState(false)
    const isOpen = open ?? ownOpen
    const isOpenRef = useRef(isOpen)
    isOpenRef.current = isOpen
    const onOpenChangeRef = useRef(onOpenChange)
    onOpenChangeRef.current = onOpenChange

    const { Loaded, root, standInProps } = usePopupHandover(popoverPopup, 'dialog', 'popover-trigger', () => setOpen(true))

    function setOpen(value: boolean): void {
        if (value === isOpenRef.current) {
            return
        }
        isOpenRef.current = value
        setOwnOpen(value)
        onOpenChangeRef.current?.(value)
    }

    function close(): void {
        setOpen(false)
    }

    /** Opened by the caller (`open`) before the half arrived: load it now. */
    useEffect(() => {
        if (isOpen && !popoverPopup.component) {
            void popoverPopup.load()
        }
    }, [isOpen])

    const renderTrigger: PopupTrigger = (scope) => trigger?.(scope) ?? null

    return (
        <div ref={root} data-noerd-popover="" className={wrapperClass}>
            {Loaded ? (
                <Loaded open={isOpen} onOpenChange={setOpen} align={align} side={side} width={width} panelClass={panelClass} initialFocus={initialFocus} trigger={renderTrigger}>
                    {typeof children === 'function' ? children({ close }) : children}
                </Loaded>
            ) : (
                <PopupStandIn triggerProps={standInProps} trigger={renderTrigger} />
            )}
        </div>
    )
}
