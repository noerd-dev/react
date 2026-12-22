import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/noerd/login', props: {} }),
    Head: () => null,
    Link: ({ href, children }: { href: string; children?: ReactNode }) => <a href={href}>{children}</a>,
    Form: ({ children }: { children: (slot: { errors: Record<string, string>; processing: boolean }) => ReactNode }) => <form>{children({ errors: {}, processing: false })}</form>,
}))

const { default: Login } = await import('../pages/noerd/auth/Login')
const { shell } = await import('../runtime/registry')

/*
 | The further ways in a module puts on the login page (a single sign-on
 | button): the server names the key and its data, the module registered the
 | component under the key. They stand above the password form, an "or"
 | between them; a key no component was registered for is left out.
 */

shell.register('zz.sso', ({ label }: { label: string }) => <a data-zz-sso="">{label}</a>)

afterEach(cleanup)

function login(entries: Array<{ key: string; props: Record<string, any> }>, passwordLogin = true) {
    return render(<Login title="Zz" description={null} loginLabel="Email" passwordLogin={passwordLogin} usernameLogin={false} forgotPasswordUrl={null} status={null} entries={entries} />).container
}

describe('the login entries', () => {
    it('shows the entries of the modules above the form, with an "or" between them', () => {
        const container = login([
            { key: 'zz.sso', props: { label: 'Sign in with Zz' } },
            { key: 'zz.unknown', props: {} },
        ])

        expect(Array.from(container.querySelectorAll('[data-zz-sso]')).map((entry) => entry.textContent)).toEqual(['Sign in with Zz'])
        expect(container.textContent).toContain('or')
        expect(container.innerHTML.indexOf('data-zz-sso')).toBeLessThan(container.innerHTML.indexOf('<form'))
    })

    it('shows no "or" without a password form, and nothing without entries', () => {
        expect(login([{ key: 'zz.sso', props: { label: 'Sign in with Zz' } }], false).querySelector('[aria-hidden="true"]')).toBeNull()
        cleanup()
        expect(login([]).querySelector('[data-noerd-login-entries]')).toBeNull()
    })
})
