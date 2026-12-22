import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { focusableElements } from '../core/focus-trap'
import type { Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    Head: () => null,
    router: { visit: vi.fn(), on: () => () => {} },
}))

const { default: NoerdDetail } = await import('../components/detail/NoerdDetail')
const { SurfaceProvider } = await import('../hooks/useSurface')
const { default: registerCore } = await import('../noerd-module')
const { noerd } = await import('../runtime/registry')

registerCore(noerd)

/* Whoever fills in a form tabs from field to field; the buttons around them keep the pointer and their shortcuts. */

const fixture = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../testing/contract/noerd/SetupLanguageDetail.json'), 'utf8')).props.detail

afterEach(() => cleanup())

async function stopsOf(shortcuts: { save?: string; delete?: string }): Promise<HTMLElement[]> {
    const surface = { kind: 'page', children: new Set(), fieldsOnly: false, reload: vi.fn(), changed: vi.fn(), close: vi.fn() }
    const detail = structuredClone(fixture)
    Object.assign(detail.page, {
        shortcuts,
        canSave: true,
        canDelete: true,
        actions: [{ label: 'Plan offboarding', icon: null, show: null, link: { url: '/zz', modal: true, newTab: false }, confirm: null }],
        tools: [{ key: 'history', label: 'History', icon: 'history', link: { url: '/zz-history', modal: true, newTab: false } }],
    })
    detail.form.tabs = [
        { key: `tab-${detail.form.panels[0].number}`, label: 'General', show: null, kind: 'panel', number: detail.form.panels[0].number },
        { key: 'zz-further', label: 'Further', show: null, kind: 'panel', number: 99 },
    ]
    detail.form.relations = [{ key: 'absences', label: 'Absences', icon: null, count: 2, url: '/zz-absences', show: null }]

    const { container } = render(
        <SurfaceProvider surface={surface as unknown as Surface}>
            <NoerdDetail detail={detail} />
        </SurfaceProvider>,
    )
    await waitFor(() => expect(container.querySelector('input')).not.toBeNull())

    // jsdom knows no checkVisibility(), so the buttons of the open question are left out by hand.
    return focusableElements(container).filter((element) => element.style.display !== 'none')
}

const isField = (element: HTMLElement): boolean => element.matches('input, select, textarea, [role="checkbox"], [role="switch"], [role="combobox"]')

it('leads the Tab key through the fields alone', async () => {
    const stops = await stopsOf({ save: 'ctrl+enter', delete: 'ctrl+backspace' })

    expect(stops.length).toBeGreaterThan(1)
    expect(stops.filter((element) => !isField(element))).toEqual([])
    for (const name of ['Absences (2)', 'Plan offboarding', 'History', 'Save', 'Delete']) {
        expect(screen.getByRole('button', { name }).tabIndex, name).toBe(-1)
    }
    expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([-1, -1])
})

it('keeps every button in reach of a form nobody saves', async () => {
    const stops = await stopsOf({})

    for (const name of ['Absences (2)', 'Plan offboarding', 'History', 'Save', 'Delete']) {
        expect(stops).toContain(screen.getByRole('button', { name }))
    }
})
