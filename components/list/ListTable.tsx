import { Fragment, useState } from 'react'
import RowMove from './RowMove'
import TableCell from '../table/TableCell'
import TableSort from '../table/TableSort'
import { useListContext } from './context'
import { useOwnsListKeys } from '../../hooks/useKeyboard'
import type { ListGroup, ListRow } from './types'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

/** The table of a list; in a list to pick from, a row click hands the record back. */
export default function ListTable({ selectedRow, onSelect }: { selectedRow: number; onSelect?: (position: number) => void }) {
    const { list, open, isSelected, toggleSelected, toggleAllVisible, moveRow, slots } = useListContext()
    const data = list
    const ownsKeys = useOwnsListKeys(data.listId)

    const rows = (data.rows ?? []) as ListRow[]
    const columns = data.columns ?? []
    const showLineNumbers = !!data.showLineNumbers
    const multiSelect = !!data.multiSelect

    const visibleIds = rows.map((row) => row.id).filter((id) => id !== '')
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => isSelected(id))

    const movable = !!data.reorderUrl
    const leadingColumns = (movable ? 1 : 0) + (multiSelect ? 1 : 0) + (showLineNumbers ? 1 : 0)
    const [dragged, setDragged] = useState<number | null>(null)
    const [target, setTarget] = useState<number | null>(null)

    function drop(): void {
        const [from, to] = [dragged, target]
        setDragged(null)
        setTarget(null)

        if (from !== null && to !== null) {
            void moveRow(from, to)
        }
    }

    /** The group that starts with this row. */
    function groupAt(index: number): ListGroup | null {
        const key = rows[index]?.group

        return key === null || key === undefined || rows[index - 1]?.group === key ? null : ((data.groups ?? []).find((group) => group.key === key) ?? null)
    }

    const visibleGroups = rows.map((_, index) => groupAt(index))

    function openRow(row: ListRow): void {
        onSelect?.(row.position)
        open(row)
    }

    const stop = (event: { stopPropagation(): void }): void => event.stopPropagation()

    return (
        <div className="min-w-full pb-2 align-middle">
            <div>
                <div className="flow-root">
                    <div className="-mx-6 -my-2">
                        <div className="inline-block min-w-full py-2 pb-0 align-middle">
                            <table aria-label={data.title} className="min-w-full border-separate border-spacing-0">
                                <thead>
                                    <tr>
                                        {movable && <th scope="col" className="bg-brand-navi/75 sticky top-0 z-10 w-8 border-r border-b border-gray-300 backdrop-blur-sm backdrop-filter"></th>}
                                        {showLineNumbers && (
                                            <th scope="col" className="bg-brand-navi/75 sticky top-0 z-10 w-12 border-r border-b border-gray-300 px-2 py-3.5 backdrop-blur-sm backdrop-filter"></th>
                                        )}
                                        {multiSelect && (
                                            <th scope="col" className="bg-brand-navi/75 sticky top-0 z-10 w-10 border-r border-b border-gray-300 px-3 py-3.5 backdrop-blur-sm backdrop-filter">
                                                <div className="flex items-center justify-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={allVisibleSelected}
                                                        aria-label={__('Select all rows on this page')}
                                                        className="text-brand-primary focus:ring-brand-border block h-4 w-4 cursor-pointer rounded border-gray-300"
                                                        onChange={() => toggleAllVisible()}
                                                    />
                                                </div>
                                            </th>
                                        )}
                                        {columns.map((column) => (
                                            <TableSort key={`th-${column.field}`} column={column} sortField={data.sortField ?? 'id'} sortAsc={!!data.sortAsc} />
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row, index) => {
                                        const group = visibleGroups[index]

                                        return (
                                            <Fragment key={`row-${data.listId}-${row.key}`}>
                                                {group && (
                                                    <tr data-noerd-group className="bg-gray-50 text-sm font-semibold">
                                                        {leadingColumns > 0 && <td colSpan={leadingColumns} className="border-b border-gray-300"></td>}
                                                        {columns.map((_, columnIndex) => (
                                                            <td
                                                                key={`group-${columnIndex}`}
                                                                className={cx('border-b border-gray-300 px-1.5 py-2 first:pl-6', {
                                                                    'text-right': columnIndex > 0 && group.summary?.[columnIndex]?.alignRight,
                                                                })}
                                                            >
                                                                {columnIndex === 0 ? (
                                                                    <>
                                                                        {group.label} {group.count !== null && <span className="font-light">({group.count})</span>}
                                                                    </>
                                                                ) : (
                                                                    (group.summary?.[columnIndex]?.text ?? '')
                                                                )}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                )}
                                                <tr
                                                    tabIndex={0}
                                                    data-noerd-row={row.position}
                                                    className={cx(
                                                        'group hover:bg-brand-navi-hover scroll-mt-14 cursor-pointer border border-black/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-border',
                                                        {
                                                            'bg-gray-100!': selectedRow === row.position,
                                                            'outline-brand-border outline-2 -outline-offset-2': ownsKeys && selectedRow === row.position,
                                                            'opacity-50': dragged === index,
                                                            'outline-brand-border outline-2': target === index && dragged !== index,
                                                        },
                                                    )}
                                                    onClick={() => openRow(row)}
                                                    onDragOver={(event) => {
                                                        if (dragged !== null) {
                                                            event.preventDefault()
                                                            setTarget(index)
                                                        }
                                                    }}
                                                    onDrop={(event) => {
                                                        event.preventDefault()
                                                        drop()
                                                    }}
                                                >
                                                    {movable && (
                                                        <td className="w-8 border-r border-b border-gray-300 text-center" onClick={stop}>
                                                            <RowMove
                                                                isFirst={index === 0}
                                                                isLast={index === rows.length - 1}
                                                                onMove={(by) => void moveRow(index, index + by)}
                                                                onDragStart={() => setDragged(index)}
                                                                onDragEnd={() => {
                                                                    setDragged(null)
                                                                    setTarget(null)
                                                                }}
                                                            />
                                                        </td>
                                                    )}
                                                    {showLineNumbers && <td className="w-12 border-r border-b border-gray-300 px-2 py-1 text-right text-xs text-gray-400 select-none">{index + 1}</td>}
                                                    {multiSelect && (
                                                        <td className="w-10 border-r border-b border-gray-300 px-3 py-1 text-center" onClick={stop}>
                                                            <div className="flex items-center justify-center">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isSelected(row.id)}
                                                                    aria-label={__('Select row :number', { number: index + 1 })}
                                                                    className="text-brand-primary focus:ring-brand-border block h-4 w-4 cursor-pointer rounded border-gray-300"
                                                                    onChange={() => toggleSelected(row.id)}
                                                                />
                                                            </div>
                                                        </td>
                                                    )}
                                                    {row.cells.map((cell, columnIndex) => (
                                                        <TableCell
                                                            key={`cell-${row.key}-${columnIndex}`}
                                                            cell={cell}
                                                            column={columns[columnIndex]!}
                                                            row={row}
                                                            cellId={`${data.listId || 'list'}-${columnIndex}-${row.position}`}
                                                        />
                                                    ))}
                                                </tr>
                                            </Fragment>
                                        )
                                    })}
                                    {rows.length === 0 && (
                                        <tr>
                                            <td colSpan={columns.length + leadingColumns} className="border-b border-black/10 px-6 py-12 text-center">
                                                {slots.empty ? slots.empty : <p className="text-sm text-gray-500">{__('No entries yet')}</p>}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                                {data.summary && data.summary.length > 0 && (
                                    <tfoot>
                                        <tr className="bg-gray-50 font-semibold">
                                            {movable && <td className="border-t-2 border-r border-b border-gray-300"></td>}
                                            {showLineNumbers && <td className="border-t-2 border-r border-b border-gray-300 px-2 py-2"></td>}
                                            {multiSelect && <td className="border-t-2 border-r border-b border-gray-300 px-2 py-2"></td>}
                                            {data.summary.map((summaryCell, columnIndex) => (
                                                <td
                                                    key={`summary-${columnIndex}`}
                                                    className={cx('border-t-2 border-b border-r border-gray-300 py-2 px-1.5 first:pl-6 text-sm', { 'text-right': summaryCell.alignRight })}
                                                >
                                                    {summaryCell.text !== null && summaryCell.text}
                                                </td>
                                            ))}
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
