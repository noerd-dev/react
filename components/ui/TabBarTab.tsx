import type { ComponentProps, ReactNode } from 'react'
import { TabsTab } from '@ui-sdk/react/tabs'

/** The look of a tab whose caller names no classes: a segment of the segmented control. */
export const TAB_BAR_TAB_CLASS =
    'cursor-pointer rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-brand-border focus-visible:outline-none data-selected:bg-white data-selected:text-zinc-900 data-selected:shadow-xs'

/** One tab of a TabBar; `hidden` marks a tab the page hides, which the arrow keys skip. */
export default function TabBarTab({
    value,
    hidden = false,
    className,
    tabIndex,
    children,
    ...attrs
}: Omit<ComponentProps<typeof TabsTab>, 'value' | 'hidden' | 'disabled' | 'tabIndex' | 'children'> & {
    /** The tab's value: what TabBar `selected` names and `onSelect` reports. */
    value: string
    /** The page hides the tab right now. */
    hidden?: boolean
    /** -1 takes the open tab out of the Tab order; the library names its own otherwise. */
    tabIndex?: -1 | undefined
    children?: ReactNode
}) {
    return (
        <TabsTab
            {...attrs}
            {...(tabIndex === undefined ? {} : { render: (props: ComponentProps<'button'>) => <button {...props} tabIndex={tabIndex} /> })}
            className={className ?? TAB_BAR_TAB_CLASS}
            value={value}
            disabled={hidden}
            data-noerd-tab=""
        >
            {children}
        </TabsTab>
    )
}
