import { afterEach, describe, expect, it, vi, type Mock } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import type { RelationTile } from '../components/detail/types'
import type { OpenOptions, Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    router: { visit: vi.fn() },
}))

const { default: RelationTiles } = await import('../components/detail/RelationTiles')
const { SurfaceProvider } = await import('../hooks/useSurface')
const { testRecordForm } = await import('../testing/record-form')

/*
 | The relation tiles above a saved record's form
 | (components/detail/RelationTiles.tsx): one button per tile with its icon,
 | label and count, hidden by its conditions. A click opens the tile's page
 | as a modal above the form, and the form reads again once that modal closed.
 */

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

function fakeSurface(): Surface & { follow: Mock<Surface['follow']>; reload: Mock<Surface['reload']> } {
    return {
        kind: 'page',
        asked: () => '',
        url: '/parties/1/edit',
        loading: false,
        parent: null,
        visit: vi.fn(async () => true),
        reload: vi.fn<Surface['reload']>(async () => true),
        follow: vi.fn<Surface['follow']>(),
        close: vi.fn(),
        changed: vi.fn(async () => {}),
        select: null,
        selectMany: null,
        children: new Set(),
    }
}

function renderTiles(tiles: RelationTile[], values: Record<string, unknown> = {}) {
    const surface = fakeSurface()
    const { wrapper: Form } = testRecordForm(values)
    const view = render(
        <SurfaceProvider surface={surface}>
            <Form>
                <RelationTiles tiles={tiles} />
            </Form>
        </SurfaceProvider>,
    )

    return { container: view.container, surface }
}

const tiles: RelationTile[] = [
    { key: 'relation-0', label: 'Contact Persons', icon: 'users', count: 3, url: '/party/contact-persons?party_id=1', show: null },
    { key: 'relation-1', label: 'Notes', icon: null, count: null, url: '/party/notes?party_id=1', show: null },
    { key: 'relation-2', label: 'Bank Accounts', icon: 'banknote', count: 0, url: '/party/bank-accounts?party_id=1', show: [{ path: 'is_company', value: null, negate: false }] },
]

const relation = (container: HTMLElement, key: string) => container.querySelector<HTMLElement>(`[data-noerd-relation="${key}"]`)!

describe('the relation tiles of a record', () => {
    it('render a button per tile with its label and count', () => {
        const { container } = renderTiles(tiles, { is_company: true })

        const buttons = Array.from(container.querySelectorAll<HTMLElement>('[data-noerd-relation]'))
        expect(buttons.map((button) => button.getAttribute('data-noerd-relation'))).toEqual(['relation-0', 'relation-1', 'relation-2'])
        expect(buttons.every((button) => button.tagName === 'BUTTON' && button.getAttribute('type') === 'button')).toBe(true)

        expect(buttons[0].textContent).toContain('Contact Persons')
        expect(buttons[0].querySelector('[data-noerd-relation-count]')?.textContent).toBe('3')
        expect(buttons[0].getAttribute('aria-label')).toBe('Contact Persons (3)')
        // A label too long for the tile wraps; the tooltip names it whole.
        expect(buttons[0].getAttribute('title')).toBe('Contact Persons')

        // No number: no badge, the label alone names the button.
        expect(buttons[1].querySelector('[data-noerd-relation-count]')).toBeNull()
        expect(buttons[1].getAttribute('aria-label')).toBe('Notes')

        // Zero is a number.
        expect(buttons[2].querySelector('[data-noerd-relation-count]')?.textContent).toBe('0')

        expect(container.querySelector('[data-noerd-relations]')?.getAttribute('role')).toBe('group')
    })

    it('hide a tile while its condition does not hold, and the row once none is left', () => {
        const { container } = renderTiles(tiles, { is_company: false })

        expect(relation(container, 'relation-2').style.display).toBe('none')
        expect(relation(container, 'relation-0').style.display).toBe('')

        const conditional = renderTiles([tiles[2]], { is_company: false })
        expect(conditional.container.querySelector<HTMLElement>('[data-noerd-relations]')!.style.display).toBe('none')
    })

    it('render nothing without tiles', () => {
        const { container } = renderTiles([])

        expect(container.querySelector('[data-noerd-relations]')).toBeNull()
    })

    it('open the page of a tile as a modal and read the form again once it closed', async () => {
        const { container, surface } = renderTiles(tiles, { is_company: true })

        fireEvent.click(relation(container, 'relation-0'))
        await act(async () => {})

        expect(surface.follow).toHaveBeenCalledTimes(1)
        const [link, options] = surface.follow.mock.calls[0] as [unknown, OpenOptions]
        expect(link).toEqual({ url: '/party/contact-persons?party_id=1', modal: true })
        expect(surface.reload).not.toHaveBeenCalled()

        options.onClose?.()

        expect(surface.reload).toHaveBeenCalledTimes(1)
    })
})
