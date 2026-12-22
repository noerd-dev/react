import { useState } from 'react'
import type { ListData } from './types'
import { __ } from '../../runtime/i18n'

function shownRows({ pagination, rows }: ListData): string {
    if ((rows ?? []).length === 0) {
        return __('No entries yet')
    }

    return pagination ? __(':from-:to of :total', { from: pagination.from ?? 0, to: pagination.to ?? 0, total: pagination.total }) : __(':count entries', { count: rows.length })
}

/** Tells a screen reader what the list shows once a search, a filter or another page changed it. */
export default function ListStatus({ list }: { list: ListData }) {
    const text = shownRows(list)
    const [initial] = useState(text)
    const [changed, setChanged] = useState(false)

    if (!changed && text !== initial) {
        setChanged(true)
    }

    return (
        <p role="status" className="sr-only" data-noerd-list-status="">
            {changed ? text : ''}
        </p>
    )
}
