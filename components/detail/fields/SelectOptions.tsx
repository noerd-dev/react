import { __ } from '../../../runtime/i18n'
import { isEmptyChoice, normalizeChoices } from '../../../core/choice'
import type { SelectOption } from '../types'

/** The options of a native select; without a matching option the browser would show the first one as selected. */
export default function SelectOptions({
    options = [],
    value,
    placeholder = null,
}: {
    options?: Array<SelectOption | string | number> | Record<string, unknown> | null
    value?: unknown
    placeholder?: string | null
}) {
    // The label is translated, the submitted value never is.
    const rows = normalizeChoices(options, __)

    const isEmptySelection = isEmptyChoice(value)
    const hasUnlistedValue = !isEmptySelection && !rows.some((row) => row.value === String(value))

    return (
        <>
            {(isEmptySelection || placeholder) && <option value="">{placeholder ? __(placeholder) : ''}</option>}
            {hasUnlistedValue && <option value={String(value)}>{String(value)}</option>}
            {rows.map((row) => (
                <option key={row.value} value={row.value}>
                    {row.label}
                </option>
            ))}
        </>
    )
}
