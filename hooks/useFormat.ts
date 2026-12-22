import { useContext } from 'react'
import { formatCurrency } from '../core/currency'
import { DEFAULT_CURRENCY } from '../core/record-form'
import type { CurrencyConfig } from '../core/types/detail'
import { useCurrentPage } from '../runtime/host'
import { RECORD_FORM } from './useDetailForm'

export interface Format {
    currency: CurrencyConfig
    /** An amount with two decimals; empty for none. */
    amount(value: number | null | undefined): string
    /** The same with the symbol of the tenant's currency. */
    money(value: number | null | undefined): string
}

/** Amounts as the tenant writes them. */
export function useFormat(): Format {
    const form = useContext(RECORD_FORM)
    const app = useCurrentPage()?.props.app as { currency?: CurrencyConfig } | undefined
    const currency = form?.currency ?? app?.currency ?? DEFAULT_CURRENCY

    const amount = (value: number | null | undefined): string => formatCurrency(value, currency.decimal_separator, currency.thousands_separator)

    return {
        currency,
        amount,
        money: (value) => {
            const text = amount(value)

            return text === '' ? '' : currency.symbol_position === 'before' ? `${currency.symbol} ${text}` : `${text} ${currency.symbol}`
        },
    }
}
