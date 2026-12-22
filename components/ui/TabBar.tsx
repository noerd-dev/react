import type { ReactNode } from 'react'
import { Tabs, TabsList } from '@ui-sdk/react/tabs'

/** The look of a bar whose caller names no classes: a segmented control. */
export const TAB_BAR_LIST_CLASS = 'inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1'

/** A controlled row of tabs on the UI library's Tabs; the panels stay the caller's own. */
export default function TabBar({
    selected,
    label,
    activation = 'automatic',
    listClass = null,
    onSelect,
    children,
}: {
    /** The value of the open tab; `null` selects nothing. */
    selected: string | null
    /** The accessible name of the tab list. */
    label: string
    /** `automatic`: the arrows select; `manual`: Enter or Space selects. */
    activation?: 'automatic' | 'manual'
    /** Classes of the tab list; null draws the segmented control, '' leaves the list unstyled. */
    listClass?: string | null
    onSelect?: (value: string) => void
    children?: ReactNode
}) {
    function onValueChange(value: string | null): void {
        if (value !== null) {
            onSelect?.(value)
        }
    }

    return (
        <Tabs value={selected} activation={activation} data-noerd-tab-bar="" onValueChange={onValueChange}>
            <TabsList aria-label={label} className={listClass ?? TAB_BAR_LIST_CLASS}>
                {children}
            </TabsList>
        </Tabs>
    )
}
