import { __ } from '../../../runtime/i18n'
import { useField } from '../../../hooks/useDetailForm'
import { hasId, normalizeId, withoutId, type RecordId } from '../../../core/form-values'
import InputLabel from '../../../components/ui/InputLabel'
import InputError from '../../../components/ui/InputError'
import ChoiceMultiple from '../../../components/ui/ChoiceMultiple'
import type { FieldProps } from '../../../components/detail/types'

/** Several records chosen as chips; a numeric id goes back as the number the server sent. */
export default function BelongsToMany(props: FieldProps) {
    const { model, setModel, label, required, readonly, resolved, control, error } = useField(props)

    const options = resolved.options ?? props.field.options ?? []
    const selectedIds: RecordId[] = Array.isArray(model) ? model : []

    function addItem(id: string): void {
        if (id !== '' && !hasId(selectedIds, id)) {
            setModel([...selectedIds, normalizeId(id)])
        }
    }

    function removeItem(id: string): void {
        setModel(withoutId(selectedIds, id))
    }

    return (
        <div>
            <InputLabel htmlFor={control.id} value={__(label)} required={required} />

            <ChoiceMultiple
                {...control}
                value={selectedIds}
                options={options}
                disabled={readonly}
                controlClass="focus:ring-brand-border block h-10 w-full rounded-lg border border-zinc-200 border-b-zinc-300/80 bg-white py-2 ps-3 pe-3 text-base leading-[1.375rem] text-zinc-700 placeholder-zinc-400 shadow-xs focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:border-b-zinc-200 disabled:text-zinc-500 disabled:placeholder-zinc-400/70 disabled:shadow-none sm:text-sm"
                onAdd={addItem}
                onRemove={removeItem}
            />

            <InputError {...error} className="mt-2" />
        </div>
    )
}
