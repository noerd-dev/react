import { useState } from 'react'
import { __ } from '../../../runtime/i18n'
import { normalizeId, pickedTitle } from '../../../core/form-values'
import { useField } from '../../../hooks/useDetailForm'
import { useSurface } from '../../../hooks/useSurface'
import Button from '../../../components/ui/Button'
import Icon from '../../../components/ui/Icon'
import InputError from '../../../components/ui/InputError'
import InputLabel from '../../../components/ui/InputLabel'
import type { FieldProps } from '../../../components/detail/types'

/** A picked record as the server names it (`Noerd\Helpers\PickManyField`). */
export interface PickedRecord {
    id: number | string
    title: string
}

/** Several records of another resource, kept as their ids; its list opens above the form to tick them. */
export default function PickMany(props: FieldProps) {
    const { model, setModel, label, required, readonly, control, error } = useField(props)
    const surface = useSurface()
    const rows = (props.extra?.rows as PickedRecord[] | undefined) ?? []
    const pickerUrl = (props.extra?.pickerUrl as string | null | undefined) ?? null
    const titleField = (props.extra?.titleField as string | null | undefined) ?? null
    const editable = !readonly && pickerUrl !== null

    // The titles of the records picked a moment ago; the server names the stored ones.
    const [picked, setPicked] = useState<Record<string, string>>({})

    const ids = (Array.isArray(model) ? model : []).map((id) => normalizeId(id as string | number))
    const titles: Record<string, string> = { ...picked, ...Object.fromEntries(rows.map((row) => [String(row.id), row.title])) }

    function pick(): void {
        if (!pickerUrl) {
            return
        }

        surface.follow(
            { url: pickerUrl, modal: true },
            {
                selected: ids,
                onSelectMany: (chosen, chosenRows) => {
                    setPicked((current) => ({ ...current, ...Object.fromEntries(chosenRows.map((row) => [row.id, pickedTitle(row, titleField)])) }))
                    // The picker starts with the stored ids ticked: what it hands back is the whole choice, unticked ones left out.
                    setModel([...new Map(chosen.map((id) => normalizeId(id)).map((id) => [String(id), id])).values()])
                },
            },
        )
    }

    function remove(id: number | string): void {
        setModel(ids.filter((other) => String(other) !== String(id)))
    }

    return (
        <div data-noerd-pick-many="">
            {label && <InputLabel htmlFor={control.id} value={__(label)} required={required} helpText={props.field.helpText ?? null} />}
            <div className="flex flex-wrap items-center gap-1.5">
                {ids.map((id) => (
                    <span key={String(id)} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-sm text-zinc-800">
                        {titles[String(id)] ?? `#${id}`}
                        {editable && (
                            <button type="button" className="text-zinc-400 hover:text-red-600" aria-label={__('Remove')} title={__('Remove')} onClick={() => remove(id)}>
                                <Icon name="x" className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </span>
                ))}
                {ids.length === 0 && !editable && <span className="text-sm text-zinc-500">{__('None selected')}</span>}
                {editable && (
                    <Button type="button" variant="secondary" size="sm" icon="list-plus" id={control.id} aria-describedby={control['aria-describedby']} onClick={pick}>
                        {__('Select')}
                    </Button>
                )}
            </div>
            <InputError {...error} className="mt-2" />
        </div>
    )
}
