import { useEffect, useState } from 'react'
import { useOptionalRecordForm } from '../../hooks/useDetailForm'
import { __ } from '../../runtime/i18n'

/** A text field of the UI library bound the way a native input with v-model binds; nothing is written until the text changes. */
export function useNativeTextModel(
    value: unknown,
    onChange: ((value: unknown) => void) | undefined,
    isNumber: () => boolean,
    name?: string,
): { shown: string; change: (value: string, details: { event?: Event | undefined }) => void; composed: (value: string) => void } {
    const hold = useOptionalRecordForm()?.hold
    /** A draft stands in the field only: a character being composed, a number nobody can read yet. */
    const [typed, setTyped] = useState<{ text: string; draft: boolean } | null>(null)

    const shown = typed?.draft ? typed.text : shownText(value, typed?.text ?? null, isNumber())

    useEffect(() => () => hold?.(name ?? '', null), [hold, name])

    function write(next: string): void {
        setTyped({ text: next, draft: false })
        onChange?.(isNumber() ? looseToNumber(next) : next)
    }

    function change(next: string, details: { event?: Event | undefined }): void {
        const unreadable = isUnreadableNumber(details.event?.target)

        if (isNumber()) {
            hold?.(name ?? '', unreadable ? __('Please enter a valid number.') : null)
        }

        if (unreadable || (details.event as InputEvent | undefined)?.isComposing) {
            setTyped({ text: next, draft: true })

            return
        }

        write(next)
    }

    return { shown, change, composed: write }
}

/** Whether a number input holds a text that is no number ("1e"): the browser then reports an empty value. */
export function isUnreadableNumber(target: EventTarget | null | undefined): boolean {
    return (target as HTMLInputElement | null | undefined)?.validity?.badInput === true
}

/** The number the text starts with, or the text itself. */
export function looseToNumber(text: string): number | string {
    const number = parseFloat(text)

    return Number.isNaN(number) ? text : number
}

/** The text a field shows for the value. */
export function shownText(value: unknown, typed: string | null, isNumber: boolean): string {
    const text = value == null ? '' : String(value)
    if (typed === null) {
        return text
    }

    const typedValue = isNumber && !/^0\d/.test(typed) ? looseToNumber(typed) : typed

    return typedValue === (value == null ? '' : value) ? typed : text
}
