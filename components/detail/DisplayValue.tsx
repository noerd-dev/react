import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import type { FieldConfig } from './types'

/** One row of the display theme; the value arrives formatted from the server. */
export default function DisplayValue({ field }: { field: FieldConfig }) {
    const display = field.resolved?.display ?? { format: 'text', text: '', phone: '' }

    return (
        <div className="flex gap-2 text-sm">
            <div className="w-28 shrink-0 truncate text-gray-500" title={__(field.label ?? '')}>
                {__(field.label ?? '')}
            </div>
            <div className={cx('min-w-0 text-gray-900', { 'whitespace-pre-line': display.format === 'multiline', truncate: display.format !== 'multiline' })}>
                {display.phone !== '' ? (
                    <a href={`tel:${display.phone}`} className="hover:underline">
                        {display.text}
                    </a>
                ) : display.format === 'email' && display.text !== '' ? (
                    <a href={`mailto:${display.text}`} className="hover:underline">
                        {display.text}
                    </a>
                ) : (
                    display.text
                )}
            </div>
        </div>
    )
}
