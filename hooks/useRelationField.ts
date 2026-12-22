import { useState, type KeyboardEvent } from 'react'
import { normalizeId, pickedTitle } from '../core/form-values'
import type { NamedRelation } from '../core/requests'
import type { FieldConfig } from '../core/types/detail'
import { __ } from '../runtime/i18n'
import { useField, type FieldBinding, type FieldControl } from './useDetailForm'
import { useSurface } from './useSurface'
import type { ServerValues } from '../core/types/values'

/** What the server resolved for a relation field (`RelationFieldRegistryService` of noerd/framework). */
export interface RelationData {
    /** The stored related record: its title and fields are shown for this id only. */
    id?: string | number | null
    title: string
    /** The fields of the related record the element shows besides its title (`recordFields`). */
    record?: ServerValues | null
    /** Which fields of the related record an element shows besides its title (an address card). */
    recordFields?: string[]
    /** The field of a picked row that titles it. */
    titleField: string | null
    /** The list to pick from, null while the form lacks what the list is scoped by. */
    pickerUrl: string | null
    /** The form of the related record, `:id` standing for its id. */
    detailUrl: string | null
    /** The form of a new related record. */
    createUrl: string | null
}

export interface RelationFieldState {
    fieldName: string
    required: boolean
    helpText: string | null
    displayTitle: string
    readonly: boolean
    errorMessages: string[]
}

export interface RelationField extends Omit<FieldBinding, 'label'> {
    relation: RelationData | null
    state: RelationFieldState
    hasValue: boolean
    displayTitle: string
    label: string
    openPicker(): void
    openDetail(): void
    onInputClick(): void
    /** The attributes of the read-only input that shows the title: a click or Enter opens the record or the list, Backspace empties it. */
    inputProps: FieldControl & { type: 'text'; readOnly: true; 'aria-haspopup'?: 'dialog' | undefined; onClick(): void; onKeyDown(event: KeyboardEvent): void }
    /** The related record of the value as far as it is known: picked a moment ago, filled in or stored. */
    related: NamedRelation | null
    clear(): void
}

/** The shared behaviour of every relation field element: show, pick, open and clear the related record. */
export function useRelationField(props: { field: FieldConfig; extra?: ServerValues }): RelationField {
    const field = useField(props)
    const surface = useSurface()
    const relation: RelationData | null = (props.extra?.relation as RelationData | undefined) ?? null

    const [picked, setPicked] = useState<NamedRelation | null>(null)

    const hasValue = field.model !== null && field.model !== undefined && field.model !== ''

    const stored = relation && relation.id !== null && relation.id !== undefined ? { id: relation.id, title: relation.title, record: relation.record } : null
    const known = [stored, field.form.relations[field.name], picked]
    const related = hasValue ? (known.find((candidate) => candidate && String(candidate.id) === String(field.model)) ?? null) : null
    const displayTitle = related?.title ?? (hasValue ? `#${String(field.model)}` : '')

    function openPicker(): void {
        if (!relation?.pickerUrl || field.readonly) {
            return
        }

        surface.follow(
            { url: relation.pickerUrl, modal: true },
            {
                onSelect: (row) => {
                    setPicked({ id: row.id, title: pickedTitle(row, relation?.titleField ?? null), record: row.values })
                    field.setModel(normalizeId(row.id))
                },
            },
        )
    }

    function openDetail(): void {
        if (relation?.detailUrl && hasValue) {
            surface.follow({ url: relation.detailUrl.replace(':id', encodeURIComponent(String(field.model))), modal: true })
        }
    }

    /** The input click: an existing value opens its record, an empty one the picker. */
    function onInputClick(): void {
        if (hasValue && relation?.detailUrl) {
            openDetail()
        } else {
            openPicker()
        }
    }

    const opens = (hasValue && !!relation?.detailUrl) || (!!relation?.pickerUrl && !field.readonly)

    function onKeyDown(event: KeyboardEvent): void {
        // With a modifier it is a shortcut: Ctrl+Enter saves the form.
        if (event.ctrlKey || event.metaKey || event.altKey) {
            return
        }

        if (opens && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            onInputClick()
        } else if (hasValue && !field.readonly && (event.key === 'Backspace' || event.key === 'Delete')) {
            event.preventDefault()
            clear()
        }
    }

    function clear(): void {
        setPicked(null)
        field.setModel(null)
    }

    return {
        ...field,
        relation,
        state: {
            fieldName: field.name,
            required: field.required,
            helpText: props.field.helpText ?? null,
            displayTitle,
            readonly: field.readonly || !relation?.pickerUrl,
            errorMessages: field.errors,
        },
        hasValue,
        related,
        displayTitle,
        label: __(props.field.label ?? ''),
        openPicker,
        openDetail,
        onInputClick,
        inputProps: { ...field.control, type: 'text', readOnly: true, 'aria-haspopup': opens ? 'dialog' : undefined, onClick: onInputClick, onKeyDown },
        clear,
    }
}
