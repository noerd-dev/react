import type { ComponentProps } from 'react'
import { Checkbox } from '@ui-sdk/react/checkbox'
import { keepNativeEnter } from './checkbox-model'

/** The box of a checkbox on the UI library's Checkbox, with a hidden native input for `name` and `checkedValue`. */
export default function CheckboxControl({
    value: checked = false,
    onChange,
    disabled = false,
    name,
    checkedValue,
    ...attrs
}: Omit<ComponentProps<typeof Checkbox>, 'checked' | 'onChange' | 'onCheckedChange' | 'value'> & {
    /** The model: whether it is checked. */
    value?: boolean | undefined
    onChange?: ((checked: boolean) => void) | undefined
    disabled?: boolean | undefined
    name?: string | undefined
    /** The native `value` the hidden input submits. */
    checkedValue?: string | undefined
}) {
    function onCheckedChange(next: boolean | 'indeterminate'): void {
        onChange?.(next === true)
    }

    return (
        <Checkbox
            {...attrs}
            checked={checked}
            disabled={disabled}
            {...(name === undefined ? {} : { name })}
            {...(checkedValue === undefined ? {} : { value: checkedValue })}
            onCheckedChange={onCheckedChange}
            onKeyDown={keepNativeEnter}
        />
    )
}
