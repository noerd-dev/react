import { __ } from '../../../runtime/i18n'
import { useField } from '../../../hooks/useDetailForm'
import InputLabel from '../../../components/ui/InputLabel'
import InputError from '../../../components/ui/InputError'
import RichTextEditor from '../../../components/detail/RichTextEditor'
import type { FieldProps } from '../../../components/detail/types'

export default function RichText(props: FieldProps) {
    const { name, label, readonly, control, error } = useField(props)

    return (
        <div>
            <InputLabel htmlFor={control.id} value={__(label)} />

            <RichTextEditor field={name} label={__(label)} control={control} readonly={readonly} placeholders={props.field.placeholders ?? null} />

            <InputError {...error} className="mt-2" />
        </div>
    )
}
