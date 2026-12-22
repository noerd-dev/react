import { useEffect, type ComponentType } from 'react'
import { SearchIcon, XIcon } from 'lucide-react'
import { isEmptyChoice, normalizeChoices, type ChoiceOptionsInput } from '../../core/choice'
import type { FieldProps } from '../../core/types/detail'
import { useDetailForm, useField } from '../../hooks/useDetailForm'
import { useRelationField } from '../../hooks/useRelationField'
import { __ } from '../../runtime/i18n'
import Button from '../ui/Button'
import ChoiceControl from '../ui/ChoiceControl'
import { useBesideTabIndex } from '../ui/context'
import InputControl from '../ui/InputControl'
import TextArea from '../ui/TextArea'
import ContactLink from './fields/ContactLink'
import CurrencyInput from './fields/CurrencyInput'
import { dateBounds, dateValue, inputType, trimDateValue } from './fields/date-input'
import type { FieldRowProps } from './rows'

/** How a theme draws the elements of a form: its row and the classes of its controls. */
export interface ThemeLook {
    Row: ComponentType<FieldRowProps>
    input: string
    choice: string
    textarea: string
    currency: {
        input: string
        /** Padding while the symbol stands before / after the figure. */
        beforePadding: string
        afterPadding: string
        symbolBefore: string
        symbolAfter: string
    }
    /** The mailto: or tel: link beside the input. */
    contact: string
    translatableInput: string
    translatableTextarea: string
    relation: { input: string; clear: string; search: string }
}

export interface ElementProps extends FieldProps {
    look: ThemeLook
}

/** A one-line input: text, number, date, time, datetime. */
export function InputElement({ look, ...props }: ElementProps) {
    const { model, setModel, name, readonly, placeholder, form, control, row } = useField(props)
    const type = props.field.type ?? 'text'

    // Again whenever the value changes: a record read after a save may bring a value the control cannot show.
    useEffect(() => trimDateValue(form, name, type), [form, model, name, type])

    return (
        <look.Row {...row}>
            <InputControl
                {...control}
                value={dateValue(model, type)}
                onChange={setModel}
                readOnly={readonly}
                autoComplete="off"
                placeholder={placeholder ? __(placeholder) : undefined}
                step={props.field.resolved?.step ?? undefined}
                className={look.input}
                type={inputType(type)}
                {...dateBounds(type)}
            />
        </look.Row>
    )
}

export function TextareaElement({ look, ...props }: ElementProps) {
    const { model, setModel, readonly, placeholder, control, row } = useField(props)

    return (
        <look.Row {...row} labelTop>
            <TextArea
                {...control}
                value={model}
                onChange={setModel}
                placeholder={placeholder ? __(placeholder) : undefined}
                rows={props.field.rows ?? 8}
                className={look.textarea}
                readOnly={readonly}
            />
        </look.Row>
    )
}

export function CurrencyElement({ look, ...props }: ElementProps) {
    const { readonly, placeholder, control, row } = useField(props)

    return (
        <look.Row {...row}>
            <CurrencyInput control={control} readonly={readonly} placeholder={placeholder} look={look.currency} />
        </look.Row>
    )
}

/** An e-mail address or a phone number, with the link that writes to it or calls it. */
export function ContactElement({ look, kind, ...props }: ElementProps & { kind: 'email' | 'phone' }) {
    const { model, setModel, readonly, placeholder, control, row } = useField(props)

    return (
        <look.Row {...row}>
            <div className="flex">
                <InputControl
                    {...control}
                    value={model}
                    onChange={setModel}
                    readOnly={readonly}
                    autoComplete="off"
                    placeholder={placeholder ? __(placeholder) : undefined}
                    className={look.input}
                    type={kind === 'email' ? 'email' : 'tel'}
                />
                <ContactLink kind={kind} value={model} linkClass={look.contact} />
            </div>
        </look.Row>
    )
}

