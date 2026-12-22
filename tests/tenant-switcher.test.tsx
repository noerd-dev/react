import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render as renderElement } from '@testing-library/react'
import type { ReactNode } from 'react'
import { settle } from '@ui-sdk/core/testing'
import { POPUP_ATTRIBUTE } from '../core/popup'

const posts: Array<[string, Record<string, unknown>]> = []

vi.mock('@inertiajs/react', () => ({
    router: { post: (url: string, data: Record<string, unknown>) => posts.push([url, data]), visit: vi.fn() },
    http: { getClient: () => ({ request: vi.fn() }) },
    Link: ({ href, children, ...attributes }: { href: string; children?: ReactNode }) => (
        <a {...attributes} href={href}>
            {children}
        </a>
    ),
}))

const { default: TenantSwitcher } = await import('../shell/TenantSwitcher')
const { actionMenuPopup, choiceMenuPopup } = await import('../components/ui/lazy-popup')

/*
 | The tenant switcher of the top bar: a menu for a few tenants, a searchable
 | list (its search field inside the popup) from `showSearch` on. Choosing
 | another tenant posts it to the switch URL, choosing the current one does
 | nothing; "New Tenant" is a link below the tenants in both.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
    posts.length = 0
})

async function settled(): Promise<void> {
    await act(async () => {
        await vi.dynamicImportSettled()
        await settle()
    })
}

async function press(key: string): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    act(() => void (document.activeElement ?? document.body).dispatchEvent(event))
    await settled()

    return event.defaultPrevented
}

async function type(input: HTMLInputElement, text: string): Promise<void> {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    })
    await settled()
}

function tenants(count: number, showSearch: boolean, createUrl: string | null = '/zz-tenants/new') {
    return {
        items: Array.from({ length: count }, (_, index) => ({ id: index + 1, name: index === 4 ? 'Österreich GmbH' : `Tenant ${index + 1}` })),
        selectedId: 2,
        currentName: 'Tenant 2',
        showSearch,
        createUrl,
    }
}

async function render(props: ReturnType<typeof tenants>): Promise<void> {
    renderElement(<TenantSwitcher tenants={props} url="/zz-tenant" />)
    await act(() => Promise.all([actionMenuPopup.load(), choiceMenuPopup.load()]))
    await settled()
}

/**
 * The search field in the open popup, focused. Opening moves the focus there
 * in a browser; jsdom has no layout, so the library's initial focus cannot
 * tell the field is visible.
 */
function searchField(): HTMLInputElement {
    const input = document.querySelector<HTMLInputElement>('[data-slot="combobox-content"] [data-slot="combobox-input"]')!
    input.focus()

    return input
}

function visibleChoices(): string[] {
    return [...document.querySelectorAll<HTMLElement>('[data-slot="combobox-item"]')].filter((item) => !item.hasAttribute('hidden')).map((item) => item.textContent?.trim() ?? '')
}

describe('the tenant switcher', () => {
    it('lists a few tenants as a menu and switches to the one chosen', async () => {
        await render(tenants(3, false))
        const trigger = document.querySelector<HTMLElement>('[data-slot="menu-trigger"]')!

        expect(trigger.textContent).toContain('Tenant 2')

        trigger.focus()
        await press('ArrowDown')

        const entries = [...document.querySelectorAll<HTMLElement>('[data-slot="menu-item"]')]
        expect(entries.map((entry) => entry.textContent?.trim())).toEqual(['Tenant 1', 'Tenant 2', 'Tenant 3', 'New Tenant'])
        expect(entries[3].getAttribute('href')).toBe('/zz-tenants/new')

        await press('Enter')

        expect(posts).toEqual([['/zz-tenant', { tenant: 1 }]])
    })

    it('filters many tenants in a search field inside the popup and switches to the one chosen', async () => {
        await render(tenants(12, true))
        const trigger = document.querySelector<HTMLElement>('[data-slot="combobox-trigger"]')!

        trigger.focus()
        await press('ArrowDown')

        const content = document.querySelector<HTMLElement>('[data-slot="combobox-content"]')!
        const input = searchField()

        expect(content.hasAttribute('data-open')).toBe(true)
        expect(content.hasAttribute(POPUP_ATTRIBUTE)).toBe(true)
        expect(content.contains(input)).toBe(true)
        expect(input.getAttribute('aria-label')).toBe('Search tenant')
        expect(visibleChoices()).toHaveLength(12)

        await type(input, 'oster')

        expect(visibleChoices()).toEqual(['Österreich GmbH'])

        await press('Enter')

        expect(posts).toEqual([['/zz-tenant', { tenant: 5 }]])
        expect(content.hasAttribute('data-open')).toBe(false)
        expect(document.activeElement).toBe(trigger)
    })

    it('stays on the current tenant when it is chosen again', async () => {
        await render(tenants(12, true))
        const trigger = document.querySelector<HTMLElement>('[data-slot="combobox-trigger"]')!

        trigger.focus()
        await press('ArrowDown')
        searchField()

        // The current tenant is highlighted on opening.
        expect(document.querySelector('[data-slot="combobox-item"][data-highlighted]')?.textContent?.trim()).toBe('Tenant 2')

        await press('Enter')

        expect(posts).toEqual([])
        expect(trigger.getAttribute('aria-expanded')).toBe('false')
    })

    it('offers "New Tenant" below the searchable list, reached by Tab from the search field', async () => {
        await render(tenants(12, true))
        const trigger = document.querySelector<HTMLElement>('[data-slot="combobox-trigger"]')!

        trigger.focus()
        await press('ArrowDown')
        searchField()

        expect(await press('Tab')).toBe(true)
        expect(document.activeElement?.textContent?.trim()).toBe('New Tenant')
        expect(document.activeElement?.getAttribute('href')).toBe('/zz-tenants/new')
    })
})
