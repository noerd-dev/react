import { useEffect, useRef } from 'react'
import { Link } from '@inertiajs/react'
import { SettingsIcon } from 'lucide-react'
import PartErrorBoundary from '../components/PartErrorBoundary'
import ActionMenu from '../components/ui/ActionMenu'
import ActionMenuItem from '../components/ui/ActionMenuItem'
import { shell as shellState, shellOffset, useShell } from '../hooks/useShell'
import { __ } from '../runtime/i18n'
import { leaveBy } from '../runtime/leaving'
import { knownShellEntries, shell as shellEntries } from '../runtime/registry'
import { saveShellState } from './state'
import TenantSwitcher from './TenantSwitcher'
import type { ShellData } from './types'

/** The top bar: navigation toggle, tenant switcher, quick menu, setup link and profile menu. */
export default function TopBar({ data }: { data: ShellData }) {
    const shell = useShell()
    const hasNavigation = !!data.navigation
    const offset = shellOffset(shell, hasNavigation)

    // Toggles only the navigation; the app bar has its own toggle.
    function toggleNavigation(): void {
        if (hasNavigation) {
            shellState.showSidebar = !shellState.showSidebar
            if (shellState.isDesktop) {
                shellState.desktopSidebar = shellState.showSidebar
                saveShellState(data.urls.state, { sidebar: shellState.showSidebar })
            }

            return
        }

        // Without a navigation the button is the only way to reach the app bar.
        if (!shellState.isDesktop) {
            shellState.showSidebar = !shellState.showSidebar
            shellState.showAppbar = shellState.showSidebar
        } else {
            shellState.showAppbar = !shellState.showAppbar
            shellState.desktopAppbar = shellState.showAppbar
            saveShellState(data.urls.state, { appbar: shellState.showAppbar })
        }
    }

    const quickMenu = knownShellEntries(data.quickMenu)
    const topBar = knownShellEntries(data.topBar)

    // Hide the scrollbar thumb of the quick menu while nothing overflows.
    const scroller = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        const element = scroller.current
        const sync = (): void => {
            if (element) {
                element.classList.toggle('noerd-scrollbar-idle', element.scrollWidth <= element.clientWidth)
            }
        }

        sync()
        if (!element || typeof ResizeObserver === 'undefined') {
            return
        }
        const observer = new ResizeObserver(sync)
        observer.observe(element)

        return () => observer.disconnect()
    }, [])

    return (
        <div
            data-noerd-layer=""
            style={offset ? { left: offset, width: `calc(100% - ${offset})` } : undefined}
            className="fixed top-[calc(var(--banner-height,0px)_+_var(--impersonation-banner-height,0px)_+_var(--environment-banner-height,0px))] left-0 z-40 w-full bg-white"
        >
            <div className="flex w-full gap-x-4 px-6 py-2">
                <div className="flex w-full border-gray-300 py-1">
                    {(hasNavigation || shell.appbarEnabled) && (
                        <button type="button" aria-label={__('Toggle navigation')} className="my-auto mr-6 shrink-0 text-gray-600 hover:text-gray-500" onClick={toggleNavigation}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                                <g fill="currentColor" strokeLinecap="square" strokeLinejoin="miter" strokeMiterlimit="10">
                                    <rect x="2" y="4" width="20" height="16" rx="2" ry="2" fill="none" stroke="currentColor" strokeWidth="2"></rect>
                                    <line x1="6" y1="16" x2="6" y2="8" fill="none" stroke="currentColor" strokeWidth="2"></line>
                                </g>
                            </svg>
                        </button>
                    )}

                    <div className="flex min-w-0 flex-1 items-center gap-x-2">
                        {data.tenants && (
                            <div className="shrink-0">
                                <TenantSwitcher tenants={data.tenants} url={data.urls.tenant} />
                            </div>
                        )}

                        {/* overflow-x-scroll (not auto) keeps the 6px scrollbar track reserved and -mb-[6px]
                            cancels it out of the layout, so the buttons stay vertically centered. */}
                        <div ref={scroller} className="noerd-scrollbar noerd-scrollbar-idle -mb-[6px] flex min-w-0 flex-1 items-center gap-x-2 overflow-x-scroll p-1">
                            {quickMenu.map((entry) => {
                                const Entry = shellEntries.get(entry.key)!

                                return (
                                    <div key={`quick-menu-${entry.key}`} className="shrink-0">
                                        <PartErrorBoundary>
                                            <Entry {...entry.props} />
                                        </PartErrorBoundary>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    <div className="my-auto ml-auto flex shrink-0 items-center gap-x-4 pl-4">
                        {topBar.map((entry) => {
                            const Entry = shellEntries.get(entry.key)!

                            return (
                                <div key={`top-bar-${entry.key}`} className="flex shrink-0 items-center" data-noerd-top-bar-entry="">
                                    <PartErrorBoundary>
                                        <Entry {...entry.props} />
                                    </PartErrorBoundary>
                                </div>
                            )
                        })}

                        {data.user.isAdmin && data.user.setupUrl && (
                            <Link
                                href={data.user.setupUrl}
                                aria-label={__('View setup')}
                                title={__('View setup')}
                                className="focus:ring-brand-primary/80 my-auto inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-gray-700 transition hover:bg-gray-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
                            >
                                <SettingsIcon className="h-5 w-5" aria-hidden="true" />
                            </Link>
                        )}

                        <ActionMenu
                            width="w-48"
                            wrapperClass="relative shrink-0"
                            trigger={({ props }) => (
                                <button {...props} className="focus:ring-brand-border relative flex cursor-pointer rounded-full bg-white focus:ring-2 focus:ring-offset-2 focus:outline-hidden">
                                    <span className="absolute -inset-1.5"></span>
                                    <span className="sr-only">{__('Open user menu')}</span>
                                    <div className="bg-brand-primary/10 text-brand-primary h-7 w-7 rounded-full text-center text-xs leading-7">{data.user.initials}</div>
                                </button>
                            )}
                        >
                            {data.user.profileUrl && (
                                <ActionMenuItem href={data.user.profileUrl} navigate>
                                    {__('Profile')}
                                </ActionMenuItem>
                            )}

                            <ActionMenuItem onClick={() => void leaveBy(data.urls.logout)}>{__('Sign Out')}</ActionMenuItem>
                        </ActionMenu>
                    </div>
                </div>
            </div>
        </div>
    )
}
