import { Link } from '@inertiajs/react'
import Button from '../components/ui/Button'
import Icon from '../components/ui/Icon'
import { useMobileDialog } from '../hooks/useMobileDialog'
import { closeMobileNavigation, shell as shellState, useShell } from '../hooks/useShell'
import { cx } from '../runtime/cx'
import { __ } from '../runtime/i18n'
import AppBar from './AppBar'
import Navigation from './Navigation'
import { saveShellState } from './state'
import type { ShellData } from './types'

const shown = (visible: boolean) => (visible ? undefined : { display: 'none' })

/** The sidebar: the apps column, the navigation column and the mobile overlay. */
export default function Sidebar({ data }: { data: ShellData }) {
    const shell = useShell()
    const dialog = useMobileDialog(shell.showSidebar && !shell.isDesktop, __('Navigation'), closeMobileNavigation)

    function toggleAppbar(): void {
        shellState.showAppbar = !shellState.showAppbar
        // Remembered on desktop only — on mobile the app bar is transient.
        if (shellState.isDesktop) {
            shellState.desktopAppbar = shellState.showAppbar
            saveShellState(data.urls.state, { appbar: shellState.showAppbar })
        }
    }

    return (
        <div {...dialog} data-noerd-layer="" className="outline-hidden">
            {/* Mobile overlay background (below lg only) */}
            <div className="fixed inset-0 z-50 bg-gray-900/80 lg:hidden" style={shown(shell.showSidebar)} onClick={() => (shellState.showSidebar = false)}></div>

            {/* Mobile close button (below lg only) */}
            <div className="fixed top-4 right-4 z-50 lg:hidden" style={shown(shell.showSidebar)}>
                <Button variant="bare" size="none" icon="x" type="button" className="h-8 w-8 rounded-sm bg-black/50 text-white" onClick={() => (shellState.showSidebar = false)}>
                    <span className="sr-only">{__('Close sidebar')}</span>
                </Button>
            </div>

            <div className="flex">
                {shell.appbarEnabled && <AppBar data={data} />}

                {data.navigation && (
                    <div
                        className="bg-brand-navi fixed top-0 bottom-0 z-50 flex flex-col border-r border-gray-300 lg:top-[calc(var(--banner-height,0px)_+_var(--impersonation-banner-height,0px)_+_var(--environment-banner-height,0px))] lg:z-40"
                        style={{ width: 'var(--sidebar-nav-width)', marginLeft: shell.showAppbar ? 'var(--sidebar-apps-width)' : '0', ...shown(shell.showSidebar) }}
                    >
                        <Navigation blocks={data.navigation.blocks} openSubmenu={data.navigation.openSubmenu} stateUrl={data.urls.state} />

                        <div className="mt-auto flex items-center border-t border-gray-200">
                            {/* Home shortcut — only visible while the app bar is hidden */}
                            <Link href={data.urls.home} className="p-3 text-gray-400 transition-colors hover:text-gray-600" style={shown(!shell.showAppbar)}>
                                <span className="sr-only">{__('Home')}</span>
                                <Icon name="house" className="h-5 w-5" />
                            </Link>

                            {shell.appbarEnabled && (
                                <button type="button" aria-label={__('Toggle app bar')} className="p-3 text-gray-400 transition-colors hover:text-gray-600" onClick={toggleAppbar}>
                                    <Icon name="chevron-left" className={cx('h-5 w-5 transition-transform duration-200', shell.showAppbar ? '' : 'rotate-180')} />
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
