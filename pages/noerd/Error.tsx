import { Head, Link, usePage } from '@inertiajs/react'
import { ClockIcon, LockIcon, SearchIcon, TriangleExclamationPointIcon, WrenchIcon, type LucideIcon } from 'lucide-react'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'
import type { ShellData } from '../../shell/types'

interface ErrorContent {
    icon: LucideIcon
    tone: 'muted' | 'danger'
    title: string
    lines: string[]
}

function contentOf(status: number, type: string | null, appName: string | null): ErrorContent {
    if (type === 'app_access_denied') {
        return {
            icon: LockIcon,
            tone: 'muted',
            title: __('No access'),
            lines: [__('You do not have permission to view this area.'), __('Please contact your administrator to request access.')],
        }
    }

    if (type === 'app_not_assigned') {
        return {
            icon: TriangleExclamationPointIcon,
            tone: 'danger',
            title: __('App not available'),
            lines: [__('The app ":app" is not assigned to this tenant.', { app: appName ?? '' })],
        }
    }

    const byStatus: Record<number, ErrorContent> = {
        403: { icon: LockIcon, tone: 'muted', title: __('Forbidden'), lines: [__('You do not have access to this page.')] },
        404: { icon: SearchIcon, tone: 'muted', title: __('Page not found'), lines: [__('The page you are looking for does not exist.')] },
        419: { icon: ClockIcon, tone: 'muted', title: __('Page expired'), lines: [__('Please reload the page and try again.')] },
        500: { icon: TriangleExclamationPointIcon, tone: 'danger', title: __('Server error'), lines: [__('Something went wrong on our side.')] },
        503: { icon: WrenchIcon, tone: 'muted', title: __('Service unavailable'), lines: [__('We are doing some maintenance. Please check back soon.')] },
    }

    return byStatus[status] ?? { icon: TriangleExclamationPointIcon, tone: 'danger', title: __('Error'), lines: [] }
}

/** The error pages inside the application; a refused app also names why. */
export default function ErrorPage({ status, type = null, appName = null }: { status: number; type?: 'app_not_assigned' | 'app_access_denied' | string | null; appName?: string | null }) {
    const page = usePage<{ shell?: Pick<ShellData, 'urls'> }>()
    const home: string = page.props?.shell?.urls?.home ?? '/'
    const content = contentOf(status, type, appName)
    const ContentIcon = content.icon

    return (
        <>
            <Head title={content.title} />

            <div className="flex min-h-[60dvh] items-center justify-center px-6 py-16">
                <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white px-8 py-10 text-center shadow-xs">
                    <div
                        className={cx('mx-auto flex h-14 w-14 items-center justify-center rounded-full', content.tone === 'danger' ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400')}
                        data-error-icon
                    >
                        <ContentIcon className="h-7 w-7" aria-hidden="true" />
                    </div>

                    <p className="mt-5 text-xs font-semibold tracking-wide text-gray-400">{status}</p>
                    <h1 className="mt-1 text-xl font-semibold text-gray-900">{content.title}</h1>
                    {content.lines.map((line) => (
                        <p key={line} className="mt-2 text-sm text-gray-600">
                            {line}
                        </p>
                    ))}

                    <Link
                        href={home}
                        className="bg-brand-primary text-brand-primary-text hover:bg-brand-primary/80 focus:ring-brand-border mt-8 inline-flex h-8 items-center justify-center rounded-sm px-4 py-1.5 text-sm shadow-xs transition focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
                    >
                        {__('Back to home')}
                    </Link>
                </div>
            </div>
        </>
    )
}
