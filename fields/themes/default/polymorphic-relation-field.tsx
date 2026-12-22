import { SearchIcon, XIcon } from 'lucide-react'
import { useBesideTabIndex, useRecordForm } from '../../../hooks'
import { useRelationField, type RelationData } from '../../../hooks'
import type { FieldConfig } from '../../../components/detail/types'
import { __ } from '../../../runtime'
import Button from '../../../components/ui/Button'
import InputError from '../../../components/ui/InputError'
import InputLabel from '../../../components/ui/InputLabel'
import { look } from './look'

/** A relation whose record may be of several types; changing the type clears the id. */
interface PolymorphicType extends RelationData {
    /** What the type field stores for this type. */
    value: string
    label: string
}

export default function PolymorphicRelationField(props: { field: FieldConfig; extra?: { typeField?: string; selected?: string | null; types?: Record<string, PolymorphicType> } }) {
    const types: Record<string, PolymorphicType> = props.extra?.types ?? {}
    const typeField = props.extra?.typeField ?? ''
    const tabIndex = useBesideTabIndex()

    const stored = useRecordForm().get(typeField)
    const selected = Object.keys(types).find((key) => types[key]?.value === stored) ?? null

    const { state, label, inputProps, error, openPicker, clear, form, readonly } = useRelationField({
        field: props.field,
        extra: { relation: selected ? (types[selected] ?? null) : null },
    })

    function choose(key: string): void {
        form.set(typeField, types[key]?.value ?? null)
        clear()
    }

    return (
        <div>
            <InputLabel htmlFor={inputProps.id} value={label} required={state.required} helpText={state.helpText} />
            <div className="flex gap-1">
                {!readonly && (
                    <select
                        className="focus:ring-brand-border block h-8 w-48 shrink-0 appearance-none rounded-lg border border-zinc-500 bg-white py-1 ps-3 pe-8 text-base text-zinc-700 shadow-xs focus:ring-2 focus:ring-offset-2 focus:outline-none sm:text-sm"
                        aria-label={__('Type')}
                        value={selected ?? ''}
                        data-polymorphic-type
                        onChange={(event) => choose(event.target.value)}
                    >
                        <option value="">{__('Please select')}</option>
                        {Object.entries(types).map(([key, type]) => (
                            <option key={key} value={key}>
                                {type.label}
                            </option>
                        ))}
                    </select>
                )}
                <input
                    {...inputProps}
                    className={look.relation.input}
                    value={state.displayTitle ? (readonly && selected ? `${types[selected]?.label}: ${state.displayTitle}` : state.displayTitle) : ''}
                />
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
            <InputError {...error} className="mt-2" />
        </div>
    )
}
