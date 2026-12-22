import { __ } from '../../../runtime/i18n'
import { useField } from '../../../hooks/useDetailForm'
import InputLabel from '../../../components/ui/InputLabel'
import InputError from '../../../components/ui/InputError'
import Dropzone from '../../../components/upload/Dropzone'
import type { UploadConfig } from '../../../components/upload/uploads'
import type { FieldProps } from '../../../components/detail/types'

/** The form carries the references of the uploaded files until the save takes them. */
export default function DropzoneField(props: FieldProps) {
    const { model, setModel, label, required, readonly, control, error } = useField(props)
    const upload = (props.extra?.upload ?? null) as UploadConfig | null

    return (
        <div>
            {label && <InputLabel htmlFor={control.id} value={__(label)} required={required} />}
            {upload && <Dropzone {...control} value={model as string[] | null} onChange={setModel} upload={upload} disabled={readonly} />}
            <InputError {...error} className="mt-2" />
        </div>
    )
}
