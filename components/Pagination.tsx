import ListPaginationNav from './table/ListPaginationNav'
import { useListContext } from './list/context'
import type { ListPagination } from './list/types'
import { __ } from '../runtime/i18n'

/** The pagination footer of a list. */
export default function Pagination({ pagination }: { pagination: ListPagination }) {
    const { setPerPage } = useListContext()

    return (
        <div>
            <nav role="navigation" aria-label={__('Pagination Navigation')} className="flex items-center justify-between py-3">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                    <span className="whitespace-nowrap">{__('Rows per page')}</span>
                    <select
                        value={String(pagination.perPage)}
                        onChange={(event) => setPerPage(Number(event.target.value))}
                        className="focus:border-brand-primary focus:ring-brand-primary h-8 cursor-pointer rounded-md border-gray-300 py-1 pr-7 pl-2 text-sm text-gray-700"
                    >
                        {pagination.perPageOptions.map((size) => (
                            <option key={size} value={String(size)}>
                                {size}
                            </option>
                        ))}
                    </select>
                </label>

                <div className="ml-auto">
                    <ListPaginationNav pagination={pagination} />
                </div>
            </nav>
        </div>
    )
}
