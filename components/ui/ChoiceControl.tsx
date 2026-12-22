import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { isEmptyChoice, isSearchableChoice, normalizeChoices, type ChoiceOptionsInput } from '../../core/choice'
import { cx } from '../../runtime/cx'
import { choiceCombobox } from './lazy-popup'
import { useFieldHandover } from './popup-handover'
import { ChevronDownIcon } from './ChoiceIcons'

type ClassValue = Parameters<typeof cx>[0]

/** One choice: a native select for a handful of options, a searchable field for more than SEARCHABLE_FROM. */
export default function ChoiceControl({
    value,
    options = [],
    emptyLabel = null,
    showUnlisted = false,
    placeholder = null,
    disabled = false,
    id = null,
    invalid = false,
    searchable: searchableOverride = null,
    controlClass,
    layoutClass: ownLayoutClass,
    className,
    name,
    'aria-label': label,
    'aria-describedby': describedBy,
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    onChange,
    ...rootAttributes
}: {
    value?: unknown
    options?: ChoiceOptionsInput
    emptyLabel?: string | null
    showUnlisted?: boolean
    /** The hint of the searchable field when the empty choice has no label. */
    placeholder?: string | null
    disabled?: boolean
    id?: string | null
    invalid?: boolean
    searchable?: boolean | null
    controlClass?: ClassValue
    layoutClass?: ClassValue
    className?: ClassValue
    name?: string
    'aria-label'?: string
    'aria-describedby'?: string
    'aria-required'?: 'true'
    'aria-invalid'?: 'true'
    /** Further attributes of the root. */
    [attribute: `data-${string}`]: string | undefined
    onChange?: (value: string) => void
}) {
    const layoutClass = cx(ownLayoutClass, className)
    const control = { name, 'aria-label': label, 'aria-describedby': describedBy, 'aria-required': ariaRequired, 'aria-invalid': invalid ? ('true' as const) : ariaInvalid }

    const { Loaded, standIn, combobox } = useFieldHandover(choiceCombobox)
    // Without the chunk (offline, a stale deployment) the native select still works.
    const failed = useSyncExternalStore(
        choiceCombobox.subscribe,
        () => choiceCombobox.failed,
        () => choiceCombobox.failed,
    )

    const listed = normalizeChoices(options)

    /** The current value when the options lack it (and the caller wants it shown). */
    let unlisted: string | null = null
    if (showUnlisted && !isEmptyChoice(value)) {
        const current = String(value)
        unlisted = listed.some((choice) => choice.value === current) ? null : current
    }

    const choices = unlisted === null ? listed : [{ value: unlisted, label: unlisted }, ...listed]

    const searchable = isSearchableChoice(listed, searchableOverride) && !failed

    useEffect(() => {
        if (searchable) {
            void choiceCombobox.load()
        }
    }, [searchable])

    /** What the stand-in shows: the label of the current value, as the searchable field will. */
    const currentLabel = isEmptyChoice(value) ? '' : (choices.find((choice) => choice.value === String(value))?.label ?? '')

    const select = useRef<HTMLSelectElement | null>(null)

    /** The native select's binding: 5 matches "5", a value the options lack selects none, and it writes only on a change. */
    useLayoutEffect(() => {
        if (!select.current) {
            return
        }
        const target = value == null ? null : String(value)
        select.current.selectedIndex = Array.from(select.current.options).findIndex((option) => option.value === target)
    })

    if (searchable && Loaded) {
        return (
            <Loaded
                ref={combobox}
                value={value}
                choices={choices}
                emptyLabel={emptyLabel}
                placeholder={placeholder}
                disabled={disabled}
                id={id}
                control={control}
                controlClass={controlClass}
                layoutClass={layoutClass}
                {...rootAttributes}
                onChange={(next: string) => onChange?.(next)}
            />
        )
    }

    if (searchable) {
        return (
            <div className={cx('relative', layoutClass)} data-noerd-choice="loading" {...rootAttributes}>
                <input
                    ref={standIn}
                    id={id ?? undefined}
                    type="text"
                    readOnly
                    value={currentLabel}
                    placeholder={emptyLabel || placeholder || undefined}
                    disabled={disabled}
                    {...control}
                    className={cx(controlClass, 'w-full truncate', emptyLabel !== null ? 'pe-14!' : 'pe-8!')}
                />
                <span className="pointer-events-none absolute inset-y-0 end-0 flex w-8 items-center justify-center text-zinc-500" aria-hidden="true">
                    <ChevronDownIcon />
                </span>
            </div>
        )
    }

    return (
        <select
            ref={select}
            id={id ?? undefined}
            disabled={disabled}
            {...control}
            className={cx(controlClass, layoutClass)}
            data-noerd-choice="native"
            {...rootAttributes}
            onChange={(event) => onChange?.(String(event.currentTarget.value ?? ''))}
        >
            {emptyLabel !== null && <option value="">{emptyLabel}</option>}
            {unlisted !== null && <option value={unlisted}>{unlisted}</option>}
            {listed.map((choice) => (
                <option key={choice.value} value={choice.value}>
                    {choice.label}
                </option>
            ))}
        </select>
    )
}
