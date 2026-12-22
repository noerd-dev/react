import type { ReactNode } from 'react'
import { ExternalLinkIcon, PlusIcon } from 'lucide-react'
import { Link } from '@inertiajs/react'
import Icon from '../components/ui/Icon'
import { closeSidebarOnMobile, useShell } from '../hooks/useShell'
import { useSurface } from '../hooks/useSurface'
import { cx } from '../runtime/cx'
import { __ } from '../runtime/i18n'
import type { NavigationEntry as Entry } from './types'

const linkClass = 'flex-1 border-l-2 -ml-6 pl-9 group-hover:border-gray-500 border-transparent group flex gap-x-1 text-gray-900 p-1.5 px-1 text-sm text-left cursor-pointer'

const shown = (visible: boolean) => (visible ? undefined : { display: 'none' })

/** One entry of the sidebar navigation with the optional "+" for a new record. */
export default function NavigationEntry({ entry, button = false }: { entry: Entry; button?: boolean }) {
    const shell = useShell()
    const surface = useSurface()
    const link = entry.link

    if (!link) {
        return null
    }

    function open(): void {
        surface.follow(link!)
        closeSidebarOnMobile()
    }

    const current = entry.isActive ? ('page' as const) : undefined

    function target(className: string, content: ReactNode) {
        const onClick = () => (link!.modal ? open() : closeSidebarOnMobile())

        if (link!.modal) {
            return (
                <button type="button" className={className} aria-current={current} onClick={onClick}>
                    {content}
                </button>
            )
        }

        return entry.external ? (
            <a href={link!.url} target="_blank" className={className} aria-current={current} onClick={onClick}>
                {content}
            </a>
        ) : (
            <Link href={link!.url} className={className} aria-current={current} onClick={onClick}>
                {content}
            </Link>
        )
    }

    const count = entry.count ? (
        <span data-noerd-navigation-count="" className="ml-auto shrink-0 rounded-full bg-gray-200 px-2 text-xs leading-5 text-gray-700" style={shown(shell.showSidebar)}>
            {entry.count}
        </span>
    ) : null

    if (button) {
        return (
            <div>
                {target(
                    cx(
                        entry.isActive ? 'border-brand-primary bg-brand-primary/5' : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50',
                        'flex w-full cursor-pointer items-center gap-x-3 rounded-xl border p-3 text-left text-gray-900 transition-colors',
                    ),
                    <>
                        {entry.icon && <Icon name={entry.icon} className="h-6 w-6 shrink-0 text-gray-700" />}
                        <div className="text-sm font-medium" style={shown(shell.showSidebar)}>
                            {entry.title}
                            {entry.external && <ExternalLinkIcon className="ml-auto h-3 w-3" />}
                        </div>
                        {count}
                    </>,
                )}
            </div>
        )
    }

    return (
        <li className={cx(entry.isActive ? 'bg-brand-primary/5' : '', 'group hover:bg-brand-navi-hover flex rounded-lg pr-1')}>
            {target(
                cx(entry.isActive ? 'border-brand-primary!' : '', linkClass),
                <>
                    {entry.icon && <Icon name={entry.icon} className="mr-2 h-4 w-4 text-gray-800" />}
                    <div style={shown(shell.showSidebar)}>
                        {entry.title}
                        {entry.external && <ExternalLinkIcon className="ml-auto h-3 w-3" />}
                    </div>
                    {count}
                </>,
            )}

            {entry.create && (
                <button
                    type="button"
                    aria-label={__('New Entry')}
                    className="my-auto ml-auto flex h-6 items-center justify-center rounded-lg border border-gray-300 px-1.5 text-center text-sm hover:bg-gray-200"
                    style={shown(shell.showSidebar)}
                    onClick={() => surface.follow(entry.create!)}
                >
                    <div className="m-auto">
                        <PlusIcon className="h-3 w-3" />
                    </div>
                </button>
            )}
        </li>
    )
}
