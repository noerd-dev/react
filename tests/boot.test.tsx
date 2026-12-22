import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, waitFor } from '@testing-library/react'
import { router } from '@inertiajs/react'
import { useState } from 'react'
import { createNoerdApp } from '../app'
import { __, setTranslations } from '../runtime/i18n'

/* The app as a host starts it, with Inertia itself. */

const pageObject = (locale: string) => ({ component: 'zz/Hello', props: { app: { name: 'Zz', locale }, errors: {} }, url: '/hello', version: null, flash: {}, rememberedState: {} })

let mounted = 0

function Layout({ children }: { children?: React.ReactNode }) {
    const [number] = useState(() => ++mounted)

    return <main data-mounted={number}>{children}</main>
}

beforeEach(() => {
    mounted = 0
    setTranslations({})
    document.body.innerHTML = `<script data-page="app" type="application/json">${JSON.stringify(pageObject('de'))}</script><div id="app"></div>`
})

afterEach(() => vi.restoreAllMocks())

it('starts, keeps the layout from page to page and draws it anew in another language', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    await act(() => createNoerdApp({ pages: { './pages/zz/Hello.tsx': async () => ({ default: () => <p>Hello</p> }) }, layout: () => Layout }))
    await waitFor(() => expect(document.querySelector('main')?.textContent).toBe('Hello'))
    const first = document.querySelector('main')!.dataset.mounted

    await act(async () => router.replace({ props: (props: Record<string, unknown>) => ({ ...props, extra: 1 }) }))
    expect(document.querySelector('main')!.dataset.mounted).toBe(first)

    await act(async () => router.replace({ props: (props: Record<string, unknown>) => ({ ...props, app: { name: 'Zz', locale: 'en' } }) }))
    await waitFor(() => expect(document.querySelector('main')!.dataset.mounted).not.toBe(first))
})

it.each([
    ['the layout of the app', undefined],
    ['a layout of its own', (child: React.ReactNode) => <section>{child}</section>],
])('speaks the new language at once, on a page with %s', async (_, own) => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    const Hello = Object.assign(() => <p>{__('Hello')}</p>, own ? { layout: own } : {})
    await act(() => createNoerdApp({ pages: { './pages/zz/Hello.tsx': async () => ({ default: Hello }) }, layout: () => Layout }))
    await waitFor(() => expect(document.querySelector('p')?.textContent).toBe('Hello'))

    await act(async () => router.replace({ props: (props: Record<string, unknown>) => ({ ...props, app: { name: 'Zz', locale: 'ro' }, translations: { Hello: 'Salut' } }) }))
    await waitFor(() => expect(document.querySelector('p')?.textContent).toBe('Salut'))
})
