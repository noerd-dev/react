import { useEffect, useState, type ReactNode } from 'react'
import { router } from '@inertiajs/react'
import ModalStack from '../modal/components/ModalStack'
import { closeMobileNavigation, handleResize, seedShell, setRootCssVar, shellOffset, useShell } from '../hooks/useShell'
import Banners from '../shell/Banners'
import FlashMessages from '../shell/FlashMessages'
import Sidebar from '../shell/Sidebar'
import TopBar from '../shell/TopBar'
import { useShellData } from '../shell/state'
import PageErrorBoundary from '../components/PageErrorBoundary'
import PartErrorBoundary from '../components/PartErrorBoundary'
import { useCurrentPage } from '../runtime/host'
import { __ } from '../runtime/i18n'

/** The application layout, kept across visits; what it shows is the `shell` shared prop. */
export default function AppLayout({ children }: { children?: ReactNode }) {
    const data = useShellData()
    const page = useCurrentPage()
    useState(() => seedShell(data ?? {}))
    const shell = useShell()

    const offset = data ? shellOffset(shell, !!data.navigation) : ''

    useEffect(() => {
        if (data?.navigationWidth) {
            setRootCssVar('--sidebar-nav-width', data.navigationWidth)
        }
    }, [data?.navigationWidth])

    useEffect(() => {
        if (data?.appsWidth) {
            setRootCssVar('--sidebar-apps-width', data.appsWidth)
        }
    }, [data?.appsWidth])

    useEffect(() => {
        window.addEventListener('resize', handleResize)
        handleResize()
        const stopNavigateListener = router.on('navigate', () => closeMobileNavigation())

        return () => {
            window.removeEventListener('resize', handleResize)
            stopNavigateListener()
        }
    }, [])

    return (
        <div>
            {data && (
                <a
                    href="#noerd-content"
                    onClick={(event) => {
                        event.preventDefault()
                        document.getElementById('noerd-content')?.focus()
                    }}
                    data-noerd-layer=""
                    className="focus:outline-brand-border sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:outline-2"
                >
                    {__('Skip to content')}
                </a>
            )}
            <ModalStack />
            <FlashMessages />
            <div data-noerd-layer="">
                <Banners banners={data?.banners ?? null} />
            </div>

            <div className="h-dvh">
                <main id="noerd-content" tabIndex={-1} data-noerd-layer="" className="h-full focus:outline-none" style={offset ? { paddingLeft: offset } : undefined}>
                    <div
                        className={
                            'min-h-full bg-white ' +
                            (data
                                ? 'pt-[calc(2.9375rem+var(--banner-height,0px)+var(--impersonation-banner-height,0px)+var(--environment-banner-height,0px))]'
                                : 'pt-[var(--environment-banner-height,0px)]')
                        }
                    >
                        <PageErrorBoundary resetKey={`${page?.component ?? ''} ${page?.url ?? ''}`}>{children}</PageErrorBoundary>
                    </div>
                </main>

                {data && (
                    <>
                        <PartErrorBoundary>
                            <Sidebar data={data} />
                        </PartErrorBoundary>
                        <PartErrorBoundary>
                            <TopBar data={data} />
                        </PartErrorBoundary>
                    </>
                )}
            </div>
        </div>
    )
}
