import { useRef, useState, type ReactNode } from 'react'
import { ActionMenuContext } from './context'
import type { ActionMenuPopupHandle } from './ActionMenuPopup'
import { actionMenuPopup, PopupStandIn, type PopupTrigger } from './lazy-popup'
import { usePopupHandover } from './popup-handover'

/** A dropdown menu of actions; bind the `trigger`'s `props` to the element that opens it. */
export default function ActionMenu({
    align = 'right',
    width = 'w-56',
    wrapperClass = 'relative inline-block text-left',
    trigger,
    children,
}: {
    /** `left`: the menu lines up with the trigger's start; `right`: with its end. */
    align?: 'left' | 'right' | string
    /** The width class of the menu. */
    width?: string
    wrapperClass?: string
    trigger: PopupTrigger
    children?: ReactNode | ((scope: { open: boolean; close: () => void }) => ReactNode)
}) {
    const [open, setOpen] = useState(false)
    const popup = useRef<ActionMenuPopupHandle | null>(null)

    const { Loaded, root, standInProps } = usePopupHandover(actionMenuPopup, 'menu', 'menu-trigger', (intent) => popup.current?.openFor(intent))

    function close(): void {
        setOpen(false)
    }

    const content = typeof children === 'function' ? children({ open, close }) : children

    return (
        <ActionMenuContext value={{ close }}>
            <div ref={root} data-noerd-action-menu="" className={wrapperClass}>
                {Loaded ? (
                    <Loaded ref={popup} open={open} onOpenChange={setOpen} align={align} width={width} trigger={trigger}>
                        {content}
                    </Loaded>
                ) : (
                    <PopupStandIn triggerProps={standInProps} trigger={trigger} />
                )}
            </div>
        </ActionMenuContext>
    )
}
