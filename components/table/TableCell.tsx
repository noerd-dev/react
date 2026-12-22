import { Suspense, type MouseEvent } from 'react'
import { CircleCheckIcon, CircleXIcon } from 'lucide-react'
import PartErrorBoundary from '../PartErrorBoundary'
import PartLoading from '../PartLoading'
import Badge from '../ui/Badge'
import Icon from '../ui/Icon'
import { colorClasses } from '../ui/colors'
import RowActionMenu from './RowActionMenu'
import CellPreview from '../list/CellPreview'
import CellEditor from './CellEditor'
import { cellRenderer, useListContext } from '../list/context'
import type { ListCell, ListColumn, ListRow } from '../list/types'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

/** One cell of a table list; stopping the event keeps the row click from firing a second time. */
export default function TableCell({
    cell,
    column,
    row,
    cellId,
}: {
    cell: ListCell
    column: ListColumn
    row: ListRow
    /** `{listId}-{column}-{row}`: unique across every list on the page. */
    cellId: string
}) {
    const { open, follow, slots } = useListContext()

    /** What the page of the list draws itself (`cells[field]`). */
    const slot = slots.cells?.[column.field]
    const Renderer = cellRenderer(cell.renderer)

    /** A long text is cut at the share of the width the column has, never makes it wider. */
    const textClass = column.widthPercent > 0 ? 'truncate contain-inline-size' : 'whitespace-nowrap'

    function click(): void {
        open(row)
    }

    function press(event: MouseEvent): void {
        event.stopPropagation()
        event.preventDefault()
        click()
    }

    const stop = (event: MouseEvent): void => event.stopPropagation()

    function content() {
        if (slot) {
            return (
                <div
                    className="cursor-pointer px-1.5 py-0.5 text-sm"
                    onClick={(event) => {
                        event.stopPropagation()
                        click()
                    }}
                >
                    {slot({ cell, row, column })}
                </div>
            )
        }

        if (column.edit && row.updateUrl) {
            return <CellEditor cell={cell} column={column} row={row} cellId={cellId} />
        }

        if (cell.kind === 'rowActions') {
            return (
                <div className="mx-1 flex" onClick={stop}>
                    {cell.actions && cell.actions.length > 0 && <RowActionMenu actions={cell.actions} rowId={row.id} />}
                </div>
            )
        }

        // A registered `cell:` renderer draws the content; row click, alignment and padding stay the core's.
        if (Renderer && cell.renderer) {
            return (
                <div className={cx('flex cursor-pointer items-center px-1.5 py-0.5', { 'justify-end': column.align === 'right', 'justify-center': column.align === 'center' })} onClick={press}>
                    <PartErrorBoundary fallback={cell.renderer.text}>
                        <Suspense fallback={<PartLoading />}>
                            <Renderer value={cell.renderer.value} text={cell.renderer.text} row={cell.renderer.row} column={cell.renderer.column} />
                        </Suspense>
                    </PartErrorBoundary>
                </div>
            )
        }

        if (cell.kind === 'bool' || (cell.kind === 'boolCheck' && cell.truthy)) {
            return (
                <div className="flex shrink-0 justify-start px-3">
                    {cell.truthy ? <CircleCheckIcon className="h-6 w-6 text-green-600" aria-hidden="true" /> : <CircleXIcon className="h-6 w-6 text-red-600" aria-hidden="true" />}
                    <span className="sr-only">{cell.truthy ? __('Yes') : __('No')}</span>
                </div>
            )
        }

        if (cell.kind === 'boolCheck') {
            return null
        }

        // Rendered as text, not as <input type="date">: the browser would localise a date input by ITS locale.
        if (cell.kind === 'date') {
            return cell.text ? (
                <span id={`cell-${cellId}`} className="cursor-pointer px-1.5 py-0.5 text-sm" onClick={press}>
                    {cell.text}
                </span>
            ) : null
        }

        if (cell.kind === 'datetime') {
            return cell.text ? (
                <span className="cursor-pointer px-1.5 py-0.5 text-sm" onClick={press}>
                    {cell.text}
                </span>
            ) : null
        }

        if (cell.kind === 'number' || cell.kind === 'currency') {
            return (
                <div id={`cell-${cellId}`} className={cx('cursor-pointer px-1.5 py-0.5 text-right text-sm', textClass)} onClick={press}>
                    {cell.text}
                </div>
            )
        }

        if (cell.kind === 'badge' || cell.kind === 'relationBadge') {
            return (
                <div className="flex cursor-pointer items-center px-1.5" onClick={press}>
                    {cell.text !== '' && <Badge color={cell.color}>{cell.text}</Badge>}
                </div>
            )
        }

        if (cell.kind === 'customAttribute') {
            return (
                <div className="flex cursor-pointer items-center" onClick={press}>
                    <span className="w-full px-1.5 py-0.5 text-sm">{cell.text}</span>
                </div>
            )
        }

        if (cell.kind === 'badgeWithText' && cell.badgeWithText) {
            return (
                <div className="flex cursor-pointer items-center gap-2 px-1.5 py-0.5" onClick={press}>
                    {cell.badgeWithText.badge !== '' && <Badge variant={cell.badgeWithText.variant}>{cell.badgeWithText.badge}</Badge>}
                    {cell.badgeWithText.text !== '' && <span className="text-sm text-gray-600">{cell.badgeWithText.text}</span>}
                </div>
            )
        }

        if (cell.kind === 'preview') {
            return (
                <div className="flex cursor-pointer items-center px-1.5 py-0.5" onClick={press}>
                    {cell.preview && <CellPreview preview={cell.preview} />}
                </div>
            )
        }

        if (cell.kind === 'relationLink') {
            if (cell.text && cell.link) {
                const link = cell.link

                return (
                    <button
                        type="button"
                        title={cell.text}
                        className="ml-1.5 inline-flex max-w-[calc(100%-0.75rem)] min-w-0 cursor-pointer items-center rounded bg-brand-primary/10 px-2 py-1 text-xs font-medium text-brand-primary transition-colors hover:bg-brand-primary/20"
                        onClick={(event) => {
                            event.stopPropagation()
                            follow(link)
                        }}
                    >
                        <span className="truncate">{cell.text}</span>
                    </button>
                )
            }

            return cell.text ? (
                <span className="block truncate px-1.5 py-0.5 text-sm" title={cell.text}>
                    {cell.text}
                </span>
            ) : null
        }

        if (cell.kind === 'coloredText' && cell.coloredText) {
            const colored = cell.coloredText

            return (
                <div className="inline-flex max-w-full min-w-0 cursor-pointer items-center gap-1.5 px-1.5 py-0.5" onClick={press}>
                    {colored.prefix !== '' && <span className="shrink-0 text-sm text-gray-400">{colored.prefix}</span>}
                    {colored.text !== '' && (
                        <span
                            title={colored.text}
                            className={cx('truncate', colored.color ? ['rounded px-2 py-1 text-xs font-medium transition-colors', colorClasses(colored.color).text] : 'text-sm')}
                        >
                            {colored.text}
                        </span>
                    )}
                    {colored.icon && <Icon name={colored.icon} className={cx('h-4 w-4 shrink-0', colorClasses(colored.color).icon)} />}
                </div>
            )
        }

        return (
            <div
                id={`cell-${cellId}`}
                title={column.translatable ? __('This field is translatable. The value belongs to the language selected in the language switcher.') : undefined}
                className={cx('cursor-pointer px-1.5 py-0.5 text-sm', textClass)}
                onClick={press}
            >
                {cell.text}
            </div>
        )
    }

    return <td className={cx('border-r border-b border-gray-300 py-1 first:pl-4 last:border-r-0', column.translatable ? 'bg-sky-50 group-hover:bg-transparent' : '')}>{content()}</td>
}
