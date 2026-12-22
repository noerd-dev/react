import ChoiceControl from '../ui/ChoiceControl'
import InputError from '../ui/InputError'
import InputLabel from '../ui/InputLabel'

export default function ProfileSelect({
    name,
    label = '',
    options = [],
    error = null,
    value = '',
    onChange,
}: {
    name: string
    label?: string | undefined
    options?: Array<{ value: string | number; label: string }>
    error?: string | null | undefined
    value?: string | undefined
    onChange?: ((value: string) => void) | undefined
}) {
    return (
        <div>
            <InputLabel htmlFor={name} value={label} />
            <ChoiceControl
                value={value}
                onChange={(next: unknown) => onChange?.(next as string)}
                options={options}
                id={name}
                invalid={!!error}
                controlClass="focus:ring-brand-border block h-8 w-full appearance-none rounded-lg border border-zinc-200 border-b-zinc-300/80 bg-white py-1 ps-3 pe-3 text-base leading-[1.375rem] text-zinc-700 placeholder-zinc-400 shadow-xs focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:border-b-zinc-200 disabled:text-zinc-500 disabled:placeholder-zinc-400/70 disabled:shadow-none sm:text-sm"
            />
            <InputError messages={error ? [error] : null} className="mt-2" />
        </div>
    )
}
