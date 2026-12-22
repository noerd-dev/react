import { Children, isValidElement, type ChangeEvent, type ReactNode, type SelectHTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'

/** The `value` of an <option> among the children, as it was given — a number stays a number. */
function optionValue(children: ReactNode, text: string): unknown {
    for (const child of Children.toArray(children)) {
        if (!isValidElement<{ value?: unknown; children?: ReactNode }>(child)) {
            continue
        }
        if (child.type === 'option' && child.props.value !== undefined && String(child.props.value) === text) {
            return child.props.value
        }
        const nested = child.type === 'option' ? undefined : optionValue(child.props.children, text)
        if (nested !== undefined) {
            return nested
        }
    }

    return undefined
}

/** A <select> around the <option>s of `children`; an option's `value` keeps its type. */
export default function SelectInput({
    value,
    onChange,
    disabled = false,
    className,
    children,
    ...attrs
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> & {
    value?: unknown
    onChange?: (value: unknown) => void
    disabled?: boolean
    children?: ReactNode
}) {
    function change(event: ChangeEvent<HTMLSelectElement>): void {
        const select = event.currentTarget
        const typed = optionValue(children, select.value)

        onChange?.(typed !== undefined ? typed : select.value)
    }

    return (
        <select
            {...attrs}
            disabled={disabled}
            value={value === undefined ? undefined : value == null ? '' : String(value)}
            className={cx(
                !/(^| )m[ty]-/.test(className ?? '') && 'mt-1',
                'disabled:opacity-50 block w-full py-1.5 border px-3 rounded-sm border-gray-500 shadow-xs focus:border-brand-border focus:ring-brand-border sm:text-sm',
                className,
            )}
            onChange={change}
        >
            {children}
        </select>
    )
}
