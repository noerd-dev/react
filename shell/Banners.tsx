import { useEffect } from 'react'
import { setRootCssVar } from '../hooks/useShell'
import { cx } from '../runtime/cx'
import { __ } from '../runtime/i18n'
import { leaveBy } from '../runtime/leaving'
import type { ShellData } from './types'

const colors: Record<string, string> = {
    local: 'bg-sky-600 text-white',
    development: 'bg-sky-600 text-white',
    testing: 'bg-violet-600 text-white',
    staging: 'bg-amber-500 text-amber-950',
}

/** The bars above every page: the environment and the impersonation notice. */
export default function Banners({ banners }: { banners: ShellData['banners'] | null }) {
    const environment = banners?.environment ?? null
    const impersonation = banners?.impersonation ?? null

    useEffect(() => {
        setRootCssVar('--environment-banner-height', environment ? '2.25rem' : '0px')
        setRootCssVar('--impersonation-banner-height', impersonation ? '2.25rem' : '0px')
    }, [environment, impersonation])

    return (
        <div>
            {environment && (
                <div className={cx('fixed top-0 left-0 z-50 w-full', colors[environment.environment] ?? 'bg-gray-700 text-white')}>
                    <div className="px-4 py-2 text-center text-sm font-semibold tracking-wide">{environment.label}</div>
                </div>
            )}

            {impersonation && (
                <div className="fixed top-[var(--environment-banner-height,0px)] left-0 z-50 w-full bg-yellow-500 text-yellow-900">
                    <div className="px-4 py-2 text-center text-sm font-medium">
                        {__('You are logged in as :name', { name: impersonation.userName })}
                        {impersonation.stopUrl && (
                            <button type="button" className="ml-3 cursor-pointer underline hover:no-underline" onClick={() => void leaveBy(impersonation.stopUrl!)}>
                                {__('Return to your account')}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