/** The label of the empty row: none for a required field that is set, or where an option is empty itself. */
function emptyChoice({ field }: Pick<ElementProps, 'field'>, options: ChoiceOptionsInput, placeholder: string | null | undefined, value: unknown): string | null {
    if (placeholder) {
        return __(placeholder)
    }

    return (field.required && !isEmptyChoice(value)) || normalizeChoices(options).some((option) => option.value === '') ? null : ''
}

/** The `options:` of the YAML. */
export function SelectElement({ look, ...props }: ElementProps) {
    const { model, setModel, readonly, placeholder, control, row } = useField(props)
    // The labels are translated, the values never are.
    const options = normalizeChoices(props.field.options ?? [], __)

    return (
        <look.Row {...row}>
            <ChoiceControl
                {...control}
                value={model}
                onChange={setModel}
                options={options}
                emptyLabel={emptyChoice(props, options, placeholder, model)}
                showUnlisted
                disabled={readonly}
                controlClass={look.choice}
            />
        </look.Row>
    )
}

/** The options the server resolved: a picklist, or with `emptyLabel` the entries of a collection. */
export function ResolvedSelectElement({ look, emptyLabel, ...props }: ElementProps & { emptyLabel?: string }) {
    const { model, setModel, readonly, placeholder, resolved, control, row } = useField(props)

    return (
        <look.Row {...row}>
            <ChoiceControl
                {...control}
                value={model}
                onChange={setModel}
                options={resolved.options ?? []}
                emptyLabel={emptyLabel ?? emptyChoice(props, resolved.options ?? [], placeholder, model)}
                disabled={readonly}
                controlClass={look.choice}
            />
        </look.Row>
    )
}

/** A related record: shown, opened, picked and cleared. */
export function RelationElement({ look, ...props }: ElementProps) {
    const { state, inputProps, openPicker, clear, row } = useRelationField(props)
    const tabIndex = useBesideTabIndex()

    return (
        <look.Row {...row}>
            <div className="flex">
                <input {...inputProps} value={state.displayTitle} className={look.relation.input} />

                {state.displayTitle && !state.readonly && (
                    <Button variant="bare" size="none" tabIndex={tabIndex} aria-label={__('Clear selection')} className={look.relation.clear} onClick={clear}>
                        <XIcon className="h-5 w-5" />
                    </Button>
                )}

                {!state.readonly && (
                    <Button size="none" tabIndex={tabIndex} aria-label={__('Search')} className={look.relation.search} type="button" onClick={openPicker}>
                        <SearchIcon className="h-4 w-4" />
                    </Button>
                )}
            </div>
        </look.Row>
    )
}

/** The YAML type `translatableText` is no type of an HTML input. */
const TRANSLATABLE_INPUTS = ['text', 'email', 'url', 'tel']

/** Bound to `{name}.{language}`; its blue frame marks it as language-dependent. */
export function TranslatableTextElement({ look, ...props }: ElementProps) {
    const { language } = useDetailForm()
    const { model, setModel, readonly, placeholder, name, control, row } = useField(props, () => `${props.field.name ?? ''}.${language ?? ''}`)

    return (
        <look.Row key={name + language} {...row}>
            <InputControl
                {...control}
                value={model}
                onChange={setModel}
                readOnly={readonly}
                autoComplete="off"
                placeholder={placeholder ? __(placeholder) : undefined}
                className={look.translatableInput}
                type={TRANSLATABLE_INPUTS.includes(props.field.type ?? '') ? props.field.type : 'text'}
            />
        </look.Row>
    )
}

/** Bound to `{name}.{language}`. */
export function TranslatableTextareaElement({ look, ...props }: ElementProps) {
    const { language } = useDetailForm()
    const { model, setModel, readonly, placeholder, name, control, row } = useField(props, () => `${props.field.name ?? ''}.${language ?? ''}`)

    return (
        <look.Row key={name + language} {...row} labelTop>
            <TextArea
                {...control}
                value={model}
                onChange={setModel}
                placeholder={placeholder ? __(placeholder) : undefined}
                rows={props.field.rows ?? 8}
                className={look.translatableTextarea}
                readOnly={readonly}
            />
        </look.Row>
    )
}
