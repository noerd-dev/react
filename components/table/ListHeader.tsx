import { ChevronDownIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import ActionMenu from '../ui/ActionMenu'
import ActionMenuItem from '../ui/ActionMenuItem'
import PageHeading from '../ui/PageHeading'
import Title from '../ui/Title'
import ListControlsPrimary from './ListControlsPrimary'
import ListControlsSecondary from './ListControlsSecondary'
import HeaderTools from '../ui/HeaderTools'
import ListFilters from './ListFilters'
import ListPaginationNav from './ListPaginationNav'
import ListSearch from './ListSearch'
import { useListContext } from '../list/context'
import type { ListHeaderData, ListPagination } from '../list/types'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

/** The list header: a title row and a filter row, neither of which wraps. */
export default function ListHeader({
    title,
    header,
    pagination,
    isModal,
    modalTitleId,
    modalControlsClass,
}: {
    title: string
    header: ListHeaderData
    pagination: ListPagination | null
    /** The list is the outermost page of a modal: the title names the dialog. */
    isModal: boolean
    modalTitleId: string | null
    modalControlsClass: string
}) {
    const { switchView, slots } = useListContext()

    // noerdScrollShadow: hide the idle scrollbar thumb while nothing overflows.
    const strip = useRef<HTMLDivElement | null>(null)

    const filterCount = header.filters?.length ?? 0

    useEffect(() => {
        const element = strip.current
        if (!element || typeof ResizeObserver === 'undefined') {
            return
        }
        const sync = (): void => {
            element.classList.toggle('noerd-scrollbar-idle', element.scrollWidth <= element.clientWidth)
        }
        sync()
        const observer = new ResizeObserver(sync)
        observer.observe(element)
        Array.from(element.children).forEach((child) => observer.observe(child))

        return () => observer.disconnect()
    }, [header.chips.length, filterCount, header.hasFilters])

    const titleId = isModal && modalTitleId ? modalTitleId : undefined

    return (
        <div>
            <div className="border-b border-gray-300 px-6 py-6">
                <Title row>
                    <span className="contents">
                        <div className="flex w-full min-w-0 items-center">
                            {/* The title never clips its own overflow: the view switcher's dropdown is an absolutely positioned child. */}
                            <div className="min-w-0">
                                {header.views.length > 1 ? (
                                    <ActionMenu
                                        align="left"
                                        width="w-56"
                                        wrapperClass="relative min-w-0"
                                        trigger={({ props }) => (
                                            <PageHeading>
                                                <button
                                                    type="button"
                                                    {...props}
                                                    className="flex min-w-0 max-w-full cursor-pointer items-center gap-1 rounded focus:outline-hidden focus-visible:outline-brand-border focus-visible:outline-2 focus-visible:-outline-offset-2"
                                                    title={__('Switch list view')}
                                                >
                                                    <span id={titleId} className="truncate">
                                                        {title}
                                                    </span>
                                                    {header.totalFormatted !== null && <span className="shrink-0 font-light">({header.totalFormatted})</span>}
                                                    <ChevronDownIcon className="my-auto h-4 w-4 shrink-0 text-gray-500" />
                                                </button>
                                            </PageHeading>
                                        )}
                                    >
                                        {header.views.map((view) => (
                                            <ActionMenuItem key={view.key} active={view.active} onClick={() => switchView(view.key)}>
                                                {view.title}
                                            </ActionMenuItem>
                                        ))}
                                    </ActionMenu>
                                ) : (
                                    <PageHeading id={titleId} className="truncate">
                                        {title} {header.totalFormatted !== null && <span className="font-light"> ({header.totalFormatted}) </span>}
                                    </PageHeading>
                                )}
                            </div>

                            <div className={cx('ml-auto flex shrink-0 items-center gap-2 pl-4', isModal ? modalControlsClass : '')}>
                                <HeaderTools tools={header.tools ?? []} />
                                {slots.actions}
                                <ListControlsSecondary actions={header.secondary} />
                                <ListControlsPrimary actions={header.primary} />
                            </div>
                        </div>
                    </span>
                </Title>
            </div>

            {(header.hasFilterRow || slots.toolbar) && (
                <div className="flex w-full min-w-0 items-center gap-x-2 border-b border-gray-300 px-6 py-2 text-sm font-normal">
                    {header.search && (
                        <div className="shrink-0">
                            <ListSearch shortcut={header.search} />
                        </div>
                    )}

                    {/* overflow-x-scroll keeps the 6px track reserved and -mb-[6px] cancels it out of the layout;
                        p-1 opens room on every side for the controls' focus rings. */}
                    {header.hasFilters && (
                        <div ref={strip} className="noerd-scrollbar noerd-scrollbar-idle -mb-[6px] flex min-w-0 flex-1 items-center gap-x-2 overflow-x-scroll p-1">
                            <ListFilters filters={header.filters ?? []} chips={header.chips} hasClearAll={header.hasClearAll} />
                        </div>
                    )}

                    <div className="ml-auto flex shrink-0 items-center gap-2 pl-2">
                        {slots.toolbar}
                        {pagination && pagination.total > 0 && <ListPaginationNav pagination={pagination} />}
                    </div>
                </div>
            )}
        </div>
    )
}
