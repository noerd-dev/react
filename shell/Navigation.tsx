import { Fragment, useEffect, useRef, useState } from 'react'
import Icon from '../components/ui/Icon'
import { useDraft } from '../hooks/useDraft'
import { useShell } from '../hooks/useShell'
import { cx } from '../runtime/cx'
import { __ } from '../runtime/i18n'
import NavigationEntry from './NavigationEntry'
import { saveShellState } from './state'
import type { NavigationBlock } from './types'

const shown = (visible: boolean) => (visible ? undefined : { display: 'none' })

/** The block menus of the sidebar. */
export default function Navigation({ blocks, openSubmenu, stateUrl }: { blocks: NavigationBlock[]; openSubmenu: string | null; stateUrl?: string }) {
    const shell = useShell()
    const root = useRef<HTMLElement | null>(null)
    /** Another app brings another navigation: its own open sub-navigation counts. */
    const [submenu, setSubmenu] = useDraft(openSubmenu)
    /** The blocks the person opened or closed; the server says how the others start. */
    const [expanded, setExpanded] = useState<Record<string, boolean>>({})
    const triggers = useRef(new Map<string, HTMLElement>())
    const backButtons = useRef(new Map<string, HTMLElement>())
    const focusNext = useRef<HTMLElement | null | undefined>(null)

    useEffect(() => {
        focusNext.current?.focus()
        focusNext.current = null
    }, [submenu])

    function enterSubmenu(key: string): void {
        setSubmenu(key)
        if (root.current) {
            root.current.scrollTop = 0
        }
        focusNext.current = backButtons.current.get(key)
    }

    function leaveSubmenu(): void {
        const key = submenu
        setSubmenu(null)
        focusNext.current = key !== null ? triggers.current.get(key) : null
    }

    function toggleBlock(block: NavigationBlock): void {
        const visible = !isExpanded(block)
        setExpanded((current) => ({ ...current, [block.key]: visible }))
        saveShellState(stateUrl, { block: { title: block.rawTitle, visible } })
    }

    const isExpanded = (block: NavigationBlock): boolean => expanded[block.key] ?? block.expanded

    return (
        <nav
            ref={root}
            aria-label={__('Navigation')}
            style={{ scrollbarGutter: 'stable' }}
            className={cx(shell.showSidebar ? 'pl-6 pr-5' : 'pl-3 pr-3', 'noerd-scrollbar flex grow flex-col gap-y-3 overflow-x-hidden overflow-y-auto border-gray-300 pt-6 pb-4')}
        >
            {/* The navigation and every sub-navigation share one grid cell, so the panel
                that leaves and the one that enters cross-fade in place. */}
            <div className="grid">
                <div className="min-w-0 [grid-area:1/1]" style={shown(submenu === null)}>
                    {blocks.map((block) => (
                        <Fragment key={block.key}>
                            {block.isSubmenu ? (
                                // A sub-navigation: one entry that opens the block's entries
                                <ul role="list" className="pb-2">
                                    <li className={cx('group hover:bg-brand-navi-hover flex rounded-lg pr-1', { 'bg-brand-primary/5': block.key === openSubmenu })}>
                                        <button
                                            ref={(element) => {
                                                if (element) {
                                                    triggers.current.set(block.key, element)
                                                }
                                            }}
                                            type="button"
                                            aria-expanded={submenu === block.key ? 'true' : 'false'}
                                            className="-ml-6 flex flex-1 cursor-pointer items-center gap-x-1 border-l-2 border-transparent p-1.5 px-1 pl-9 text-left text-sm text-gray-900 group-hover:border-gray-500"
                                            onClick={() => enterSubmenu(block.key)}
                                        >
                                            {block.icon && <Icon name={block.icon} className="mr-2 h-4 w-4 text-gray-800" />}
                                            <span style={shown(shell.showSidebar)}>{block.title}</span>
                                            {shell.showSidebar && <Icon name="chevron-right" className="ml-auto h-4 w-4 shrink-0 text-gray-500" />}
                                        </button>
                                    </li>
                                </ul>
                            ) : block.entries.length > 0 ? (
                                <div>
                                    <button type="button" className="w-full py-2 hover:text-black" aria-expanded={isExpanded(block)} onClick={() => toggleBlock(block)}>
                                        <div className="flex text-xs font-bold">
                                            <div className="font-semibold text-gray-600" style={shown(shell.showSidebar)}>
                                                {block.title}
                                            </div>
                                            <div className="ml-auto" style={shown(shell.showSidebar)}>
                                                <Icon name={isExpanded(block) ? 'x' : 'chevron-down'} className="h-4 w-4" />
                                            </div>
                                        </div>
                                    </button>
                                    <div className="pt-2 pb-2" style={shown(isExpanded(block) || !shell.showSidebar)}>
                                        {block.style === 'buttons' ? (
                                            <div className="flex flex-col gap-2">
                                                {block.entries.map((entry) => (
                                                    <NavigationEntry key={`btn-${entry.key}`} entry={entry} button />
                                                ))}
                                            </div>
                                        ) : (
                                            <ul role="list" className="space-y-1">
                                                {block.entries.map((entry) => (
                                                    <NavigationEntry key={`nav-${entry.key}`} entry={entry} />
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            ) : null}
                            {block.entry && (
                                <ul role="list" className="pb-2">
                                    <NavigationEntry entry={block.entry} />
                                </ul>
                            )}
                        </Fragment>
                    ))}
                </div>

                {/* One panel per sub-navigation */}
                {blocks
                    .filter((block) => block.isSubmenu)
                    .map((block) => (
                        <div key={`submenu-${block.key}`} className="min-w-0 [grid-area:1/1]" style={shown(submenu === block.key)}>
                            <button
                                ref={(element) => {
                                    if (element) {
                                        backButtons.current.set(block.key, element)
                                    }
                                }}
                                type="button"
                                className="flex w-full cursor-pointer items-center gap-x-1 py-2 text-xs font-semibold text-gray-600 hover:text-black"
                                onClick={leaveSubmenu}
                            >
                                <Icon name="chevron-left" className="h-4 w-4 shrink-0" />
                                <span style={shown(shell.showSidebar)}>{__('Back')}</span>
                            </button>
                            <div className="flex items-center gap-x-2 pt-3 pb-1 text-sm font-semibold text-gray-900" style={shown(shell.showSidebar)}>
                                {block.icon && <Icon name={block.icon} className="h-4 w-4 text-gray-800" />}
                                {block.title}
                            </div>
                            <div className="pt-2 pb-2">
                                {block.style === 'buttons' ? (
                                    <div className="flex flex-col gap-2">
                                        {block.entries.map((entry) => (
                                            <NavigationEntry key={`sub-${block.key}-btn-${entry.key}`} entry={entry} button />
                                        ))}
                                    </div>
                                ) : (
                                    <ul role="list" className="space-y-1">
                                        {block.entries.map((entry) => (
                                            <NavigationEntry key={`sub-${block.key}-nav-${entry.key}`} entry={entry} />
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    ))}
            </div>
        </nav>
    )
}
