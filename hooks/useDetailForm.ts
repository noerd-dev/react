import { createContext, createElement, useContext, useId, type ReactNode } from 'react'
import { reactivity, type Derived } from '../core/reactivity'
import { createRecordForm as createForm, DEFAULT_CURRENCY, type RecordForm as RecordFormState, type RecordFormMessages } from '../core/record-form'
import type { Surface } from '../core/surface'
import type { CurrencyConfig, DetailData, FieldConfig, ResolvedFieldData } from '../core/types/detail'
import { ask } from '../runtime/confirm'
import { flashFromPage } from '../runtime/flash'
import { askFormChange } from '../runtime/formChanges'
import { frameWrite } from '../runtime/frameWrite'
import { __ } from '../runtime/i18n'
import { host, useCoreView, usePropDerived, useView } from '../runtime/host'
import type { ServerValue } from '../core/types/values'

export { CHANGE_DELAY_MS, DEFAULT_CURRENCY } from '../core/record-form'

/** The form of a record with its values, messages and steps. */
export type RecordForm = RecordFormState

/** Where the form of a record is provided to its fields (`useField()`, `useRecordForm()`). */
export const RECORD_FORM = createContext<RecordForm | null>(null)

/** Two forms may show a field of the same name: each has ids of its own. */
const FORM_ID = createContext('')

/** The form of a record for everything below. */
export function RecordFormProvider({ form, children }: { form: RecordForm; children?: ReactNode }) {
    return createElement(FORM_ID.Provider, { value: useId() }, createElement(RECORD_FORM.Provider, { value: form }, children))
}

/** The id of the control of a field, unique on the page. */
export function useFieldId(name: string): string {
    return useContext(FORM_ID) + name
}

/** The state of a form of the core; outside a component (tests) — a component calls useCreateRecordForm(). */
export function createRecordForm(detail: Derived<DetailData>, surface: Surface, messages: RecordFormMessages): RecordForm {
    return createForm(detail, surface, messages, {
        host,
        ask,
        flashFromPage: (data) => flashFromPage(data),
        frameWrite: (...write) => frameWrite(...write),
        askFormChange: (...change) => askFormChange(...change),
    })
}

/** Stands in outside a form, where nothing changes. */
const NO_FORM = reactivity.scope(() => ({}))[0]

/** The form of the record of `detail`, made once per component; render its fields inside <RecordFormProvider form={form}>. */
export function useCreateRecordForm(detail: DetailData, surface: Surface, messages: RecordFormMessages): RecordForm {
    const derived = usePropDerived(detail)

    return useCoreView(() => createRecordForm(derived, surface, messages), [derived])
}

/** The form around; the component re-renders when it changes, with another object after every change. */
export function useOptionalRecordForm(): RecordForm | null {
    const form = useContext(RECORD_FORM)
    const view = useView(form ?? NO_FORM)

    return form ? (view as RecordForm) : null
}

export function useRecordForm(): RecordForm {
    const form = useOptionalRecordForm()

    if (!form) {
        throw new Error('useRecordForm() is only available inside the form of a record.')
    }

    return form
}

/** The currency of the tenant and the language translatable fields are edited in. */
export function useDetailForm(): { currency: CurrencyConfig; language: string | null } {
    const form = useOptionalRecordForm()

    return { currency: form?.currency ?? DEFAULT_CURRENCY, language: form?.language ?? null }
}

export interface FieldBinding {
    form: RecordForm
    name: string
    /** The bound value; `setModel()` writes it. */
    model: ServerValue
    setModel(value: unknown): void
    label: string
    required: boolean
    readonly: boolean
    placeholder: string | null
    errors: string[]
    resolved: ResolvedFieldData
    /** The attributes of the control that holds the value: they tie the label and the messages to it. */
    control: FieldControl
    /** The props of `InputError`. */
    error: { id: string; messages: string[] }
    /** What the row of a theme shows around the control. */
    row: { id: string; label: string; required: boolean; helpText: string | null; number?: number | undefined; error: { id: string; messages: string[] } }
}

export interface FieldControl {
    id: string
    name: string
    'aria-invalid'?: 'true'
    'aria-describedby'?: string
    'aria-required'?: 'true'
}

/** The binding of a YAML field: its value, its validation messages and the props its element derives. */
export function useField(props: { field: FieldConfig }, path?: () => string): FieldBinding {
    const form = useRecordForm()
    const name = props.field.name ?? ''
    const bindPath = path ? path() : name
    const id = useFieldId(name)
    const errors = form.errors[name] ?? []
    const required = !!props.field.required
    const error = { id: `${id}-error`, messages: errors }

    return {
        form,
        name,
        model: bindPath ? form.get(bindPath) : undefined,
        setModel: (value) => {
            if (bindPath) {
                form.set(bindPath, value)
            }
        },
        label: props.field.label ?? '',
        required,
        readonly: !!props.field.readOnly,
        placeholder: props.field.placeholder ?? null,
        errors,
        resolved: props.field.resolved ?? {},
        control: {
            id,
            name,
            ...(errors.length > 0 ? { 'aria-invalid': 'true' as const, 'aria-describedby': error.id } : {}),
            ...(required ? { 'aria-required': 'true' as const } : {}),
        },
        error,
        row: { id, label: __(props.field.label ?? ''), required, helpText: props.field.helpText ?? null, number: props.field.number, error },
    }
}
