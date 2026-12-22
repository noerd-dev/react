import { XIcon } from 'lucide-react'
import Button from '../ui/Button'
import DateDropdown from '../filters/DateDropdown'
import Picklist from '../filters/Picklist'
import { useListContext } from '../list/context'
import type { FilterChip, HeaderFilterData } from '../list/types'
import { __ } from '../../runtime/i18n'

/** The filter controls of a list; every control is `shrink-0`, so the strip scrolls instead of wrapping. */
export default function ListFilters({ filters, chips, hasClearAll }: { filters: HeaderFilterData[]; chips: FilterChip[]; hasClearAll: boolean }) {
    const { clearColumnFilter, clearAllFilters } = useListContext()

    return (
        <>
            {filters.map((filter) =>
                filter.kind === 'date' ? <DateDropdown key={`list-filter-${filter.field}`} filter={filter} /> : <Picklist key={`list-filter-${filter.field}`} filter={filter} />,
            )}

            {chips.map((chip) => (
                <span
                    key={`column-filter-chip-${chip.field}`}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-gray-100 py-0.5 pr-1 pl-2.5 text-xs font-normal whitespace-nowrap text-gray-700"
                >
                    <span className="font-medium">{chip.label}:</span>
                    <span className="max-w-48 truncate">{chip.value}</span>
                    <button type="button" title={__('Clear filter')} className="rounded-full p-0.5 text-gray-500 hover:bg-gray-200 hover:text-gray-700" onClick={() => clearColumnFilter(chip.field)}>
                        <XIcon className="size-3" />
                    </button>
                </span>
            ))}

            {hasClearAll && (
                <Button
                    variant="secondary"
                    size="sm"
                    icon="x"
                    type="button"
                    className="shrink-0 px-1.5"
                    title={__('Clear all filters')}
                    aria-label={__('Clear all filters')}
                    onClick={() => clearAllFilters()}
                />
            )}
        </>
    )
}
