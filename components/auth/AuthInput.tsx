import InputError from '../ui/InputError'
import InputLabel from '../ui/InputLabel'

/** A plain named input of the auth pages; Inertia's `<Form>` reads its value from the DOM. */
export default function AuthInput({
    name,
    label = '',
    type = 'text',
    required = false,
    autofocus = false,
    value = '',
    error = null,
    autocomplete = 'off',
}: {
    name: string
    label?: string | undefined
    type?: string | undefined
    required?: boolean | undefined
    autofocus?: boolean | undefined
    value?: string | undefined
    error?: string | null | undefined
    autocomplete?: string | undefined
}) {
    return (
        <div>
            {label && <InputLabel htmlFor={name} value={label} />}

            <input
                id={name}
                name={name}
                type={type}
                defaultValue={value}
                autoComplete={autocomplete}
                required={required}
                autoFocus={autofocus}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? `${name}-error` : undefined}
                className="focus:ring-brand-border block h-8 w-full appearance-none rounded-lg border border-zinc-200 border-b-zinc-300/80 bg-white py-2 ps-3 pe-3 text-base leading-[1.375rem] text-zinc-700 placeholder-zinc-400 shadow-xs focus:ring-2 focus:ring-offset-2 focus:outline-none sm:text-sm"
            />
            <InputError id={`${name}-error`} messages={error ? [error] : null} className="mt-2" />
        </div>
    )
}
