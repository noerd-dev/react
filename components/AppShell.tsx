import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { useMobileDialog } from '../hooks/useMobileDialog'
import { followViewport, shell as shellState, useShell } from '../hooks/useShell'
import ModalStack from '../modal/components/ModalStack'
import { useCurrentPage } from '../runtime/host'
import { __ } from '../runtime/i18n'
import AppBar from '../shell/AppBar'
import Banners from '../shell/Banners'
import FlashMessages from '../shell/FlashMessages'
import { useShellData } from '../shell/state'
import PageErrorBoundary from './PageErrorBoundary'
import PartErrorBoundary from './PartErrorBoundary'

export interface AppShellScope {
    /** The page, kept from taking the layout down when it fails. */
    content: ReactNode
    /** The app bar stands beside the page; on a phone it opens above it. */
    isDesktop: boolean
    /** Whether the person has apps to switch to. */
    hasApps: boolean
    appsWidth: string
    toggleApps(): void
}

/** What every layout of its own needs around its page: modals, messages, banners and the app bar. */
export default function AppShell({
    page,
    appBar = true,
    appBarStyle,
    children,
}: {
    page: ReactNode
    /** Without it only the modals and the messages are drawn. */
    appBar?: boolean
    /** Resets what the app bar would inherit from the look of the layout. */
    appBarStyle?: CSSProperties
    children: (scope: AppShellScope) => ReactNode
}) {
    const data = useShellData()
    const shell = useShell()
    const shown = useCurrentPage()
    const dialog = useMobileDialog(appBar && shell.showSidebar && !shell.isDesktop, __('Apps'), () => (shellState.showSidebar = false))
    const appsWidth = data?.appsWidth ?? '80px'

    useEffect(() => {
        followViewport()
        shellState.showAppbar = true
        shellState.showSidebar = false
        window.addEventListener('resize', followViewport)

        return () => {
            window.removeEventListener('resize', followViewport)
            // The shell state is shared: a page with the layout of the backend gets it back.
            shellState.showSidebar = shellState.isDesktop ? shellState.desktopSidebar : false
            shellState.showAppbar = shellState.isDesktop ? shellState.desktopAppbar : false
        }
    }, [])

    return (
        <>
            <ModalStack />
            <FlashMessages />
            {appBar && (
                <div {...dialog} data-noerd-layer="" data-noerd-app-bar-host="" className="outline-hidden" style={{ '--sidebar-apps-width': appsWidth, ...appBarStyle } as CSSProperties}>
                    {shell.showSidebar && !shell.isDesktop && <div className="fixed inset-0 z-40 bg-gray-900/80" onClick={() => (shellState.showSidebar = false)}></div>}
                    <Banners banners={data?.banners ?? null} />
                    {data && (
                        <PartErrorBoundary>
                            <AppBar data={data} />
                        </PartErrorBoundary>
                    )}
                </div>
            )}
            <div data-noerd-layer="" className="contents">
                {children({
                    content: <PageErrorBoundary resetKey={`${shown?.component} ${shown?.url}`}>{page}</PageErrorBoundary>,
                    isDesktop: shell.isDesktop,
                    hasApps: data !== null,
                    appsWidth,
                    toggleApps: () => {
                        shellState.showAppbar = true
                        shellState.showSidebar = !shellState.showSidebar
                    },
                })}
            </div>
        </>
    )
}
