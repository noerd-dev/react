import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { POPUP_ATTRIBUTE } from '../core/popup'
import { settled } from './ui-support'

const visits: string[] = []

vi.mock('@inertiajs/react', () => ({
    router: { post: vi.fn(), visit: vi.fn() },
    usePage: () => ({ props: {} }),
    // Like Inertia's Link: a click is cancelled and turned into a visit.
    Link: ({ href, onClick, children, ...attrs }: { href: string; onClick?: (event: React.MouseEvent) => void; children?: ReactNode }) => (
        <a
            {...attrs}
            href={href}
            onClick={(event) => {
                onClick?.(event)
                event.preventDefault()
                visits.push(href)
            }}
        >
            {children}
        </a>
    ),
}))

const { default: ActionMenu } = await import('../components/ui/ActionMenu')
const { default: ActionMenuItem } = await import('../components/ui/ActionMenuItem')
const { default: ActionMenuSeparator } = await import('../components/ui/ActionMenuSeparator')
const { actionMenuPopup } = await import('../components/ui/lazy-popup')

/*
 | The action menu on the UI library's Menu: the caller binds the trigger props
 | the `trigger` render prop hands over; the entries tell their caller `onClick`
 | however they were chosen, and the menu closes afterwards — also when the
 | handler cancelled the event. Escape never reaches a modal around.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
    visits.length = 0
})

function trigger(): HTMLElement {
    return document.querySelector<HTMLElement>('[data-slot="menu-trigger"]')!
}

function content(): HTMLElement | null {
    return document.querySelector<HTMLElement>('[data-slot="menu-content"]')
}

function isOpen(): boolean {
    const element = content()

    return element !== null && element.hasAttribute('data-open') && !element.hasAttribute('hidden')
}

function items(): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>('[data-slot="menu-item"]')]
}

async function press(key: string, target: Element = document.activeElement ?? document.body): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    await settled()

    return event.defaultPrevented
}

async function pointerPress(element: HTMLElement): Promise<void> {
    element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, detail: 1 }))
    element.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, cancelable: true, button: 0, detail: 1 }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, detail: 1 }))
    await settled()
}

async function renderMenu() {
    const log: string[] = []
    render(
        <div>
            <textarea id="editor" />
            <ActionMenu
                align="left"
                trigger={({ props }) => (
                    <button {...props} id="mine" className="zz-trigger">
                        Open
                    </button>
                )}
            >
                <ActionMenuItem onClick={(event) => log.push(`edit:${event.type}`)}>Edit</ActionMenuItem>
                <ActionMenuItem href="/zz-plain">Plain link</ActionMenuItem>
                <ActionMenuSeparator />
                <ActionMenuItem href="/zz-page" navigate>
                    Page
                </ActionMenuItem>
                <ActionMenuItem
                    onClick={(event) => {
                        event.preventDefault()
                        log.push(`insert:${event.type}`)
                        document.getElementById('editor')!.focus()
                    }}
                >
                    Insert
                </ActionMenuItem>
            </ActionMenu>
        </div>,
        { container: document.body.appendChild(document.createElement('div')) },
    )
    await actionMenuPopup.load()
    await settled()

    return { log }
}

describe('the action menu', () => {
    it('renders a stand-in trigger with the caller’s markup until the library has loaded', async () => {
        // The first test of the file: the library's half is not loaded yet.
        render(
            <ActionMenu
                trigger={({ props }) => (
                    <button {...props} className="zz-trigger">
                        Open
                    </button>
                )}
            />,
        )

        const standIn = document.querySelector<HTMLButtonElement>('.zz-trigger')!

        expect(standIn.getAttribute('aria-haspopup')).toBe('menu')
        expect(standIn.getAttribute('aria-expanded')).toBe('false')
        expect(standIn.type).toBe('button')

        await actionMenuPopup.load()
        await settled()

        expect(trigger().classList.contains('zz-trigger')).toBe(true)
        expect(trigger().getAttribute('aria-haspopup')).toBe('menu')
    })

    it('opens and closes through the trigger props, and on a pointer press', async () => {
        await renderMenu()

        expect(trigger().getAttribute('aria-expanded')).toBe('false')

        await pointerPress(trigger())

        expect(isOpen()).toBe(true)
        expect(trigger().getAttribute('aria-expanded')).toBe('true')

        await pointerPress(trigger())

        expect(isOpen()).toBe(false)
    })

    it('marks its content as a popup', async () => {
        await renderMenu()
        await pointerPress(trigger())

        expect(content()!.hasAttribute(POPUP_ATTRIBUTE)).toBe(true)
        expect(content()!.getAttribute('role')).toBe('menu')
    })

    it('moves between the entries with the arrows', async () => {
        await renderMenu()
        trigger().focus()

        await press('ArrowDown')

        expect(isOpen()).toBe(true)
        expect(document.activeElement?.textContent).toBe('Edit')

        await press('ArrowDown')
        expect(document.activeElement?.textContent).toBe('Plain link')

        await press('End')
        expect(document.activeElement?.textContent).toBe('Insert')
    })

    it('tells the caller onClick on a press and on Enter, then closes', async () => {
        const { log } = await renderMenu()

        await pointerPress(trigger())
        await pointerPress(items()[0])

        expect(log).toEqual(['edit:click'])
        expect(isOpen()).toBe(false)

        trigger().focus()
        await press('ArrowDown')

        expect(await press('Enter')).toBe(true)
        expect(log).toEqual(['edit:click', 'edit:click'])
        expect(isOpen()).toBe(false)
    })

    it('closes after an entry whose handler cancelled the event, leaving the focus where the handler put it', async () => {
        const { log } = await renderMenu()

        await pointerPress(trigger())
        await pointerPress(items()[3])

        expect(log).toEqual(['insert:click'])
        expect(isOpen()).toBe(false)
        expect(document.activeElement?.id).toBe('editor')
    })

    it('renders link entries as anchors', async () => {
        await renderMenu()
        await pointerPress(trigger())

        expect(items()[1].tagName).toBe('A')
        expect(items()[1].getAttribute('href')).toBe('/zz-plain')
        expect(items()[2].getAttribute('href')).toBe('/zz-page')

        await pointerPress(items()[2])

        expect(visits).toEqual(['/zz-page'])
    })

    it('closes on Escape and marks the key handled, so a modal around stays open', async () => {
        await renderMenu()
        trigger().focus()
        await press('ArrowDown')

        expect(await press('Escape')).toBe(true)
        expect(isOpen()).toBe(false)
        expect(document.activeElement).toBe(trigger())
    })

    it('draws the separator between the entries', async () => {
        await renderMenu()
        await pointerPress(trigger())

        expect(content()!.querySelector('[role="separator"]')).not.toBeNull()
    })
})
