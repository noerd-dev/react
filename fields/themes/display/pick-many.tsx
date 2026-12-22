import { __ } from '../../../runtime/i18n'
import type { FieldConfig } from '../../../components/detail/types'
import type { PickedRecord } from '../default/pick-many'

export default function PickMany({ field, extra }: { field: FieldConfig; extra?: Record<string, unknown> }) {
    const rows = (extra?.rows as PickedRecord[] | undefined) ?? []

    return (
        <div className="flex gap-2 text-sm">
            <div className="w-28 shrink-0 truncate text-gray-500" title={__(field.label ?? '')}>
                {__(field.label ?? '')}
            </div>
            <div className="min-w-0 truncate text-gray-900">{rows.map((row) => row.title).join(', ')}</div>
        </div>
    )
}
