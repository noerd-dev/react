import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, http: { getClient: () => ({ request: vi.fn() }) } }))
vi.mock('../components/page/PageLayout', () => ({ default: ({ children }: { children?: ReactNode }) => <div>{children}</div> }))

const { default: DashboardCard } = await import('../components/dashboard/DashboardCard')
const { default: NoerdDashboard } = await import('../components/dashboard/NoerdDashboard')
const { setOpener } = await import('../hooks/useSurface')

afterEach(cleanup)

describe('dashboard card', () => {
    it('renders the value it is given as is and escapes it', () => {
        const html = render(<DashboardCard title="Balance" value="<b>€ 38,50</b>" />).container.innerHTML

        expect(html).toContain('Balance')
        expect(html).not.toContain('<b>€ 38,50</b>')
        expect(html).toContain('&lt;b&gt;€ 38,50&lt;/b&gt;')
    })

    it('renders no value line without a value and no anchor without a link', () => {
        const root = render(<DashboardCard title="Orders" />).container.firstElementChild!

        expect(root.querySelector('.text-2xl')).toBeNull()
        expect(root.tagName).toBe('DIV')
    })

    it('leaves a link into a new tab to the browser', () => {
        const root = render(<DashboardCard title="Docs" link={{ url: 'https://example.com', newTab: true }} />).container.firstElementChild!

        expect(root.getAttribute('href')).toBe('https://example.com')
        expect(root.getAttribute('target')).toBe('_blank')
        expect(root.getAttribute('rel')).toBe('noopener')
    })
})

describe('the start page of an app', () => {
    it('draws what its page puts above the sections', () => {
        const { container } = render(
            <NoerdDashboard
                dashboard={{ title: 'Zz', sections: [{ title: 'Items', text: null, actions: [], cards: [{ title: 'Open', icon: null, image: null, value: '3', accent: false, link: null }] }] }}
            >
                <p data-zz-intro>Hello</p>
            </NoerdDashboard>,
        )

        expect(container.innerHTML.indexOf('data-zz-intro')).toBeLessThan(container.innerHTML.indexOf('Items'))
        expect(container.textContent).toContain('Open')
    })

    it('draws the text and the buttons of a section and follows a button', () => {
        const open = vi.fn()
        setOpener(open)
        const section = { title: 'Welcome', text: 'What it does.', actions: [{ label: 'New Thing', icon: 'plus', style: 'primary' as const, link: { url: '/things/create', modal: true } }], cards: [] }
        const { container } = render(<NoerdDashboard dashboard={{ title: 'Zz', sections: [section] }} />)

        expect(container.textContent).toContain('What it does.')
        fireEvent.click(container.querySelector('button')!)
        expect(open.mock.calls[0]![0]).toBe('/things/create')
    })
})
