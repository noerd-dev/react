import type { ReactElement, ReactNode } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover'
import { POPUP_ATTRIBUTE } from '../../core/popup'
import { cx } from '../../runtime/cx'
import type { PopupTrigger } from './lazy-popup'

/** Marks the panel as a popup: keys inside it belong to it, never to a page shortcut or the list beneath. */
const popupAttributes = { [POPUP_ATTRIBUTE]: '' }

/** The UI library's half of Popover, loaded lazily; use Popover, not this component. */
export default function PopoverPopup(props: {
    open: boolean
    onOpenChange?: (open: boolean) => void
    align: string
    side: 'bottom' | 'top' | 'left' | 'right'
    width: string
    panelClass?: string | null
    initialFocus: string
    trigger?: PopupTrigger
    children?: ReactNode
}) {
    /** `left` lines the panel up with the trigger's start, `right` with its end. */
    const contentAlign = props.align === 'right' ? 'end' : props.align === 'center' ? 'center' : 'start'

    return (
        <Popover open={props.open} modal={false} onOpenChange={(value: boolean) => props.onOpenChange?.(value)}>
            <PopoverTrigger render={(triggerProps, state) => (props.trigger?.({ open: state.open, props: triggerProps }) ?? <></>) as ReactElement} />
            <PopoverContent
                {...popupAttributes}
                side={props.side}
                align={contentAlign}
                sideOffset={4}
                collisionPadding={8}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                initialFocus={props.initialFocus as any}
                className={cx(
                    'm-0 max-h-(--available-height) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-md border-0 bg-white text-start text-sm font-normal tracking-normal whitespace-normal normal-case shadow-lg ring-1 ring-black/5 outline-hidden',
                    'transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none',
                    props.width,
                    props.panelClass ?? 'p-0',
                )}
            >
                {props.children}
            </PopoverContent>
        </Popover>
    )
}
