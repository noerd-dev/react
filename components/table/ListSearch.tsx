import { useRef, useState, type KeyboardEvent } from 'react'
import TextInput from '../ui/TextInput'
import { useListContext } from '../list/context'
import { useShortcut } from '../../hooks/useKeyboard'
import { useSearchTerm } from '../../hooks/useSearchTerm'
import type { ListShortcut } from '../list/types'
import { __ } from '../../runtime/i18n'

/** The list's search field, debounced 300 ms. */
export default function ListSearch({ shortcut }: { shortcut: ListShortcut }) {
    const { list, search: searchFor } = useListContext()
    const [searchFocused, setSearchFocused] = useState(false)
    const [search, setSearch] = useSearchTerm(list.search ?? '', searchFor)
    const input = useRef<HTMLInputElement | null>(null)

    useShortcut(shortcut.shortcut, () => input.current?.focus())

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
        if (event.key === 'Escape' && searchFocused) {
            event.preventDefault()
            event.stopPropagation()
            input.current?.blur()

            return
        }

        // The down arrow leaves the field for the first row, where Enter and the arrow keys go on.
        if (event.key === 'ArrowDown' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            const firstRow = input.current?.closest('[data-noerd-list]')?.querySelector<HTMLElement>('[data-noerd-row="0"]')
            if (firstRow) {
                event.preventDefault()
                firstRow.focus()
            }
        }
    }

    return (
        <div className="relative w-40 shrink-0 sm:w-56">
            <TextInput
                ref={input}
                value={search}
                onChange={setSearch}
                placeholder={__('Search')}
                type="text"
                className="mt-0 h-8 w-full pr-8"
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onKeyDown={onKeyDown}
            />
            {/* The shortcut badge only advertises a keyboard affordance, so it stays on keyboard widths. */}
            <kbd
                style={searchFocused ? { display: 'none' } : undefined}
                className="pointer-events-none absolute top-1/2 right-1.5 hidden -translate-y-1/2 rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500 lg:block"
            >
                {shortcut.badge}
            </kbd>
        </div>
    )
}
