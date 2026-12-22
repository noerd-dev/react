import { __ } from '../../../runtime/i18n'
import { useField } from '../../../hooks/useDetailForm'
import InputLabel from '../../../components/ui/InputLabel'
import InputError from '../../../components/ui/InputError'
import ImageInput, { type ImageValue } from '../../../components/upload/ImageInput'
import type { UploadConfig } from '../../../components/upload/uploads'
import type { FieldProps } from '../../../components/detail/types'

/** A chosen image is uploaded at once; the save stores it. */
export default function Image(props: FieldProps) {
    const { model, setModel, label, required, readonly, control, error } = useField(props)
    const upload = (props.extra?.upload ?? null) as UploadConfig | null

    return (
        <div>
            {label && <InputLabel htmlFor={control.id} value={__(label)} required={required} />}
            {upload && (
                <ImageInput {...control} value={model as ImageValue} onChange={setModel} upload={upload} preview={(props.extra?.preview as string | null | undefined) ?? null} disabled={readonly} />
            )}
            <InputError {...error} className="mt-2" />
        </div>
    )
}
