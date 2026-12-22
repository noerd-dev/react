import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { setTranslations } from '../runtime/i18n'

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ props: { shell: { urls: { home: '/zz-home' } } } }),
    Head: () => null,
    Link: ({ href, children, className }: { href: string; children?: ReactNode; className?: string }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
}))

const { default: ErrorPage } = await import('../pages/noerd/Error')

/*
 | The error page inside the shell: a refused app names why and which app,
 | every other status keeps its own wording; the way back is the start page.
 */

afterEach(cleanup)

describe('the error page', () => {
    it('names the app a tenant does not run', () => {
        setTranslations({ 'The app ":app" is not assigned to this tenant.': 'Die App ":app" fehlt.' })

        const html = render(<ErrorPage status={403} type="app_not_assigned" appName="ZZAPP" />).container.innerHTML

        expect(html).toContain('App not available')
        expect(html).toContain('Die App "ZZAPP" fehlt.')
        expect(html).toContain('bg-red-50')
    })

    it('tells a person without access whom to ask', () => {
        setTranslations({})

        const html = render(<ErrorPage status={403} type="app_access_denied" appName="ZZAPP" />).container.innerHTML

        expect(html).toContain('No access')
        expect(html).toContain('Please contact your administrator to request access.')
        expect(html).not.toContain('bg-red-50')
    })

    it('falls back to the wording of the status without a reason', () => {
        setTranslations({})

        const html = render(<ErrorPage status={404} />).container.innerHTML

        expect(html).toContain('Page not found')
        expect(html).toContain('404')
        expect(html).toContain('href="/zz-home"')
    })
})
