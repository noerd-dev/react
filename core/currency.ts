/** What cannot be read unambiguously is rejected instead of guessed: a guessed amount is saved unnoticed. */

const MINUS_SIGNS = /[−‒–﹣－]/g
const GROUPING_MARKS = /[\s  '’]/g

export interface ParsedCurrency {
    valid: boolean
    /** null for an empty (or invalid) input */
    value: number | null
}

/** Read what the reader typed; a number passes through. */
export function parseCurrency(value: unknown, decSep: string): ParsedCurrency {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? { valid: true, value } : { valid: false, value: null }
    }

    let text = String(value ?? '')
        .replace(MINUS_SIGNS, '-')
        .trim()

    const entered = text

    // Currency symbols, codes and other text around the figure carry no value.
    text = text.replace(/^[^0-9.,-]+|[^0-9.,-]+$/g, '').trim()

    if (text === '') {
        return { valid: /^\p{Sc}?$/u.test(entered), value: null }
    }

    let negative = false

    if (text.startsWith('-')) {
        negative = true
        text = text.slice(1).trim()
    } else if (text.endsWith('-')) {
        // Accounting notation: "12,50-".
        negative = true
        text = text.slice(0, -1).trim()
    }

    text = text.replace(GROUPING_MARKS, '')

    if (text === '' || !/^[0-9.,]+$/.test(text) || !/[0-9]/.test(text)) {
        return { valid: false, value: null }
    }

    const parsed = splitNumber(text, decSep)

    if (parsed === null) {
        return { valid: false, value: null }
    }

    const number = Number(parsed.integer + (parsed.fraction !== '' ? '.' + parsed.fraction : ''))

    if (!Number.isFinite(number)) {
        return { valid: false, value: null }
    }

    return { valid: true, value: negative && number !== 0 ? -number : number }
}

/** Integer and fraction digits, or null when the figure cannot be read without guessing. */
function splitNumber(text: string, decSep: string): { integer: string; fraction: string } | null {
    const decimal = ['.', ','].includes(decSep) ? decSep : '.'
    const foreign = decimal === '.' ? ',' : '.'

    const decimalCount = text.split(decimal).length - 1

    if (decimalCount > 1) {
        return null
    }

    if (decimalCount === 1) {
        const [integerPart = '', fraction = ''] = text.split(decimal)

        // A grouping mark after the decimal separator ("1,23.4") is a typo.
        if (fraction.includes(foreign)) {
            return null
        }

        const integer = ungroup(integerPart, foreign)

        return integer === null ? null : { integer: integer || '0', fraction }
    }

    const groups = text.split(foreign)
    const [whole = '', rest = ''] = groups

    if (groups.length === 1) {
        return { integer: text, fraction: '' }
    }

    // One foreign separator with one or two digits is a decimal separator: "12.50" is 12.5, never 1250.
    if (groups.length === 2 && rest.length >= 1 && rest.length <= 2) {
        return { integer: whole || '0', fraction: rest }
    }

    // No thousands group starts with a zero: "0.500" is half of one, never 500.
    if (groups.length === 2 && /^0*$/.test(whole) && rest !== '') {
        return { integer: '0', fraction: rest }
    }

    const integer = ungroup(text, foreign)

    return integer === null ? null : { integer, fraction: '' }
}

/** Digits of an integer part with thousands groups, or null when the groups are not groups of three. */
function ungroup(text: string, mark: string): string | null {
    if (!text.includes(mark)) {
        return text
    }

    const groups = text.split(mark)
    const [leading = '', ...rest] = groups

    if (leading === '' || leading.startsWith('0') || leading.length > 3 || rest.some((group) => group.length !== 3)) {
        return null
    }

    return groups.join('')
}

/** The amount while the field is not focused: two decimals, grouped; the bound value keeps its precision. */
export function formatCurrency(value: number | null | undefined, decSep: string, thousSep: string): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
        return ''
    }

    const [integer = '', fraction = ''] = Math.abs(value).toFixed(2).split('.')
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, thousSep)
    const sign = value < 0 && Number(integer + '.' + fraction) !== 0 ? '-' : ''

    return sign + grouped + decSep + fraction
}

/** The amount while the reader edits it: never fewer decimals than the value holds, so focusing does not round. */
export function editableCurrency(value: number | null | undefined, decSep: string): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
        return ''
    }

    const text = Number(value).toLocaleString('en-US', {
        useGrouping: false,
        minimumFractionDigits: 2,
        maximumFractionDigits: 20,
    })

    return text.replace('.', decSep)
}

/** A bound value as a number, or null for no amount. */
export function normalizeCurrencyValue(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
        return null
    }

    const number = typeof value === 'number' ? value : parseFloat(String(value))

    return Number.isNaN(number) ? null : number
}
