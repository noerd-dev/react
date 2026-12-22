import { useState, type FocusEvent, type KeyboardEvent, type Ref } from 'react'
import {
    Combobox,
    ComboboxClear,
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
import { closeWhenFocusLeaves, isEmptyChoice, keepEnterFromSubmitting, type Choice } from '../../core/choice'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { CheckIcon, ChevronDownIcon, ClearIcon } from './ChoiceIcons'

type ClassValue = Parameters<typeof cx>[0]

/** Marks the list as a popup: keys inside it belong to it, never to a page shortcut or the list beneath. */
const popupAttributes = { [POPUP_ATTRIBUTE]: '' }

/** The searchable half of ChoiceControl; it writes only when a person chooses or clears. Use ChoiceControl. */
export default function ChoiceCombobox({
    value: modelValue,
    choices,
    emptyLabel = null,
    placeholder = null,
    disabled = false,
    id = null,
    control,
    controlClass,
    layoutClass,
    onChange,
    ref,
    ...rootAttributes
}: {
    value?: unknown
    /** Every option to offer, the current unlisted value included; a row with value '' is the empty choice and is not listed. */
    choices: Choice[]
    emptyLabel?: string | null
    placeholder?: string | null
    disabled?: boolean
    id?: string | null
    /** The attributes of the input itself. */
    control?: { name?: string | undefined; 'aria-describedby'?: string | undefined; 'aria-required'?: 'true' | undefined; 'aria-invalid'?: 'true' | undefined }
    controlClass?: ClassValue
    layoutClass?: ClassValue
    onChange?: (value: string) => void
    /** The root element. */
    ref?: Ref<HTMLDivElement>
    [attribute: `data-${string}`]: string | undefined
}) {
    const items = choices.filter((choice) => choice.value !== '')

    /** The model as the Combobox sees it: a listed value as a string — compared like the native select, 5 matches "5" — otherwise nothing. */
    const current = isEmptyChoice(modelValue) ? null : String(modelValue)
    const value = current !== null && items.some((item) => item.value === current) ? current : null

    const clearable = emptyLabel !== null
    const inputPlaceholder = emptyLabel || placeholder || undefined

    function change(next: string | null, details: { cancel: () => void }): void {
        if (next === null && !clearable) {
            details.cancel()

            return
        }

        const chosen = next === null ? '' : String(next)
        if (chosen !== (value ?? '')) {
            onChange?.(chosen)
        }
    }

    const [controller] = useState(() => createComboboxController())

    /** The focus left the field and its list: the list closes, the text shows the chosen label again. */
    function leave(event: FocusEvent<HTMLDivElement>): void {
        closeWhenFocusLeaves({ currentTarget: event.currentTarget, relatedTarget: event.relatedTarget } as unknown as globalThis.FocusEvent, () => controller.close({ reason: 'focus-out' }))
    }

    return (
        <div
            ref={ref}
            className={cx('relative', layoutClass)}
            data-noerd-choice="searchable"
            {...rootAttributes}
            onKeyDown={(event: KeyboardEvent) => keepEnterFromSubmitting(event.nativeEvent)}
            onBlur={leave}
        >
            <Combobox controller={controller} value={value} items={items} disabled={disabled} autoHighlight="always" onValueChange={change}>
                <ComboboxInput id={id ?? undefined} placeholder={inputPlaceholder} {...control} className={cx(controlClass, 'w-full truncate', clearable ? 'pe-14!' : 'pe-8!')} />
                {clearable && (
                    <ComboboxClear
                        tabIndex={-1}
                        aria-label={__('Clear selection')}
                        className="absolute inset-y-0 end-7 my-auto flex size-5 items-center justify-center rounded text-zinc-400 hover:text-zinc-600 focus:outline-none"
                    >
                        <ClearIcon />
                    </ComboboxClear>
                )}
                <ComboboxTrigger aria-label={__('Show options')} className="absolute inset-y-0 end-0 flex w-8 items-center justify-center text-zinc-500 focus:outline-none disabled:text-zinc-300">
                    <ChevronDownIcon />
                </ComboboxTrigger>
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
