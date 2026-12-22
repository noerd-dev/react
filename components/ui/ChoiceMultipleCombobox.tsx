import { useState, type FocusEvent, type KeyboardEvent, type Ref } from 'react'
import {
    Combobox,
    ComboboxChip,
    ComboboxChipRemove,
    ComboboxChips,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxItemIndicator,
    ComboboxList,
    ComboboxTrigger,
    createComboboxController,
} from '@ui-sdk/react/combobox'
import { POPUP_ATTRIBUTE } from '../../core/popup'
import { closeWhenFocusLeaves, keepEnterFromSubmitting, type Choice } from '../../core/choice'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { CheckIcon, ChevronDownIcon, ClearIcon } from './ChoiceIcons'

type ClassValue = Parameters<typeof cx>[0]

/** Marks the list as a popup: keys inside it belong to it, never to a page shortcut or the list beneath. */
const popupAttributes = { [POPUP_ATTRIBUTE]: '' }

/** The UI library's half of ChoiceMultiple, loaded lazily; use ChoiceMultiple, not this component. */
/** The `data-*` attributes a caller handed down, for the root. */
function dataAttributes(props: Record<string, unknown>): Record<string, string> {
    return Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith('data-'))) as Record<string, string>
}

export default function ChoiceMultipleCombobox(props: {
    /** The chosen values, strings, in the order chosen. */
    chosen: string[]
    choices: Choice[]
    labelOf: (value: string) => string
    placeholder: string
    disabled: boolean
    id: string | null
    /** The attributes of the input itself. */
    control?: { name?: string | undefined; 'aria-describedby'?: string | undefined; 'aria-required'?: 'true' | undefined; 'aria-invalid'?: 'true' | undefined }
    controlClass?: ClassValue
    onAdd?: (value: string) => void
    onRemove?: (value: string) => void
    /** The root element. */
    ref?: Ref<HTMLDivElement>
    className?: ClassValue
    [attribute: `data-${string}`]: unknown
}) {
    /** What changed between the chosen values and the library's proposal, value by value — in the proposal's order. */
    function change(next: string[] | null): void {
        const proposed = (next ?? []).map((value) => String(value))
        for (const value of props.chosen) {
            if (!proposed.includes(value)) {
                props.onRemove?.(value)
            }
        }
        for (const value of proposed) {
            if (!props.chosen.includes(value)) {
                props.onAdd?.(value)
            }
        }
    }

    const [controller] = useState(() => createComboboxController<string, true>())

    /** The focus left the field, the chips and the list: the list closes. */
    function leave(event: FocusEvent<HTMLDivElement>): void {
        closeWhenFocusLeaves({ currentTarget: event.currentTarget, relatedTarget: event.relatedTarget } as unknown as globalThis.FocusEvent, () => controller.close({ reason: 'focus-out' }))
    }

    return (
        <div
            ref={props.ref}
            className={cx(props.className) || undefined}
            data-noerd-choice="multiple"
            {...dataAttributes(props)}
            onKeyDown={(event: KeyboardEvent) => keepEnterFromSubmitting(event.nativeEvent)}
            onBlur={leave}
        >
            <Combobox multiple controller={controller} value={props.chosen} items={props.choices} itemToLabel={props.labelOf} disabled={props.disabled} autoHighlight="always" onValueChange={change}>
                <ComboboxChips className="block">
                    <div className="mb-2 flex min-h-[2rem] flex-wrap gap-2">
                        {props.chosen.map((value) => (
                            <ComboboxChip
                                key={value}
                                value={value}
                                className="focus-visible:ring-brand-border inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-100 px-2 py-1 text-sm text-zinc-700 outline-none focus-visible:ring-2"
                            >
                                <span>{props.labelOf(value)}</span>
                                {!props.disabled && (
                                    <ComboboxChipRemove
                                        aria-label={__('Remove') + ': ' + props.labelOf(value)}
                                        className="inline-flex size-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-200 hover:text-zinc-600 focus:outline-none"
                                    >
                                        <ClearIcon />
                                    </ComboboxChipRemove>
                                )}
                            </ComboboxChip>
                        ))}
                        {props.chosen.length === 0 && <span className="py-1 text-sm text-zinc-400">{__('No selection')}</span>}
                    </div>
                    {/* Read-only: the chips alone; the disabled field stays for the label to name. */}
                    <div className={props.disabled ? 'sr-only' : 'relative'}>
                        <ComboboxInput id={props.id ?? undefined} placeholder={props.disabled ? undefined : props.placeholder} {...props.control} className={cx(props.controlClass, 'pe-8!')} />
                        <ComboboxTrigger
                            aria-label={__('Show options')}
                            className="absolute inset-y-0 end-0 flex w-8 items-center justify-center text-zinc-500 focus:outline-none disabled:text-zinc-300"
                        >
                            <ChevronDownIcon />
                        </ComboboxTrigger>
                    </div>
                </ComboboxChips>
                <ComboboxContent
                    {...popupAttributes}
                    sideOffset={4}
                    collisionPadding={8}
                    className="group/choice m-0 max-h-[min(18rem,var(--available-height))] w-(--anchor-width) overflow-y-auto overscroll-contain rounded-lg border border-zinc-200 bg-white p-1 text-start text-sm text-zinc-700 shadow-lg outline-none"
                >
                    <ComboboxEmpty className="px-2 py-1.5 text-zinc-500">{__('No results found')}</ComboboxEmpty>
                    <ComboboxList className="outline-none">
                        {(state) =>
                            (state.items as unknown as Choice[]).map((item) => (
                                <ComboboxItem
                                    key={item.value}
                                    value={item.value}
                                    label={item.label}
                                    className="group-data-[modality=keyboard]/choice:data-highlighted:ring-brand-border flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 select-none data-disabled:opacity-50 data-highlighted:bg-zinc-100 data-selected:font-medium group-data-[modality=keyboard]/choice:data-highlighted:ring-1 group-data-[modality=keyboard]/choice:data-highlighted:ring-inset"
                                >
                                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                    <ComboboxItemIndicator className="text-brand-primary shrink-0">
                                        <CheckIcon />
                                    </ComboboxItemIndicator>
                                </ComboboxItem>
                            ))
                        }
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
        </div>
    )
}
