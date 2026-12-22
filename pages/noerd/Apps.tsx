import { Head, router, usePage } from '@inertiajs/react'
import ModalTitle from '../../components/detail/ModalTitle'
import AppIcon from '../../components/ui/AppIcon'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'
import type { ShellApp, ShellData } from '../../shell/types'

/** The start page: the apps of the tenant. */
export default function Apps({ apps }: { apps: ShellApp[] }) {
    const page = usePage<{ shell?: ShellData }>()
    const selectedApp: string | null = page.props?.shell?.selectedApp ?? null

    return (
        <>
            <Head title={__('Home')} />

            <div data-noerd-page className="flex flex-col">
                <ModalTitle>{__('Home')}</ModalTitle>

                <div className="px-6 pt-6 pb-8">
                    <div className="mb-12 flex flex-wrap">
                        {apps.map((app) => (
                            <button
                                key={`app-${app.id}`}
                                type="button"
                                disabled={!app.isActive}
                                className={cx(
                                    'mt-6 mr-6 flex h-36 w-36 items-center justify-center rounded-lg border border-gray-300 bg-white p-2 py-4 text-center text-sm hover:bg-gray-50',
                                    app.isActive ? 'cursor-pointer' : 'cursor-not-allowed opacity-50',
                                )}
                                onClick={() => app.isActive && router.post(app.url)}
                            >
                                <div className="m-auto">
                                    <div className="mb-2 inline-block">{app.icon && <AppIcon icon={app.icon} className={selectedApp === app.name ? 'stroke-brand-primary' : 'stroke-black'} />}</div>

                                    <div className={cx('w-full', app.isActive ? 'text-gray-500' : 'text-gray-400')}>{app.title}</div>

                                    {!app.isActive && <div className="mt-1 text-xs text-gray-400">{__('Inactive')}</div>}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </>
    )
}
