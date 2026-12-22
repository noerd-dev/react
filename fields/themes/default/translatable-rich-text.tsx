import { __ } from '../../../runtime/i18n'
import { useDetailForm, useField } from '../../../hooks/useDetailForm'
import InputLabel from '../../../components/ui/InputLabel'
import InputError from '../../../components/ui/InputError'
import RichTextEditor from '../../../components/detail/RichTextEditor'
import type { FieldProps } from '../../../components/detail/types'

/** Bound to `{name}.{selected language}`. */
export default function TranslatableRichText(props: FieldProps) {
    const form = useDetailForm()
    const { name, label, required, readonly, errors, control, error } = useField(props)
    const path = `${name}.${form.language ?? ''}`

    return (
        <div key={name + form.language}>
            <InputLabel htmlFor={control.id} value={__(label)} required={required} />

            <div className="overflow-hidden rounded-lg border border-sky-300 bg-sky-50/30">
                <RichTextEditor key={path} field={path} label={__(label)} control={control} readonly={readonly} hasError={errors.length > 0} />
            </div>

            <InputError {...error} className="mt-2" />
        </div>
    )
}
