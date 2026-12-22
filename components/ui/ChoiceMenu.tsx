import { useState, type ReactNode } from 'react'
import type { Choice } from '../../core/choice'
import { choiceMenuPopup, PopupStandIn, type PopupTrigger } from './lazy-popup'
import { usePopupHandover } from './popup-handover'

/** A trigger that opens a searchable list of choices; choosing only calls `onChoose`. */
export default function ChoiceMenu({
    choices,
    selected = null,
    searchLabel,
    placeholder = null,
    align = 'left',
    width = 'w-56',
    wrapperClass = 'relative inline-block text-left',
    onChoose,
    trigger,
    choice,
    footer,
}: {
    choices: Choice[]
    selected?: string | null
    /** The accessible name of the search field. */
    searchLabel: string
    placeholder?: string | null
    /** `left`: the popup lines up with the trigger's start; `right`: with its end. */
    align?: 'left' | 'right' | string
    /** The width class of the popup. */
    width?: string
    wrapperClass?: string
    onChoose?: (value: string) => void
    trigger?: PopupTrigger
    choice?: (scope: { choice: Choice; selected: boolean }) => ReactNode
    footer?: (scope: { close: () => void }) => ReactNode
}) {
    const [open, setOpen] = useState(false)

    const { Loaded, root, triggerElement, standInProps } = usePopupHandover(choiceMenuPopup, 'listbox', 'combobox-trigger', () => setOpen(true))

    const renderTrigger: PopupTrigger = (scope) => trigger?.(scope) ?? null

    return (
        <div ref={root} data-noerd-choice-menu="" className={wrapperClass}>
            {Loaded ? (
                <Loaded
                    open={open}
                    onOpenChange={setOpen}
                    onChoose={(value: string) => onChoose?.(value)}
                    choices={choices}
                    selected={selected}
                    searchLabel={searchLabel}
                    placeholder={placeholder}
                    align={align}
                    width={width}
                    triggerElement={triggerElement}
                    trigger={renderTrigger}
                    choice={choice}
                    footer={footer}
                />
            ) : (
                <PopupStandIn triggerProps={standInProps} trigger={renderTrigger} />
            )}
        </div>
    )
}
