import { Fragment, type ChangeEvent } from 'react'
import CellPreview from './CellPreview'
import RowActionMenu from '../table/RowActionMenu'
import Badge from '../ui/Badge'
import { useListContext } from './context'
import { useOwnsListKeys } from '../../hooks/useKeyboard'
import type { ListCell, ListRow } from './types'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

// Literal classes: Tailwind cannot generate a class name at runtime.
const GRID_CLASSES: Record<number, string> = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
    6: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
}

/** The text a cell shows on a card; '' for none. */
function textOf(cell: ListCell): string {
    if (cell.kind === 'bool' || cell.kind === 'boolCheck') {
        return ''
    }

    return cell.badgeWithText?.text || cell.badgeWithText?.badge || cell.coloredText?.text || cell.text || ''
}

interface Card {
    row: ListRow
    preview: ListCell['preview'] | null
    title: string
    lines: Array<{ text: string; badge: boolean; color: string | null }>
    actions: ListCell['actions']
}

/** The rows of a list as cards (`displayMode: grid`). */
export default function ListGrid({ selectedRow, onSelect }: { selectedRow: number; onSelect?: (position: number) => void }) {
    const { list, open, sortTo, sortByDefault, isSelected, toggleSelected } = useListContext()
    const data = list
    const ownsKeys = useOwnsListKeys(data.listId)

    const rows = (data.rows ?? []) as ListRow[]
    const multiSelect = !!data.multiSelect
    const sortable = (data.columns ?? []).filter((column) => column.sortable)
    // A list may start sorted by a field no card shows: that is the default order, not the first one offered.
    const sortValue = sortable.some((column) => column.field === data.sortField) ? `${data.sortField}:${data.sortAsc ? 'asc' : 'desc'}` : ''
    const gridClass = GRID_CLASSES[data.gridColumns ?? 4] ?? GRID_CLASSES[4]

    const cards: Card[] = rows.map((row) => {
        const preview = row.cells.find((cell) => cell.kind === 'preview' && cell.preview)?.preview ?? null
        const actions = row.cells.find((cell) => cell.kind === 'rowActions')?.actions ?? []
        const texts = row.cells
            .filter((cell) => cell.kind !== 'preview' && cell.kind !== 'rowActions')
            .map((cell) => ({ text: textOf(cell), badge: cell.kind === 'badge', color: cell.color ?? null }))
            .filter((entry) => entry.text !== '')

        return { row, preview, title: texts[0]?.text ?? '', lines: texts.slice(1), actions }
    })

    function openCard(row: ListRow): void {
        onSelect?.(row.position)
        open(row)
    }

    function changeSort(event: ChangeEvent<HTMLSelectElement>): void {
        const [field, direction] = event.target.value.split(':')

        if (field) {
            sortTo(field, direction !== 'desc')
        } else {
            sortByDefault()
        }
    }

    return (
        <div className="pt-4 pb-2">
            {sortable.length > 0 && (
                <div className="mb-3 flex justify-end">
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                        {__('Sort by')}
                        <select value={sortValue} className="rounded-md border-gray-300 py-1 text-sm" data-grid-sort onChange={changeSort}>
                            <option value="">{__('Default')}</option>
                            {sortable.map((column) => (
                                <Fragment key={column.field}>
                                    <option value={`${column.field}:asc`}>{column.label} ↑</option>
                                    <option value={`${column.field}:desc`}>{column.label} ↓</option>
                                </Fragment>
                            ))}
                        </select>
                    </label>
                </div>
            )}

            {cards.length > 0 ? (
                <div className={cx('grid gap-4', gridClass)}>
                    {cards.map((card) => (
                        <div
                            key={`card-${data.listId}-${card.row.key}`}
                            className={cx(
                                'group relative cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white hover:border-gray-400 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-border',
                                { 'ring-brand-primary ring-2': ownsKeys && selectedRow === card.row.position },
                            )}
                            role="group"
                            aria-label={card.title || undefined}
                            tabIndex={0}
                            data-grid-card
                            data-noerd-row={card.row.position}
                            onClick={() => openCard(card.row)}
                        >
                            {card.preview && <CellPreview preview={card.preview} large className="border-b border-gray-200" />}

                            {multiSelect && (
                                <div className="absolute top-2 left-2" onClick={(event) => event.stopPropagation()}>
                                    <input
                                        type="checkbox"
                                        checked={isSelected(card.row.id)}
                                        aria-label={__('Select row :number', { number: card.row.position + 1 })}
                                        className="text-brand-primary focus:ring-brand-border h-4 w-4 cursor-pointer rounded border-gray-300 bg-white"
                                        onChange={() => toggleSelected(card.row.id)}
                                    />
                                </div>
                            )}

                            {card.actions && card.actions.length > 0 && (
                                <div className="absolute top-2 right-2 rounded bg-white/90" onClick={(event) => event.stopPropagation()}>
                                    <RowActionMenu actions={card.actions} rowId={card.row.id} />
                                </div>
                            )}

                            <div className="space-y-1 p-3">
                                <p className="truncate text-sm font-semibold" title={card.title}>
                                    {card.title}
                                </p>
                                {card.lines.map((line, index) =>
                                    line.badge ? (
                                        <Badge key={index} color={line.color}>
                                            {line.text}
                                        </Badge>
                                    ) : (
                                        <p key={index} className="truncate text-xs text-gray-600" title={line.text}>
                                            {line.text}
                                        </p>
                                    ),
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="px-6 py-12 text-center">
                    <p className="text-sm text-gray-500">{__('No entries yet')}</p>
                </div>
            )}
        </div>
    )
}
