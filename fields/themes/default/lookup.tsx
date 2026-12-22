import InputLabel from '../../../components/ui/InputLabel'
import { __ } from '../../../runtime/i18n'
import type { FieldConfig } from '../../../components/detail/types'

/** The answer of a lookup, read on the server; nothing is stored. */
export default function Lookup({ field, extra }: { field: FieldConfig; extra?: { value?: string | null } }) {
    return (
        <div data-noerd-lookup>
            <InputLabel value={__(field.label ?? '')} />
            <p className="min-h-8 py-1.5 text-sm text-gray-900">{extra?.value ?? '–'}</p>
        </div>
    )
}
