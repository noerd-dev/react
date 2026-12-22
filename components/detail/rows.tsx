import type { ReactNode } from 'react'
import InputError from '../ui/InputError'
import InputLabel from '../ui/InputLabel'
import NumberedRow from './NumberedRow'

/** What an element hands to the row of its theme. */
export interface FieldRowProps {
    /** The id of the control the label names. */
    id: string
    label: string
    required?: boolean | undefined
    helpText?: string | null | undefined
    /** The running number of a theme that numbers its rows. */
    number?: number | undefined
    /** The validation messages under the control. */
    error?: { id: string | undefined; messages: string[] }
    /** The control is taller than a line, so the label stays at its top. */
    labelTop?: boolean | undefined
    children?: ReactNode | undefined
}

/** The label above the control. */
export function StackedRow({ id, label, required, helpText, error, children }: FieldRowProps) {
    return (
        <div>
            <InputLabel htmlFor={id} value={label} required={required} helpText={helpText} />
            {children}
            <InputError {...error} className="mt-2" />
        </div>
    )
}

/** The label to the left of the control. */
export function InlineRow({ id, label, required, helpText, error, labelTop = false, children }: FieldRowProps) {
    return (
        <div className={labelTop ? 'flex items-start gap-2' : 'flex items-center gap-2'}>
            <InputLabel htmlFor={id} value={label} required={required} helpText={helpText} title={label} className={labelTop ? 'w-36 shrink-0 truncate pt-1 pb-0!' : 'w-36 shrink-0 truncate pb-0!'} />
            <div className="min-w-0 flex-1">
                {children}
                <InputError {...error} className="mt-2" />
            </div>
        </div>
    )
}

export { NumberedRow }
