import { cx } from '../../runtime/cx'
import InputError from '../ui/InputError'
import InputLabel from '../ui/InputLabel'
import type { FieldRowProps } from './rows'

/** The running number, the label to its right and the control on a tinted row. */
export default function NumberedRow({ id, label, required, helpText, number, error, labelTop = false, children }: FieldRowProps) {
    return (
        <div className={cx('flex w-full gap-3 rounded-sm bg-zinc-100 px-2 py-1.5', labelTop ? 'items-start' : 'items-center')}>
            <div className={cx('w-8 shrink-0 text-right text-sm text-zinc-500 tabular-nums', labelTop ? 'pt-1' : '')}>{number}</div>

            <InputLabel
                htmlFor={id}
                value={label}
                required={required}
                helpText={helpText}
                title={label}
                className={cx('min-w-0 flex-1 truncate pb-0! text-right font-normal!', labelTop ? 'pt-1' : '')}
            />

            <div className="w-1/2 shrink-0">
                {children}
                <InputError {...error} className="mt-2" />
            </div>
        </div>
    )
}
