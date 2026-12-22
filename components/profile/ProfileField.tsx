import InputError from '../ui/InputError'
import InputLabel from '../ui/InputLabel'
import TextInput from '../ui/TextInput'

/** Further attributes go to the input. */
export default function ProfileField({
    name,
    label,
    id = null,
    type = 'text',
    error = null,
    required = false,
    value = '',
    onChange,
    ...attrs
}: {
    name: string
    label: string
    id?: string | null | undefined
    type?: string | undefined
    error?: string | null | undefined
    required?: boolean | undefined
    value?: string | undefined
    onChange?: ((value: string) => void) | undefined
    autoComplete?: string | undefined
    [attribute: string]: unknown
}) {
    return (
        <div>
            <InputLabel htmlFor={id ?? name} value={label} required={required} />
            <TextInput {...attrs} value={value} onChange={(next: string) => onChange?.(next)} id={id ?? name} name={name} type={type} className="mt-1 block w-full" />
            <InputError messages={error ? [error] : null} className="mt-2" />
        </div>
    )
}
