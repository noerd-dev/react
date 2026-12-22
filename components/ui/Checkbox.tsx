import { useState, type ReactNode } from 'react'
import CheckboxControl from './CheckboxControl'
import { cx } from '../../runtime/cx'
import { isChecked, nextModel, randomId } from './checkbox-model'

/** A checkbox with its label; `className` goes to the element around both, every other attribute to the checkbox. */
export default function Checkbox({
    value: model,
    onChange,
    disabled = false,
    id = null,
    name,
    checkedValue: value,
    className,
    children,
    ...attrs
}: {
    /** The model: a boolean, or an array that holds `checkedValue` while checked. */
    value?: unknown
    onChange?: (model: unknown) => void
    disabled?: boolean
    id?: string | null
    name?: unknown
    /** The checkbox's own value: what an array model holds while checked. */
    checkedValue?: unknown
    className?: string
    children?: ReactNode
    [attribute: string]: unknown
}) {
    const [fallbackId] = useState(() => randomId('checkbox'))
    const inputId = id ?? fallbackId

    const checked = isChecked(model, value)

    function change(next: boolean): void {
        onChange?.(nextModel(model, value, next))
    }

    return (
        <div className={cx('relative my-auto flex items-start', className)}>
            <div className="flex h-6 items-center">
                <CheckboxControl
                    {...attrs}
                    id={inputId}
                    disabled={disabled}
                    value={checked}
                    {...(name == null ? {} : { name: String(name) })}
                    checkedValue={value == null ? undefined : String(value)}
                    className="text-brand-primary focus:ring-brand-border h-4 w-4 cursor-pointer rounded-sm border border-gray-400"
                    onChange={change}
                />
            </div>
            <div className="ml-3 text-sm leading-6">
                <label htmlFor={inputId} className="cursor-pointer font-medium text-gray-900">
                    {children}
                </label>
            </div>
        </div>
    )
}
