import { useImperativeHandle, useState, type ReactElement, type ReactNode, type Ref } from 'react'
import { createMenuController, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@ui-sdk/react/menu'
import { POPUP_ATTRIBUTE } from '../../core/popup'
import { cx } from '../../runtime/cx'
import { ActionMenuPartsContext, type ActionMenuParts } from './context'
import type { OpenIntent, PopupTrigger } from './lazy-popup'

export interface ActionMenuPopupHandle {
    /** Opens the menu as a press on the trigger would: the keyboard focuses the first entry, a pointer the menu. */
    openFor(intent: OpenIntent): void
}

const parts: ActionMenuParts = { MenuItem, MenuSeparator }

/** Marks the menu as a popup: keys inside it belong to it, never to a page shortcut or the list beneath. */
const popupAttributes = { [POPUP_ATTRIBUTE]: '' }

/** The UI library's half of ActionMenu, loaded lazily; use ActionMenu, not this component. */
export default function ActionMenuPopup(props: {
    open: boolean
    onOpenChange?: (open: boolean) => void
    align: string
    width: string
    trigger: PopupTrigger
    children?: ReactNode
    ref?: Ref<ActionMenuPopupHandle>
}) {
    const [controller] = useState(() => createMenuController())

    /** `left` lines the menu up with the trigger's start, `right` with its end. */
    const contentAlign = props.align === 'left' ? 'start' : props.align === 'center' ? 'center' : 'end'

    useImperativeHandle(
        props.ref,
        () => ({
            openFor(intent: OpenIntent): void {
                void controller.open({ focus: intent === 'keyboard' ? 'first' : 'popup' })
            },
        }),
        [controller],
    )

    return (
        <ActionMenuPartsContext value={parts}>
            <Menu open={props.open} modal={false} controller={controller} onOpenChange={(value: boolean) => props.onOpenChange?.(value)}>
                <MenuTrigger render={(triggerProps, state) => (props.trigger({ open: state.open, props: triggerProps }) ?? <></>) as ReactElement} />
                <MenuContent
                    {...popupAttributes}
                    align={contentAlign}
                    sideOffset={8}
                    collisionPadding={8}
                    className={cx(
                        'm-0 max-h-(--available-height) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-md border-0 bg-white px-0 py-1 text-start shadow-lg ring-1 ring-black/5 outline-hidden',
                        'transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none',
                        props.width,
                    )}
                >
                    {props.children}
                </MenuContent>
            </Menu>
        </ActionMenuPartsContext>
    )
}
