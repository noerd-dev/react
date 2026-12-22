import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import AuthInput from '../components/auth/AuthInput'
import AuthShell from '../components/auth/AuthShell'
import ApplicationLogo from '../components/ui/ApplicationLogo'
import { pageTitle } from '../core/page-title'

/*
 | The pieces of the sign-in screens: the logo and the brand media come from
 | the shared `app` props, the shell names the screen as its heading, an input
 | can be required and focused and points at its error, and the browser tab
 | names the page before the application.
 */

const page = { props: {} as Record<string, unknown> }

vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
}))

beforeEach(() => {
    page.props = {}
})

afterEach(cleanup)

describe('ApplicationLogo', () => {
    it('shows the logo of the shared app branding, named after the application', () => {
        page.props = { app: { name: 'Zz Works', branding: { logo: '/zz/logo.svg' } } }

        const img = render(<ApplicationLogo />).container.querySelector('img')!

        expect(img.getAttribute('src')).toBe('/zz/logo.svg')
        expect(img.getAttribute('alt')).toBe('Zz Works')
    })

    it('shows nothing without a logo', () => {
        page.props = { app: { name: 'Zz Works', branding: { logo: null } } }

        expect(render(<ApplicationLogo />).container.querySelector('img')).toBeNull()
    })
})

describe('AuthShell', () => {
    it('names the screen as its heading', () => {
        expect(render(<AuthShell title="Zz sign in" />).container.querySelector('h1')!.textContent).toBe('Zz sign in')
    })

    it('draws the brand side dark only behind an image', () => {
        page.props = { app: { branding: { authBackgroundImage: '/zz/side.jpg' } } }
        expect(render(<AuthShell />).container.querySelector('img')!.parentElement?.className).toContain('bg-black')
        cleanup()

        page.props = { app: { branding: {} } }
        const divs = render(<AuthShell />).container.querySelectorAll('div')
        const side = divs[divs.length - 1]
        expect(side.classList.contains('bg-black')).toBe(false)
        expect(side.classList.contains('bg-brand-bg')).toBe(true)
    })
})

describe('AuthInput', () => {
    it('is required and focused when asked, without an asterisk on its label', () => {
        const { container } = render(<AuthInput name="zz_login" label="Zz login" required autofocus />)
        const input = container.querySelector('input')!

        expect(input.hasAttribute('required')).toBe(true)
        // React focuses an `autoFocus` input itself instead of writing the attribute.
        expect(document.activeElement).toBe(input)
        expect(container.querySelector('label')!.textContent).toBe('Zz login')
    })

    it('stays optional and unfocused by default', () => {
        const input = render(<AuthInput name="zz_login" />).container.querySelector('input')!

        expect(input.hasAttribute('required')).toBe(false)
        expect(document.activeElement).not.toBe(input)
        expect(input.hasAttribute('aria-invalid')).toBe(false)
    })

    it('marks itself invalid and points at its message', () => {
        const { container } = render(<AuthInput name="zz_login" error="Zz is wrong" />)
        const input = container.querySelector('input')!

        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(input.getAttribute('aria-describedby')).toBe('zz_login-error')
        expect(container.querySelector('#zz_login-error')!.textContent).toBe('Zz is wrong')
    })
})

describe('pageTitle', () => {
    it('names the page, then the application', () => {
        expect(pageTitle('Zz page', 'Zz App')).toBe('Zz page – Zz App')
    })

    it('shows the application alone when the page names none or is named like it', () => {
        expect(pageTitle('', 'Zz App')).toBe('Zz App')
        expect(pageTitle('Zz App', 'Zz App')).toBe('Zz App')
    })

    it('shows the page alone without an application name', () => {
        expect(pageTitle('Zz page', null)).toBe('Zz page')
        expect(pageTitle('Zz page', '')).toBe('Zz page')
    })
})
