import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ComponentType, ReactNode } from 'react'
import type { Surface } from '../hooks/useSurface'

const heads: string[] = []

vi.mock('@inertiajs/react', () => ({
    Head: ({ title }: { title: string }) => (heads.push(title), null),
    router: { visit: vi.fn() },
    http: { getClient: () => ({ request: vi.fn() }) },
}))

const { default: PageLayout } = await import('../components/page/PageLayout')
const { default: SetupPage } = await import('../components/setup/SetupPage')
const { ModalContext } = await import('../modal/context')
const { SurfaceProvider } = await import('../hooks/useSurface')

/*
 | The frame every page stands in (components/page/PageLayout.tsx).
 */

afterEach(() => {
    cleanup()
    heads.length = 0
})

function mountIn(kind: Surface['kind'], Component: ComponentType<any>, props: Record<string, unknown>, children: ReactNode, footer?: ReactNode) {
    const child = { reload: vi.fn(async () => {}) }
    const surface = {
        kind,
        children: new Set([child]),
        follow: vi.fn(),
        reload: vi.fn(async () => {}),
        changed: vi.fn(async () => {}),
        close: vi.fn(),
    }
    const view = render(
        <SurfaceProvider surface={surface as unknown as Surface}>
            <Component {...props} footer={footer}>
                {children}
            </Component>
        </SurfaceProvider>,
    )

    return { view, surface, child }
}

describe('the frame of a page', () => {
    it('fills the screen and scrolls its body as a page of its own', () => {
        const { view } = mountIn('page', PageLayout, { title: 'Items', height: 'fill' }, <p>Body</p>)

        expect(heads).toEqual(['Items'])
        expect(view.container.querySelector('[data-noerd-page]')!.className).toContain('h-[calc(')
        expect([...view.container.querySelector('p')!.parentElement!.classList]).toEqual(expect.arrayContaining(['relative', 'overflow-y-auto']))
    })

    it.each([
        ['full', true],
        ['fill', false],
    ] as const)('keeps its height in a modal only when it is meant to be full (%s)', (height, fixed) => {
        const context = { isModal: true, isRight: false, modalControlsClass: '', modalTitleId: 'title', modalFullscreen: false, modalKey: 'a' }
        const { view } = mountIn(
            'modal',
            (props) => (
                <ModalContext.Provider value={context}>
                    <PageLayout {...(props as { title: string })} />
                </ModalContext.Provider>
            ),
            { title: 'Items', height },
            <p>Body</p>,
        )

        expect(view.container.querySelector('[data-noerd-page]')!.className.includes('sm:min-h-[calc(100dvh-7rem)]')).toBe(fixed)
        expect(view.container.querySelector('p')!.parentElement?.className).toContain('overflow-y-auto')
    })

    it('leaves height and scrolling to the page around it when embedded', () => {
        const { view } = mountIn('embed', PageLayout, { title: 'Items', height: 'fill' }, <p>Body</p>)

        expect(heads).toEqual([])
        expect(view.container.querySelector('[data-noerd-page]')!.className).not.toContain('h-[calc(')
        expect(view.container.querySelector('p')!.parentElement?.className ?? '').not.toContain('overflow-y-auto')
    })

    it('shows no title row and no footer it was not given', () => {
        const { view } = mountIn('embed', PageLayout, { title: 'Items', bareEmbed: true, hasFooter: false }, <p>Body</p>, <button>Save</button>)

        expect(view.container.textContent).toBe('Body')
    })
})

describe('a setup page', () => {
    it.each([
        ['page', true],
        ['modal', true],
        ['embed', false],
    ] as const)('puts its buttons to the right unless it is embedded (%s)', (kind, right) => {
        const { view } = mountIn(kind, SetupPage, { title: 'Apps' }, <p>Body</p>, <button>Save</button>)

        expect(view.container.querySelector('button')!.parentElement?.classList.contains('justify-end')).toBe(right)
        expect(view.container.textContent!.includes('Apps')).toBe(right)
    })
})
