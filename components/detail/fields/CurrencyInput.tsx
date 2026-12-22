import { useEffect, useRef, useState } from 'react'
import { __ } from '../../../runtime/i18n'
import { cx } from '../../../runtime/cx'
import { useRecordForm, type FieldControl } from '../../../hooks/useDetailForm'
import type { ThemeLook } from '../elements'
import { editableCurrency, formatCurrency, normalizeCurrencyValue, parseCurrency } from '../../../core/currency'

/** A currency input whose bound value stays a plain number or null; unreadable input is rejected. */
export default function CurrencyInput({
    control,
    readonly = false,
    placeholder = null,
    look,
}: {
    /** The attributes of `useField()`. */
    control: FieldControl
    readonly?: boolean
    placeholder?: string | null
    look: ThemeLook['currency']
}) {
    const { name } = control
    const form = useRecordForm()
    const input = useRef<HTMLInputElement | null>(null)
    const rawValue = useRef<number | null>(normalizeCurrencyValue(form.get(name)))
    const [invalid, setInvalid] = useState(false)
    const { hold } = form

    const currency = form.currency
    const bound = form.get(name)

    /** An unreadable amount holds the save back, else the old one would be saved. */
    function reject(rejected: boolean): void {
        setInvalid(rejected)
        hold(name, rejected ? __('Please enter a valid amount.') : null)
    }

    useEffect(() => () => hold(name, null), [hold, name])

    function showFormatted(): void {
        if (input.current) {
            input.current.value = formatCurrency(rawValue.current, currency.decimal_separator, currency.thousands_separator)
        }
    }

    // A value the server changes after mount is written by hand, never over what the reader is typing.
    useEffect(() => {
        const next = normalizeCurrencyValue(bound)
        const focused = document.activeElement === input.current
        const untouched = !invalid && input.current?.value === editableCurrency(rawValue.current, currency.decimal_separator)

        if (next !== rawValue.current && (!focused || untouched)) {
            rawValue.current = next
            reject(false)

            if (focused && input.current) {
                input.current.value = editableCurrency(next, currency.decimal_separator)
            }
        }
        if (!focused) {
            showFormatted()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bound, currency.decimal_separator, currency.thousands_separator])

    function onFocus(event: React.FocusEvent<HTMLInputElement>): void {
        const target = event.target
        // A rejected input stays as the reader typed it, so it can be fixed.
        if (!invalid) {
            target.value = editableCurrency(rawValue.current, currency.decimal_separator)
        }
        requestAnimationFrame(() => target.select())
    }

    function onBlur(event: React.FocusEvent<HTMLInputElement>): void {
        const parsed = parseCurrency(event.target.value, currency.decimal_separator)

        if (!parsed.valid) {
            reject(true)

            return
        }

        reject(false)

        if (parsed.value !== rawValue.current) {
            rawValue.current = parsed.value
            form.set(name, parsed.value)
        } else {
            // The reader left the amount as it was: what the server filled in meanwhile is what the form holds.
            rawValue.current = normalizeCurrencyValue(form.get(name))
        }

        showFormatted()
    }

    return (
        <div className="relative">
            {currency.symbol_position === 'before' && <span className={look.symbolBefore}>{currency.symbol}</span>}
            <input
                {...control}
                ref={input}
                readOnly={readonly}
                autoComplete="off"
                placeholder={placeholder ? __(placeholder) : undefined}
                className={cx(look.input, currency.symbol_position === 'before' ? look.beforePadding : look.afterPadding)}
                type="text"
                inputMode="decimal"
                aria-invalid={invalid ? 'true' : control['aria-invalid']}
                onFocus={onFocus}
                onBlur={onBlur}
            />
            {currency.symbol_position === 'after' && <span className={look.symbolAfter}>{currency.symbol}</span>}
        </div>
    )
}
