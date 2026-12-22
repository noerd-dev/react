import { Link } from '@inertiajs/react'
import AppIcon from '../components/ui/AppIcon'
import Icon from '../components/ui/Icon'
import { useShell } from '../hooks/useShell'
import { cx } from '../runtime/cx'
import { __ } from '../runtime/i18n'
import { leaveBy } from '../runtime/leaving'
import type { ShellData } from './types'

/** The apps column: home, the tenant's apps, the version. */
export default function AppBar({ data }: { data: ShellData }) {
    const shell = useShell()
    const isHome = data.selectedApp === data.homeApp

    if (!shell.showAppbar || !(shell.isDesktop || shell.showSidebar)) {
        return null
    }

    return (
        <nav
            aria-label={__('Apps')}
            className="bg-brand-navi fixed top-0 bottom-0 z-50 my-0 flex flex-col border-r border-gray-300 pt-2 transition-[width] lg:top-[calc(var(--banner-height,0px)_+_var(--impersonation-banner-height,0px)_+_var(--environment-banner-height,0px))] lg:z-40"
            style={{ width: 'var(--sidebar-apps-width)' }}
        >
            <div className="flex-1 overflow-x-hidden overflow-y-auto pb-6 text-center text-xs">
                <Link href={data.urls.home} className="block w-full cursor-pointer" aria-label={__('Home')} aria-current={isHome ? 'page' : undefined}>
                    <div className={cx(isHome ? 'bg-brand-primary/5' : 'hover:bg-brand-navi-hover', 'mx-auto mt-2 flex size-10 rounded-full')}>
                        <div className="my-auto flex-1">
                            <Icon name="house" className={cx('mx-auto h-5 w-5', isHome ? 'text-gray-900' : 'text-gray-600')} />
                        </div>
                    </div>
                </Link>
                <div className="mx-4 mt-3 mb-1 border-b border-gray-300"></div>

                {data.apps.map((app) => (
                    <button
                        key={`app-${app.id}`}
                        type="button"
                        disabled={!app.isActive}
                        title={app.title}
                        aria-current={data.selectedApp === app.name ? 'true' : undefined}
                        className={app.isActive ? 'w-full cursor-pointer' : 'w-full opacity-50'}
                        onClick={() => app.isActive && void leaveBy(app.url)}
                    >
                        <div className={cx(data.selectedApp === app.name ? 'bg-brand-primary/5' : 'hover:bg-brand-navi-hover', 'mx-auto mt-4 flex size-[2.8125rem] rounded-sm')}>
                            {app.icon && (
                                <AppIcon
                                    icon={app.icon}
                                    className={cx(data.selectedApp === app.name ? 'border-brand-primary stroke-black' : 'border-transparent stroke-black hover:border-gray-500', 'border-l-2')}
                                />
                            )}
                        </div>
                        <div className="mt-1 truncate px-1 text-[0.6875rem] text-gray-900">{app.title}</div>
                    </button>
                ))}
            </div>
        </nav>
    )
}
