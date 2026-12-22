import { useState } from 'react'
import { __ } from '../../../runtime/i18n'
import { normalizeId } from '../../../core/form-values'
import { useField } from '../../../hooks/useDetailForm'
import { useSurface } from '../../../hooks/useSurface'
import Button from '../../../components/ui/Button'
import Icon from '../../../components/ui/Icon'
import InputError from '../../../components/ui/InputError'
import InputLabel from '../../../components/ui/InputLabel'
import type { FieldProps } from '../../../components/detail/types'

/** A file of the media library as the server names it (`Noerd\Helpers\MediaFileField`). */
export interface MediaFileData {
    id: number | string
    name: string | null
    url: string | null
    preview: string | null
}

/** A file of the media library, kept as its id; the library opens above the form to choose it. */
export default function MediaFile(props: FieldProps) {
    const { model, setModel, label, required, readonly, control, error } = useField(props)
    const surface = useSurface()
    const available = props.extra?.available === true
    const pickerUrl = (props.extra?.pickerUrl as string | null | undefined) ?? null
    const stored = (props.extra?.file as MediaFileData | null | undefined) ?? null

    // The file chosen a moment ago; the server names the stored one.
    const [picked, setPicked] = useState<MediaFileData | null>(null)

    const hasValue = model !== null && model !== undefined && model !== ''
    const file = !hasValue ? null : ([stored, picked].find((candidate) => candidate !== null && String(candidate.id) === String(model)) ?? null)
    const editable = !readonly && pickerUrl !== null

    function choose(): void {
        if (!pickerUrl) {
            return
        }

        surface.follow(
            { url: pickerUrl, modal: true },
            {
                onSelect: (row) => {
                    const text = (key: string): string | null => (typeof row.values[key] === 'string' && row.values[key] !== '' ? String(row.values[key]) : null)

                    setPicked({ id: normalizeId(row.id), name: text('name'), url: text('url'), preview: text('preview') })
                    setModel(normalizeId(row.id))
                },
            },
        )
    }

    function remove(): void {
        setPicked(null)
        setModel(null)
    }

    return (
        <div data-noerd-media-file="">
            {label && <InputLabel htmlFor={control.id} value={__(label)} required={required} helpText={props.field.helpText ?? null} />}
            {!available ? (
                <p className="text-sm text-zinc-500">{__('No media library is installed.')}</p>
            ) : (
                <div className="flex flex-wrap items-center gap-2">
                    {file?.preview && <img src={file.preview} alt="" className="h-10 w-10 rounded border border-zinc-200 object-cover" />}
                    {hasValue ? (
                        file?.url ? (
                            <a href={file.url} target="_blank" rel="noopener" className="text-sm text-zinc-800 underline">
                                {file.name ?? __('File')}
                            </a>
                        ) : (
                            <span className="text-sm text-zinc-800">{file?.name ?? __('File')}</span>
                        )
                    ) : (
                        <span className="text-sm text-zinc-500">{__('No file chosen')}</span>
                    )}
                    {editable && hasValue && (
                        <Button type="button" variant="icon" aria-label={__('Remove')} className="text-zinc-400 hover:text-red-600" onClick={remove}>
                            <Icon name="x" className="h-4 w-4" />
                        </Button>
                    )}
                    {editable && (
                        <Button type="button" variant="secondary" size="sm" icon="folder-open" id={control.id} aria-describedby={control['aria-describedby']} onClick={choose}>
                            {__('Choose file')}
                        </Button>
                    )}
                </div>
            )}
            <InputError {...error} className="mt-2" />
        </div>
    )
}
