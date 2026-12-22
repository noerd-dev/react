import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createFocusTrap, resetFocusTrapsForTests } from '../core/focus-trap'

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: 'a',
    router: { visit: vi.fn(), on: () => () => {} },
    usePage: () => ({ props: {}, url: '/' }),
    http: { getClient: () => ({ request: vi.fn() }) },
}))

vi.mock('../shell/Sidebar', () => ({ default: () => null }))
vi.mock('../shell/TopBar', () => ({ default: () => null }))

const { flash, flashMessages } = await import('../runtime/flash')
const { default: FlashMessages } = await import('../shell/FlashMessages')
const { setCurrentPage } = await import('../runtime/host')
const { default: AppLayout } = await import('../layouts/AppLayout')

/* What a person without a mouse or with little time can still do. */

const message = () => document.querySelector('[data-noerd-flash]')
const tab = (shiftKey = false) => fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey })

afterEach(() => {
    cleanup()
    act(() => void flashMessages.splice(0, flashMessages.length))
    resetFocusTrapsForTests()
    document.body.innerHTML = ''
})

describe('a message', () => {
    beforeEach(() => void vi.useFakeTimers())
    afterEach(() => void vi.useRealTimers())

    it('waits while it is pointed at or holds the focus, then goes after the time it had left', () => {
        render(<FlashMessages />)
        act(() => flash('Saved'))
        act(() => void vi.advanceTimersByTime(2000))
        act(() => screen.getByRole('button', { name: 'Close' }).focus())
        act(() => void vi.advanceTimersByTime(60_000))
        expect(message()).not.toBeNull()

        act(() => screen.getByRole('button', { name: 'Close' }).blur())
        act(() => void vi.advanceTimersByTime(900))
        expect(message()).not.toBeNull()

        act(() => void vi.advanceTimersByTime(200))
        expect(message()).toBeNull()
    })

    it('stands above the footer of the form on top, never on its buttons', () => {
        const footer = document.createElement('div')
        footer.setAttribute('data-noerd-footer', '')
        document.body.append(footer)
        const height = window.innerHeight
        const box = (top: number, bottom: number, left = 0, right = 1000) => ({ top, bottom, left, right, width: right - left, height: bottom - top }) as DOMRect
        footer.getBoundingClientRect = () => box(height - 70, height)
        let onTop: Element = footer
        document.elementFromPoint = () => onTop

        render(<FlashMessages />)
        const column = document.querySelector<HTMLElement>('[aria-live="polite"]')!
        column.getBoundingClientRect = () => box(0, 50, 680, 1000)
        act(() => flash('Saved'))
        expect(column.style.bottom).toBe('78px')

        // A modal covers the form: its footer no longer counts.
        onTop = document.body
        act(() => void vi.advanceTimersByTime(200))
        expect(column.style.bottom).toBe('16px')
    })

    it('does not hold the next one after it was closed', () => {
        render(<FlashMessages />)
        act(() => flash('First'))
        fireEvent.pointerEnter(message()!.parentElement!)
        fireEvent.click(screen.getByRole('button', { name: 'Close' }))
        expect(message()).toBeNull()

        act(() => flash('Second'))
        act(() => void vi.advanceTimersByTime(3000))
        expect(message()).toBeNull()
    })

    it('is reached with the Tab key from an open modal, and the modal from it', () => {
        render(<FlashMessages />)
        act(() => flash('Refused', 'error'))
        const modal = document.createElement('div')
        modal.innerHTML = '<button>One</button><button>Two</button>'
        document.body.append(modal)
        const [one, two] = [...modal.querySelectorAll('button')] as [HTMLButtonElement, HTMLButtonElement]
        createFocusTrap(modal).activate()
        const close = screen.getByRole('button', { name: 'Close' })

        act(() => two.focus())
        tab()
        expect(document.activeElement).toBe(close)
        tab()
        expect(document.activeElement).toBe(one)
        tab(true)
        expect(document.activeElement).toBe(close)
        tab(true)
        expect(document.activeElement).toBe(two)
    })
})

it('leads past the navigation to the content', () => {
    setCurrentPage({ component: 'zz', url: '/', props: { shell: { banners: null } } } as never)
    render(
        <AppLayout>
            <p>Content</p>
        </AppLayout>,
    )

    fireEvent.click(screen.getByText('Skip to content'))

    expect(document.activeElement?.textContent).toBe('Content')
})
