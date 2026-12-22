import ChoiceControl from '../ui/ChoiceControl'
import { useListContext } from '../list/context'
import type { HeaderFilterData } from '../list/types'
import { cx } from '../../runtime/cx'

/** A header filter of the list's scrolling filter strip; its label is the empty choice. */
export default function Picklist({ filter }: { filter: HeaderFilterData }) {
    const { setFilter } = useListContext()

    const active = filter.value !== ''

    return (
        <ChoiceControl
            value={filter.value}
            options={filter.options}
            emptyLabel={filter.label}
            aria-label={filter.label}
            controlClass={cx(
                active ? 'border-2 border-brand-primary' : 'border border-dashed border-zinc-300',
                'truncate rounded-md px-3 h-8 py-1 pr-8 text-sm leading-[1.375rem] focus:outline-none focus:ring-2 focus:ring-brand-border',
            )}
            layoutClass="min-w-36 max-w-48 shrink-0"
            onChange={(value: string) => setFilter(filter.field, value)}
        />
    )
}
