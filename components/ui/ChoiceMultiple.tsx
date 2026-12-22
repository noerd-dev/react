import { useEffect } from 'react'
import { normalizeChoices, type ChoiceOptionsInput } from '../../core/choice'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { choiceMultipleCombobox } from './lazy-popup'
import { useFieldHandover } from './popup-handover'

type ClassValue = Parameters<typeof cx>[0]

/** A choice of several options as chips; it calls `onAdd` and `onRemove`, the caller changes its value. */
export default function ChoiceMultiple({
    value,
    options = [],
    placeholder = null,
    disabled = false,
    id = null,
    invalid = false,
    controlClass,
    className,
    name,
    'aria-describedby': describedBy,
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    onAdd,
    onRemove,
    ...rootAttributes
}: {
    /** The chosen values, in the order they were chosen; anything but a list is no choice. */
    value?: unknown
    options?: ChoiceOptionsInput
    placeholder?: string | null
    disabled?: boolean
    id?: string | null
    invalid?: boolean
    /** The classes of the search field. */
    controlClass?: ClassValue
    onAdd?: (value: string) => void
    onRemove?: (value: string) => void
    className?: ClassValue
    name?: string
    'aria-describedby'?: string
    'aria-required'?: 'true'
    'aria-invalid'?: 'true'
    /** Further attributes of the root. */
    [attribute: `data-${string}`]: string | undefined
}) {
    const { Loaded, standIn, combobox } = useFieldHandover(choiceMultipleCombobox)

    useEffect(() => void choiceMultipleCombobox.load(), [])

    const choices = normalizeChoices(options)
    const control = { name, 'aria-describedby': describedBy, 'aria-required': ariaRequired, 'aria-invalid': invalid ? ('true' as const) : ariaInvalid }

    /** The chosen values as the list compares them: strings, each once, in the order chosen. */
    const chosen: string[] = Array.isArray(value) ? [...new Set(value.map((entry) => String(entry)))] : []

    /** The text of a chip: the option's label, else the value itself — a chip never shows empty. */
    function labelOf(entry: string): string {
        return choices.find((choice) => choice.value === entry)?.label ?? entry
    }

    /** The chunk failed to load (offline, a stale deployment): the next sign of interest tries again. */
    function retry(): void {
        if (!choiceMultipleCombobox.component) {
            void choiceMultipleCombobox.load()
        }
    }

    if (Loaded) {
        return (
            <Loaded
                ref={combobox}
                chosen={chosen}
                choices={choices}
                labelOf={labelOf}
                placeholder={placeholder ?? __('Search and add…')}
                disabled={disabled}
                id={id}
                control={control}
                controlClass={controlClass}
                className={className}
                {...rootAttributes}
                onAdd={(entry: string) => onAdd?.(entry)}
                onRemove={(entry: string) => onRemove?.(entry)}
            />
        )
    }

    return (
        <div className={cx(className) || undefined} data-noerd-choice="loading" {...rootAttributes}>
            <div className="mb-2 flex min-h-[2rem] flex-wrap gap-2">
                {chosen.map((entry) => (
                    <span key={entry} className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-100 px-2 py-1 text-sm text-zinc-700">
                        {labelOf(entry)}
                    </span>
                ))}
                {chosen.length === 0 && <span className="py-1 text-sm text-zinc-400">{__('No selection')}</span>}
            </div>
            <input
                ref={standIn}
                id={id ?? undefined}
                type="text"
                readOnly
                disabled={disabled}
                placeholder={disabled ? undefined : (placeholder ?? __('Search and add…'))}
                {...control}
                className={cx(controlClass, disabled ? 'sr-only' : '')}
                onFocus={retry}
                onPointerEnter={retry}
            />
        </div>
    )
}
