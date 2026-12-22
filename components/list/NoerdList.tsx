import { useEffect, useRef, type FocusEvent, type ReactNode } from 'react'
import { useModalContext } from '../../modal'
import ListHeader from '../table/ListHeader'
import ListSelectionBar from './ListSelectionBar'
import ListTable from './ListTable'
import ListGrid from './ListGrid'
import ListStatus from './ListStatus'
import ObjectAccessDenied from '../detail/ObjectAccessDenied'
import Pagination from '../Pagination'
import PageLayout from '../page/PageLayout'
import { ListProvider, useCreateListContext, type ListCellScope } from './context'
import { isActivatableElement, useListKeyboard } from '../../hooks/useKeyboard'
import { usePolling } from '../../hooks/usePolling'
import { useSurface } from '../../hooks/useSurface'
import { useLatest } from '../../runtime/host'
import type { ListData } from './types'

export interface NoerdListProps {
    list: ListData
    /** Above the rows, inside the scrolling body. */
    children?: ReactNode
    /** A footer row below the list; ticked rows show the bulk actions instead. */
    footer?: ReactNode | (() => ReactNode)
    /** What the page draws itself in the cells of a field. */
    cells?: Record<string, (scope: ListCellScope) => ReactNode>
    empty?: ReactNode
    /** The end of the filter row. */
    toolbar?: ReactNode
    /** Before the buttons of the title row. */
    actions?: ReactNode
}

/** A YAML-driven list in its page chrome; the arrow keys and Enter act only on the list that owns the keys. */
export default function NoerdList({ list: data, children, footer, cells, empty, toolbar, actions }: NoerdListProps) {
    const surface = useSurface()
    const context = useCreateListContext(data, surface, { cells, empty, toolbar, actions })
    const { open, selected, toggleSelected } = context
    const modalContext = useModalContext()

    const isModal = surface.kind === 'modal' && !!modalContext

    // A page draws its list from the prop `list`, as the core sends it.
    usePolling(() => surface.reload({ only: ['list'], background: true }), data.poll)

    const rows = data.rows ?? []
    const latestRows = useLatest(rows)

    const body = useRef<HTMLDivElement>(null)

    const rowElement = (position: number) => body.current?.querySelector<HTMLElement>(`[data-noerd-row="${position}"]`)

    const { selectedRow, setSelectedRow, claim } = useListKeyboard({
        listId: data.listId,
        rowCount: () => latestRows.current.length,
        onEnter: (position: number) => {
            const row = latestRows.current[position]
            if (row) {
                open(row)
            }
        },
        // A list to tick rows in ticks the highlighted one; any other opens it like Enter.
        onSpace: (position: number) => {
            const row = latestRows.current[position]
            if (!row) {
                return
            }
            if (data.multiSelect || data.returnsSelection) {
                toggleSelected(row.id)
            } else {
                open(row)
            }
        },
        // The row after the highlighted one stays in sight too, so the list scrolls before its edge is reached.
        onMove: (position, direction) => {
            rowElement(position + direction)?.scrollIntoView({ block: 'nearest' })
            rowElement(position)?.scrollIntoView({ block: 'nearest' })
        },
    })

    /** A row reached with Tab is the one Enter opens, and the list owns the keys from then on. */
    function onFocus(event: FocusEvent): void {
        claim()
        const position = (event.target as HTMLElement).dataset.noerdRow
        if (position !== undefined) {
            setSelectedRow(Number(position))
        }
    }

    // A link clicked to reach this page keeps the focus and would take Enter from the highlighted row.
    useEffect(() => {
        const focused = document.activeElement
        if (surface.kind === 'page' && focused instanceof HTMLElement && isActivatableElement(focused) && !body.current?.contains(focused) && !focused.closest('[role="dialog"]')) {
            focused.blur()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // The focus follows the arrow keys, once it is on a row.
    useEffect(() => {
        const focused = document.activeElement as HTMLElement | null
        if (focused?.dataset.noerdRow !== undefined && body.current?.contains(focused)) {
            body.current.querySelector<HTMLElement>(`[data-noerd-row="${selectedRow}"]`)?.focus()
        }
    }, [selectedRow])

    const showPagination = !!data.pagination && rows.length > 0
    const selecting = !!data.multiSelect && selected.length > 0
    const footerContent = typeof footer === 'function' ? footer() : footer

    return (
        <ListProvider value={context}>
            <PageLayout
                title={data.title}
                height="fill"
                bodyClass="px-6 overflow-y-auto"
                hasFooter={footerContent !== undefined && footerContent !== null ? true : selecting}
                data-noerd-list={data.listId}
                header={
                    data.header ? (
                        <ListHeader
                            title={data.title}
                            header={data.header}
                            pagination={data.pagination}
                            isModal={isModal}
                            modalTitleId={modalContext?.modalTitleId ?? null}
                            modalControlsClass={modalContext?.modalControlsClass ?? ''}
                        />
                    ) : undefined
                }
                footer={selecting ? <ListSelectionBar /> : (footerContent ?? undefined)}
            >
                {children}
                <ListStatus list={data} />

                {data.objectAccessDenied ? (
                    <ObjectAccessDenied />
                ) : (
                    <div ref={body} data-row-count={rows.length} onMouseEnter={claim} onFocus={onFocus}>
                        {data.description && (
                            <div className="-mx-6 border-b border-gray-300 px-6">
                                <div className="w-full py-6 pr-36 text-sm text-gray-700">{data.description}</div>
                            </div>
                        )}

                        {data.displayMode === 'grid' ? <ListGrid selectedRow={selectedRow} onSelect={setSelectedRow} /> : <ListTable selectedRow={selectedRow} onSelect={setSelectedRow} />}

                        {showPagination && data.pagination && (
                            <div>
                                <Pagination pagination={data.pagination} />
                            </div>
                        )}
                    </div>
                )}
            </PageLayout>
        </ListProvider>
    )
}
