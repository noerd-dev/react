import { useLayoutEffect, type ReactNode } from 'react'
import { Link } from '@inertiajs/react'
import TabBar from '../ui/TabBar'
import TabBarTab from '../ui/TabBarTab'
import { useBesideTabIndex } from '../ui/context'
import TabCount from './TabCount'
import { useConditions } from '../../hooks/useConditions'
import { useStandalonePageChrome, usePageChrome } from '../../hooks/usePageChrome'
import { useWatched } from '../../runtime/host'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import type { TabEntry } from './types'

const tabClass =
    'mr-6 -mb-[1px] cursor-pointer border-b-2 border-transparent text-gray-600 hover:border-gray-500 focus:outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-brand-border'

/** The tab bar of a form: field panels, embedded pages and links; the page chrome holds the open tab. */
export default function Tabs({ tabs, actions }: { tabs: TabEntry[]; actions?: ReactNode }) {
    const standalone = useStandalonePageChrome()
    const page = usePageChrome() ?? standalone
    const { wiring } = page
    const panels = useWatched(() => wiring.panels.keys)
    const visible = useConditions()
    const tabIndex = useBesideTabIndex()

    const barTabs = tabs.filter((tab) => tab.kind !== 'link')

    const first = tabs.findIndex((tab) => tab.kind !== 'link')
    const leadingLinks = tabs.filter((tab, index) => tab.kind === 'link' && (first === -1 || index < first))
    const trailingLinks = tabs.filter((tab) => tab.kind === 'link' && !leadingLinks.includes(tab))

    const activation = tabs.some((tab) => tab.kind === 'embed') ? 'manual' : 'automatic'

    const barKeys = barTabs.map((tab) => tab.key).join('\n')

    useLayoutEffect(() => {
        wiring.tabs.replace(barKeys === '' ? [] : barKeys.split('\n'))
    }, [wiring, barKeys])

    useLayoutEffect(() => () => wiring.tabs.replace([]), [wiring])

    const isOpen = (tab: TabEntry): boolean => page.currentTab === tab.key
    const shown = (tab: TabEntry) => (visible(tab.show) ? undefined : { display: 'none' })

    const links = (entries: TabEntry[]) =>
        entries.length > 0 && (
            <div className="inline-block" data-noerd-tab-links>
                {entries.map((tab) => (
                    <div key={tab.key} style={shown(tab)} className="inline-flex">
                        {tab.url && (
                            <Link href={tab.url} tabIndex={tabIndex} className={tabClass}>
                                <span className="inline-flex items-center border-b-2 border-transparent p-0 py-3 text-sm">
                                    {tab.label}
                                    <TabCount count={tab.count} />
                                </span>
                            </Link>
                        )}
                    </div>
                ))}
            </div>
        )

    if (tabs.length === 0) {
        return null
    }

    return (
        <div className="w-full shrink-0 pb-6">
            <div className="flex w-full border-b border-gray-300">
                {links(leadingLinks)}

                {barTabs.length > 0 && (
                    <TabBar selected={page.currentTab || null} activation={activation} label={__('Tabs')} listClass="" onSelect={(tab: string) => page.selectTab(tab)}>
                        {barTabs.map((tab) => (
                            <div key={tab.key} style={shown(tab)} className="inline-flex">
                                <TabBarTab
                                    value={tab.key}
                                    hidden={!visible(tab.show)}
                                    tabIndex={tabIndex}
                                    id={wiring.tabId(tab.key)}
                                    aria-controls={panels.includes(tab.key) ? wiring.panelId(tab.key) : undefined}
                                    className={cx(tabClass, { 'border-brand-primary! text-black!': isOpen(tab) })}
                                >
                                    <span className="inline-flex items-center border-b-2 border-transparent p-0 py-3 text-sm">
                                        {tab.label}
                                        <TabCount count={tab.count} />
                                        {page.errorTabs.includes(tab.key) && (
                                            <span data-noerd-tab-error className="ml-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-red-600">
                                                <span className="sr-only">{__('Contains errors')}</span>
                                            </span>
                                        )}
                                    </span>
                                </TabBarTab>
                            </div>
                        ))}
                    </TabBar>
                )}

                {links(trailingLinks)}

                {actions && <div className="ml-auto flex shrink-0 items-center gap-2 self-center pl-4">{actions}</div>}
            </div>
        </div>
    )
}
