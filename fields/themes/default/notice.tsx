import type { FieldConfig } from '../../../components/detail/types'

/** A text the form shows, no value; `code` is a value to hand over, such as a password shown once. */
export default function Notice({ field }: { field: FieldConfig & { tone?: string; code?: string | null }; extra?: Record<string, unknown> }) {
    if (field.tone === 'warning') {
        return (
            <div data-noerd-notice className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p>{field.label}</p>
                {field.code && <p className="mt-2 font-mono text-base font-semibold select-all">{field.code}</p>}
            </div>
        )
    }

    return (
        <p data-noerd-notice className="text-sm text-gray-500">
            {field.label}
        </p>
    )
}
