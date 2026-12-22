import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxList, ComboboxTrigger } from '@ui-sdk/react/combobox'
import { isInsidePopup, POPUP_ATTRIBUTE } from '../../core/popup'
import type { Choice } from '../../core/choice'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import type { PopupTrigger } from './lazy-popup'
import { CheckIcon } from './ChoiceIcons'

/** Marks the popup: keys inside it belong to it, never to a page shortcut or the list beneath. */
const popupAttributes = { [POPUP_ATTRIBUTE]: '' }

const itemClasses =
    'flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2 text-left text-sm font-normal text-gray-700 select-none data-highlighted:bg-gray-50 data-selected:font-semibold data-selected:text-gray-900'

/** The UI library's half of ChoiceMenu, loaded lazily; use ChoiceMenu, not this component. */
export default function ChoiceMenuPopup(props: {
    open: boolean
    onOpenChange?: (open: boolean) => void
    onChoose?: (value: string) => void
    choices: Choice[]
    selected: string | null
    searchLabel: string
    placeholder: string | null
    align: string
    width: string
    /** The trigger element (the wrapper around it is ChoiceMenu's). */
    triggerElement: () => HTMLElement | null
    trigger?: PopupTrigger
    choice?: ((scope: { choice: Choice; selected: boolean }) => ReactNode) | undefined
    footer?: ((scope: { close: () => void }) => ReactNode) | undefined
}) {
    const [query, setQuery] = useState('')
    const latest = useRef(props)
    latest.current = props

    /** The current choice as the Combobox compares it: a listed value, otherwise none. */
    const value = props.selected !== null && props.choices.some((choice) => choice.value === props.selected) ? props.selected : null

    const contentAlign = props.align === 'left' ? 'start' : props.align === 'center' ? 'center' : 'end'

    /** The popup lines up with the trigger (the search field it holds is no anchor). */
    const [anchor] = useState(() => ({ getBoundingClientRect: (): DOMRect => latest.current.triggerElement()?.getBoundingClientRect() ?? new DOMRect() }))

    function change(next: string | null, details: { cancel: () => void }): void {
        // The value is the caller's: report the choice, keep the value as it is.
        details.cancel()
        if (next !== null) {
            props.onChoose?.(String(next))
        }
        props.onOpenChange?.(false)
    }

    function openChange(open: boolean): void {
        if (open) {
            setQuery('')
        }
        props.onOpenChange?.(open)
    }

    /** Where Tab past the footer sent the focus: it stays there once the popup has closed. */
    const leftTo = useRef<HTMLElement | null>(null)

    /** Closed: the focus goes back to the trigger — unless the person put it somewhere else (an outside press on a field, Tab past the footer). */
    function closed(open: boolean): void {
        if (open) {
            return
        }
        const target = leftTo.current
        leftTo.current = null
        if (target?.isConnected) {
            // After the library has handed the focus back to the trigger.
            setTimeout(() => target.focus({ preventScroll: true }))
            return
        }
        const active = document.activeElement
        if (active === null || active === document.body || !active.isConnected || isInsidePopup(active)) {
            latest.current.triggerElement()?.focus({ preventScroll: true })
        }
    }

    const footer = useRef<HTMLDivElement | null>(null)

    /** Tab in the search field moves on to the footer, which the library would leave out of reach by closing. */
    function tabToFooter(event: KeyboardEvent<HTMLDivElement>): void {
        if (event.key !== 'Tab' || event.shiftKey || event.defaultPrevented || !(event.target as Element | null)?.matches?.('[data-slot="combobox-input"]')) {
            return
        }

        const first = footer.current?.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
        if (first) {
            event.preventDefault()
            first.focus()
        }
    }

    /** The focus left the popup from the footer (Tab past its last link): close, as the field does. */
    function leave(event: FocusEvent<HTMLDivElement>): void {
        const next = event.relatedTarget as Node | null
        if (props.open && next !== null && !event.currentTarget.contains(next) && !(event.target as Element).matches('[data-slot="combobox-input"]')) {
            leftTo.current = next instanceof HTMLElement ? next : null
            props.onOpenChange?.(false)
        }
    }

    function close(): void {
        props.onOpenChange?.(false)
    }

    return (
        <Combobox
            open={props.open}
            value={value}
            items={props.choices}
            query={query}
            autoHighlight="always"
            onQueryChange={(next: string) => setQuery(next)}
            onOpenChange={openChange}
            onOpenChangeComplete={closed}
            onValueChange={change}
        >
            <ComboboxTrigger render={(triggerProps, state) => (props.trigger?.({ open: state.open, props: triggerProps }) ?? <></>) as ReactElement} />
            <ComboboxContent
                {...popupAttributes}
                anchor={anchor}
                align={contentAlign}
                sideOffset={8}
                collisionPadding={8}
                onKeyDownCapture={tabToFooter}
                onBlur={leave}
                className={cx(
                    'm-0 flex max-h-(--available-height) flex-col overflow-hidden rounded-md border-0 bg-white px-0 py-1 text-start shadow-lg ring-1 ring-black/5 outline-hidden',
                    'transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none',
                    props.width,
                )}
            >
                <div className="border-b border-gray-100 px-2 pt-1 pb-2">
                    <ComboboxInput
                        autoFocus
                        type="search"
                        aria-label={props.searchLabel}
                        placeholder={props.placeholder ?? undefined}
                        className="block w-full rounded-md border-0 px-2.5 py-1.5 text-sm text-gray-900 ring-1 ring-gray-300 ring-inset placeholder:text-gray-400 focus:ring-2 focus:ring-gray-400 focus:ring-inset"
                    />
                </div>
                {/* The choices scroll inside the popup, so a long list never runs off the screen. */}
                <div className="max-h-[min(24rem,60vh)] min-h-0 overflow-y-auto overscroll-contain">
                    <ComboboxEmpty className="px-4 py-2 text-sm text-gray-500">{__('No results found')}</ComboboxEmpty>
                    <ComboboxList className="outline-none">
                        {(state) =>
                            (state.items as unknown as Choice[]).map((choice) => (
                                <ComboboxItem key={choice.value} value={choice.value} label={choice.label} className={itemClasses}>
                                    {props.choice ? props.choice({ choice, selected: choice.value === value }) : <span className="truncate">{choice.label}</span>}
                                    <ComboboxItemIndicator className="shrink-0 text-gray-500">
                                        <CheckIcon />
                                    </ComboboxItemIndicator>
                                </ComboboxItem>
                            ))
                        }
                    </ComboboxList>
                </div>
                <div ref={footer}>{props.footer?.({ close })}</div>
            </ComboboxContent>
        </Combobox>
    )
}
