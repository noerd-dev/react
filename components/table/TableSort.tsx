import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import ColumnFilter from './ColumnFilter'
import { useListContext } from '../list/context'
import type { ListColumn } from '../list/types'
import { cx } from '../../runtime/cx'

// Tailwind cannot generate class names at runtime — the YAML `align` maps to literal classes.
const ALIGN_CLASSES: Record<string, string> = { left: 'text-left', center: 'text-center', right: 'text-right' }

/** One header cell of a table list: the sort button and the column filter. */
export default function TableSort({ column, sortField, sortAsc }: { column: ListColumn; sortField: string; sortAsc: boolean }) {
    const { sortBy } = useListContext()

    const alignClass = ALIGN_CLASSES[column.align] ?? 'text-left'

    // 0 takes no share of the width: the column is as narrow as its content (the row menu).
    const width = column.widthPercent > 0 ? `${column.widthPercent}%` : '1px'

    const sorted = sortField === column.field
    const ariaSort = !column.sortable ? undefined : sorted ? (sortAsc ? 'ascending' : 'descending') : 'none'
    const Chevron = sorted && !sortAsc ? ChevronDownIcon : ChevronUpIcon

    return (
        <th
            style={{ width }}
            scope="col"
            aria-sort={ariaSort}
            className={cx(
                'group/th',
                alignClass,
                'border-r last:border-r-0 first:pl-6 sticky top-0 z-10 border-b border-gray-300 bg-brand-navi/75 py-3.5 pr-3 pl-2 text-left text-sm font-semibold text-gray-900 backdrop-blur-sm backdrop-filter',
            )}
        >
            <div className="top-5 flex items-center whitespace-nowrap">
                {column.field !== 'action' && (
                    <>
                        {column.sortable ? (
                            <button
                                type="button"
                                className={cx('group/sort flex cursor-pointer items-center gap-1 text-black', column.align === 'right' ? 'ml-auto flex-row-reverse pr-2' : '')}
                                onClick={() => sortBy(column.field)}
                            >
                                {column.label}
                                <Chevron
                                    className={cx('size-4 shrink-0', sorted ? '' : 'text-gray-500 group-hover/th:opacity-100 group-focus-visible/sort:opacity-100 [@media(hover:hover)]:opacity-0')}
                                />
                            </button>
                        ) : (
                            <span className={cx('text-black', column.align === 'right' ? 'ml-auto pr-2' : '')}> {column.label} </span>
                        )}
                        {column.filter && <ColumnFilter field={column.field} name={column.label} filter={column.filter} align={column.align} />}
                    </>
                )}
            </div>
        </th>
    )
}
