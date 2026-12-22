import { useLayoutEffect, type ReactNode } from 'react'
import { useStandalonePageChrome, usePageChrome } from '../../hooks/usePageChrome'
import { useWatched } from '../../runtime/host'
import { cx } from '../../runtime/cx'

/** An inactive panel stays mounted and `inert`, so its fields keep their state. */
export default function TabPanel({ tab, show = true, children }: { tab: string; show?: boolean; children?: ReactNode | ((scope: { active: boolean }) => ReactNode) }) {
    const standalone = useStandalonePageChrome()
    const page = usePageChrome() ?? standalone
    const { wiring } = page
    const active = page.currentTab === tab

    const labelled = useWatched(() => wiring.tabs.keys.includes(tab))

    useLayoutEffect(() => {
        wiring.panels.add(tab)

        return () => wiring.panels.remove(tab)
    }, [wiring, tab])

    return (
        <div
            style={show ? undefined : { display: 'none' }}
            id={wiring.panelId(tab)}
            role={labelled ? 'tabpanel' : undefined}
            aria-labelledby={labelled ? wiring.tabId(tab) : undefined}
            inert={!active || undefined}
            data-noerd-tab-panel={tab}
            className={cx('-mx-6 -mb-8 min-h-0 overflow-y-auto px-6 pb-8', active ? 'visible' : 'invisible pointer-events-none')}
        >
            {typeof children === 'function' ? children({ active }) : children}
        </div>
    )
}
