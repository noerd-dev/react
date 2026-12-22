import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useListContext } from '../list/context'
import type { ListPagination } from '../list/types'
import { __ } from '../../runtime/i18n'

const buttonClasses =
    'my-auto inline-flex cursor-pointer items-center justify-center gap-2 transition focus:outline-hidden focus:ring-2 focus:ring-offset-2 disabled:opacity-25 aria-disabled:cursor-default aria-disabled:opacity-25 rounded-sm h-8 w-8 border border-gray-300 text-gray-700 hover:bg-gray-100 focus:ring-brand-primary/80'

/** The pagination summary with previous and next, used in the filter row and the footer. */
export default function ListPaginationNav({ pagination }: { pagination: ListPagination }) {
    const { loading, setPage } = useListContext()

    function turn(step: number): void {
        if (!loading) {
            setPage(pagination.currentPage + step)
        }
    }

    return (
        <div className="flex shrink-0 items-center gap-2">
            <span className="hidden whitespace-nowrap text-sm font-normal text-gray-700 tabular-nums sm:inline">{pagination.summary}</span>
            <button
                type="button"
                className={buttonClasses}
                disabled={pagination.onFirstPage}
                aria-disabled={loading || undefined}
                title={__('Previous')}
                aria-label={__('Previous')}
                onClick={() => turn(-1)}
            >
                <ChevronLeftIcon className="w-4 h-4" aria-hidden="true" />
            </button>
            <button type="button" className={buttonClasses} disabled={!pagination.hasMorePages} aria-disabled={loading || undefined} title={__('Next')} aria-label={__('Next')} onClick={() => turn(1)}>
                <ChevronRightIcon className="w-4 h-4" aria-hidden="true" />
            </button>
        </div>
    )
}
