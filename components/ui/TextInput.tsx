import type { ComponentProps } from 'react'
import { Input } from '@ui-sdk/react/input'
import { cx } from '../../runtime/cx'

/** A native <input> on the UI library's Input; every keystroke writes the text as a string. */
export default function TextInput({
    value,
    onChange,
    disabled = false,
    className,
    ...attrs
}: Omit<ComponentProps<typeof Input>, 'value' | 'defaultValue' | 'onChange' | 'onValueChange' | 'className'> & {
    value?: unknown
    onChange?: (value: string) => void
    disabled?: boolean
    className?: string
}) {
    const shown = value === undefined ? undefined : value == null ? '' : String(value)

    return (
        <Input
            {...attrs}
            disabled={disabled}
            {...(shown === undefined ? {} : { value: shown })}
            className={cx(
                // A caller that names its own margin gets only that.
                !/(^| )m[ty]-/.test(className ?? '') && 'mt-1',
                'disabled:opacity-50 block w-full py-1.5! px-3 rounded-xs border border-gray-500 shadow-xs focus:outline-none focus:ring-2 focus:ring-brand-border focus:ring-offset-2 text-sm',
                className,
            )}
            onValueChange={(next: string) => onChange?.(next)}
        />
    )
}
