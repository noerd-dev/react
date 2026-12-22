import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import Button from '../components/ui/Button'
import { ButtonThemeContext } from '../components/ui/context'

/*
 | The button: theme-aware sizing, the icon-only variants, the library's press and
 | the plain <button> of a library trigger. The Lucide icons load lazily.
 */

const COMPACT_BUTTON_CLASSES = 'h-7 px-2.5 py-1 text-xs'

afterEach(() => cleanup())

function elementWithClasses(html: string, classes: string[]): boolean {
    return [...html.matchAll(/class="([^"]*)"/g)].some((match) => {
        const present = match[1].trim().split(/\s+/)

        return classes.every((cls) => present.includes(cls))
    })
}

async function settle(): Promise<void> {
    for (let i = 0; i < 5; i++) {
        await act(async () => {
            await vi.dynamicImportSettled()
            await new Promise((resolve) => setTimeout(resolve, 0))
        })
    }
}

async function html(props: Record<string, unknown>, theme: string | null = null): Promise<string> {
    const view = render(
        <ButtonThemeContext value={theme}>
            <Button {...props} />
        </ButtonThemeContext>,
    )
    await settle()

    return view.container.innerHTML
}

describe('theme-aware sizing', () => {
    it('renders the default size without a theme', async () => {
        expect(elementWithClasses(await html({}), ['h-8', 'px-4', 'py-1.5', 'text-sm'])).toBe(true)
    })

    it('follows the active theme when no explicit size is given', async () => {
        expect(elementWithClasses(await html({}, COMPACT_BUTTON_CLASSES), COMPACT_BUTTON_CLASSES.split(' '))).toBe(true)
    })

    it('lets an explicit size win over the theme', async () => {
        const result = await html({ size: 'lg' }, COMPACT_BUTTON_CLASSES)

        expect(elementWithClasses(result, ['h-10', 'px-5', 'py-2.5', 'text-base'])).toBe(true)
        expect(elementWithClasses(result, ['h-7'])).toBe(false)
    })

    it('accepts the theme classes as an explicit prop', async () => {
        expect(elementWithClasses(await html({ theme: COMPACT_BUTTON_CLASSES }), COMPACT_BUTTON_CLASSES.split(' '))).toBe(true)
    })

    it('lets a theme replace the default corner rounding, and keeps it otherwise', async () => {
        const numbered = await html({}, 'h-9 px-4 py-1.5 text-sm rounded-none')
        const compact = await html({}, COMPACT_BUTTON_CLASSES)

        expect(numbered).toContain('rounded-none')
        expect(numbered).not.toContain('rounded-sm')
        expect(compact).toContain('rounded-sm')
    })

    it('keeps icon-only variants at their fixed square size under a theme', async () => {
        const result = await html({ variant: 'control', icon: 'columns-3', type: 'button' }, COMPACT_BUTTON_CLASSES)

        expect(elementWithClasses(result, ['h-8', 'w-8'])).toBe(true)
        expect(elementWithClasses(result, ['h-7'])).toBe(false)
    })
})

describe('variants and icons', () => {
    it('renders a bordered square control with a small Lucide icon', async () => {
        const result = await html({ variant: 'control', icon: 'columns-3', type: 'button' })

        expect(elementWithClasses(result, ['border', 'border-gray-300', 'h-8', 'w-8'])).toBe(true)
        expect(elementWithClasses(result, ['w-4', 'h-4'])).toBe(true)
        expect(result).toContain('lucide')
    })

    it('gives a danger button the trash icon and a primary button the submit type', async () => {
        const danger = await html({ variant: 'danger' })
        cleanup()
        const primary = await html({})

        expect(danger).toContain('lucide-trash')
        expect(primary).toContain('type="submit"')
    })

    it('shows the spinner instead of the icon while loading', async () => {
        const result = await html({ icon: 'columns-3', loading: true, type: 'button' })

        expect(result).toContain('animate-spin')
        expect(result).toContain('display: none')
    })

    it('merges className and passes data and aria attributes on', async () => {
        const view = render(<Button type="button" className="ml-2" data-action="x" aria-label="Run" />)
        const button = view.container.querySelector('button')!

        expect(button.className).toContain('ml-2')
        expect(button.getAttribute('data-action')).toBe('x')
        expect(button.getAttribute('aria-label')).toBe('Run')
    })
})

describe('press', () => {
    it('hands the click on and never stays pending', async () => {
        const onClick = vi.fn(() => Promise.resolve())
        const view = render(
            <Button type="button" onClick={onClick}>
                Go
            </Button>,
        )
        const button = view.getByText('Go').closest('button')!

        await act(async () => fireEvent.click(button))
        await act(async () => fireEvent.click(button))

        expect(onClick).toHaveBeenCalledTimes(2)
        expect(button.hasAttribute('data-pending')).toBe(false)
    })

    it('stays a plain button as the trigger of another library part', () => {
        const onClick = vi.fn()
        const view = render(<Button type="button" data-slot="menu-trigger" onClick={onClick} />)
        const button = view.container.querySelector('button')!

        fireEvent.click(button)

        expect(button.getAttribute('data-slot')).toBe('menu-trigger')
        expect(onClick).toHaveBeenCalledOnce()
    })
})
