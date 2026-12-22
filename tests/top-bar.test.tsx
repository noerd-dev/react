import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { ShellData } from '../shell/types'

vi.mock('@inertiajs/react', () => ({
    router: { post: () => {}, visit: vi.fn() },
    http: { getClient: () => ({ request: vi.fn() }) },
    Link: ({ href, children, ...attributes }: { href: string; children?: ReactNode }) => (
        <a {...attributes} href={href}>
            {children}
        </a>
    ),
}))

const { default: TopBar } = await import('../shell/TopBar')
const { shell } = await import('../runtime/registry')

/*
 | The entries a module puts into the top bar itself (a bell): the server
 | names the key and its data, the module registered the component under
 | the key. A key no component was registered for is left out.
 */

afterEach(() => cleanup())

function data(topBar: ShellData['topBar']): ShellData {
    return {
        showSidebar: true,
        showAppbar: true,
        appBarEnabled: true,
        navigationWidth: null,
        appsWidth: null,
        homeApp: 'HOME',
        selectedApp: null,
        apps: [],
        navigation: null,
        user: { initials: 'ZZ', isAdmin: false, profileUrl: null, setupUrl: null },
        tenants: null,
        quickMenu: [],
        topBar,
        banners: { environment: null, impersonation: null },
        urls: { home: '/', logout: '/logout', state: '/state', tenant: '/tenant' },
    }
}

describe('the top bar', () => {
    it('renders the registered entries with their data and skips unknown keys', () => {
        shell.register('zz.bell', ({ count }: { count: number }) => <span data-zz-bell="">{String(count)}</span>)

        const view = render(
            <TopBar
                data={data([
                    { key: 'zz.bell', props: { count: 3 } },
                    { key: 'zz.unknown', props: {} },
                ])}
            />,
        )

        expect(view.container.querySelectorAll('[data-noerd-top-bar-entry]')).toHaveLength(1)
        expect(view.container.querySelector('[data-zz-bell]')!.textContent).toBe('3')
    })

    it('renders nothing extra without entries', () => {
        const view = render(<TopBar data={data(undefined)} />)

        expect(view.container.querySelectorAll('[data-noerd-top-bar-entry]')).toHaveLength(0)
    })
})
