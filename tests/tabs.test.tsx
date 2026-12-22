import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { settle } from '@ui-sdk/core/testing'
import type { Condition, TabEntry } from '../components/detail/types'

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    router: { post: vi.fn(), visit: vi.fn() },
    Link: ({ href, children, ...attributes }: { href: string; children?: ReactNode }) => (
        <a {...attributes} href={href}>
            {children}
        </a>
    ),
}))

const { default: Tabs } = await import('../components/detail/Tabs')
const { default: TabPanel } = await import('../components/detail/TabPanel')
const { PageChromeProvider } = await import('../hooks/usePageChrome')
const { testRecordForm } = await import('../testing/record-form')
const { activeListId, useListKeyboard } = await import('../hooks/useKeyboard')
const { resetForTests } = await import('../modal')

/*
 | The tab bar of a form (components/detail/Tabs.tsx) on the UI library's
 | Tabs (components/ui/TabBar.tsx), with the panels of the form
 | (components/detail/TabPanel.tsx) as its own components. The page chrome
 | holds the open tab: the bar shows it and asks selectTab() for another,
 | never on mount. Tabs and panels point at each other by ids unique per
 | form; an inactive panel stays mounted and is inert. A link leads away and
 | is no tab. The arrows skip a tab a condition hides, activate at once
 | unless a tab embeds a page, and never reach the row navigation of a list
 | on the same page. The look and the focus ring are checked in a browser.
 */

beforeEach(() => {
    resetForTests()
    activeListId.value = null
    // jsdom has no layout: an element is visible unless it or an ancestor is display: none.
    Element.prototype.checkVisibility = function (this: Element): boolean {
        for (let node: Element | null = this; node; node = node.parentElement) {
            if ((node as HTMLElement).style?.display === 'none') {
                return false
            }
        }

        return true
    }
})

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
    delete (Element.prototype as Partial<Element>).checkVisibility
    vi.restoreAllMocks()
})

/** Lets the library's scheduled work land. */
async function settled(): Promise<void> {
    await act(async () => {
        await settle()
    })
    await act(async () => {})
}

/** A key on the focused element; returns whether something cancelled it. */
async function press(key: string, target: Element = document.activeElement ?? document.body): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    act(() => {
        target.dispatchEvent(event)
    })
    await settled()

    return event.defaultPrevented
}

function panelTab(key: string, label: string, show: Condition[] | null = null): TabEntry {
    return { key, label, show, kind: 'panel', number: Number(key.replace('tab-', '')) + 1 }
}

const showIfCompany: Condition[] = [{ path: 'is_company', value: null, negate: false }]

interface FormOptions {
    tabs: TabEntry[]
    current?: string
    errorTabs?: string[]
    values?: Record<string, unknown>
    /** Renders a list with row navigation inside the panel of this tab. */
    listIn?: string
}

interface Form {
    current: () => string
    setCurrent: (tab: string) => Promise<void>
    selectTab: ReturnType<typeof vi.fn>
    setErrorTabs: (tabs: string[]) => Promise<void>
    selectedRow: () => number
}

/** A form as NoerdDetail builds it: the page chrome, the bar and a panel per tab that is no link. */
function renderForm(options: FormOptions): Form {
    const state = {
        current: options.current ?? options.tabs.find((tab) => tab.kind !== 'link')?.key ?? '',
        setCurrent: (_tab: string) => {},
        setErrorTabs: (_tabs: string[]) => {},
        row: 0,
    }
    const selectTab = vi.fn((tab: string) => state.setCurrent(tab))
    const { form, wrapper: RecordForm } = testRecordForm(options.values ?? {})

    function List() {
        state.row = useListKeyboard({ listId: 'zz-addresses', rowCount: () => 3, onEnter: () => {} }).selectedRow

        return (
            <ul data-zz-list="">
                <li>One</li>
                <li>Two</li>
                <li>Three</li>
            </ul>
        )
    }

    function FormHost() {
        const [current, setCurrent] = useState(state.current)
        const [errorTabs, setErrorTabs] = useState(options.errorTabs ?? [])
        state.current = current
        state.setCurrent = setCurrent
        state.setErrorTabs = setErrorTabs

        return (
            <PageChromeProvider value={{ currentTab: current, errorTabs, saveFailed: false, isModal: false, isNestedPage: false, selectTab }}>
                <form>
                    <Tabs tabs={options.tabs} />
                    {options.tabs
                        .filter((tab) => tab.kind !== 'link')
                        .map((tab) => (
                            <TabPanel key={tab.key} tab={tab.key} show={!tab.show || !!form.values[tab.show[0].path]}>
                                <input name={`zz-${tab.key}`} />
                                {options.listIn === tab.key ? <List /> : null}
                            </TabPanel>
                        ))}
                </form>
            </PageChromeProvider>
        )
    }

    render(
        <RecordForm>
            <FormHost />
        </RecordForm>,
    )

    return {
        current: () => state.current,
        setCurrent: async (tab) => {
            act(() => state.setCurrent(tab))
            await settled()
        },
        selectTab,
        setErrorTabs: async (tabs) => {
            act(() => state.setErrorTabs(tabs))
            await settled()
        },
        selectedRow: () => state.row,
    }
}

function tabs(): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>('[role="tab"]')]
}

function tab(label: string): HTMLElement {
    const found = tabs().find((element) => element.textContent?.trim().startsWith(label))
    if (!found) {
        throw new Error(`No tab ${label}`)
    }

    return found
}

function panel(key: string): HTMLElement {
    return document.querySelector<HTMLElement>(`[data-noerd-tab-panel="${key}"]`)!
}

async function click(element: HTMLElement): Promise<void> {
    act(() => element.click())
    await settled()
}

const threeTabs = (): TabEntry[] => [panelTab('tab-0', 'General'), panelTab('tab-1', 'Notes'), panelTab('tab-2', 'Billing')]

describe('tab bar', () => {
    it('is one tab list with a tab per panel, each wired to its panel', async () => {
        renderForm({ tabs: threeTabs() })
        await settled()

        const list = document.querySelector('[role="tablist"]')!
        expect(list.getAttribute('aria-label')).toBe('Tabs')
        expect(tabs()).toHaveLength(3)

        for (const [index, key] of ['tab-0', 'tab-1', 'tab-2'].entries()) {
            const element = tabs()[index]
            const own = panel(key)

            expect(own.getAttribute('role')).toBe('tabpanel')
            expect(element.getAttribute('aria-controls')).toBe(own.id)
            expect(own.getAttribute('aria-labelledby')).toBe(element.id)
            expect(document.querySelectorAll(`#${element.id}`)).toHaveLength(1)
        }
    })

    it('gives two forms on screen ids of their own', async () => {
        renderForm({ tabs: threeTabs() })
        renderForm({ tabs: threeTabs() })
        await settled()

        const ids = [...document.querySelectorAll('[role="tab"], [role="tabpanel"]')].map((element) => element.id)
        expect(new Set(ids).size).toBe(12)

        const panels = [...document.querySelectorAll<HTMLElement>('[data-noerd-tab-panel="tab-1"]')]
        expect(panels.map((element) => document.getElementById(element.getAttribute('aria-labelledby')!)?.closest('form'))).toEqual(panels.map((element) => element.closest('form')))
    })

    it('shows the open tab of the page chrome and asks it for nothing on mount', async () => {
        const form = renderForm({ tabs: threeTabs(), current: 'tab-1' })
        await settled()

        expect(form.selectTab).not.toHaveBeenCalled()
        expect(tabs().map((element) => element.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false'])
        expect(tab('Notes').className).toContain('border-brand-primary!')
        expect(tab('Notes').tabIndex).toBe(0)
        expect(tab('General').tabIndex).toBe(-1)

        await form.setCurrent('tab-2')

        expect(tab('Billing').getAttribute('aria-selected')).toBe('true')
        expect(tab('Notes').getAttribute('aria-selected')).toBe('false')
        expect(form.selectTab).not.toHaveBeenCalled()
    })

    it('selects nothing while the page chrome names no tab', async () => {
        const form = renderForm({ tabs: threeTabs(), current: '' })
        await settled()

        expect(form.selectTab).not.toHaveBeenCalled()
        expect(tabs().every((element) => element.getAttribute('aria-selected') === 'false')).toBe(true)
        expect(form.current()).toBe('')
    })

    it('asks the page chrome for the tab that was pressed', async () => {
        const form = renderForm({ tabs: threeTabs() })
        await settled()

        await click(tab('Billing'))

        expect(form.selectTab).toHaveBeenCalledWith('tab-2')
        expect(tab('Billing').getAttribute('aria-selected')).toBe('true')
        expect(panel('tab-2').hasAttribute('inert')).toBe(false)
    })

    it('keeps inactive panels mounted and inert', async () => {
        const form = renderForm({ tabs: threeTabs() })
        await settled()

        expect(panel('tab-0').hasAttribute('inert')).toBe(false)
        expect(panel('tab-1').hasAttribute('inert')).toBe(true)
        expect(panel('tab-2').hasAttribute('inert')).toBe(true)
        expect(panel('tab-1').querySelector('input[name="zz-tab-1"]')).not.toBeNull()

        await form.setCurrent('tab-1')

        expect(panel('tab-0').hasAttribute('inert')).toBe(true)
        expect(panel('tab-0').querySelector('input[name="zz-tab-0"]')).not.toBeNull()
        expect(panel('tab-1').hasAttribute('inert')).toBe(false)
        expect(panel('tab-1').className).toContain('visible')
    })

    it('marks the tabs holding an error with a dot', async () => {
        const form = renderForm({ tabs: threeTabs(), errorTabs: ['tab-2'] })
        await settled()

        const dot = tab('Billing').querySelector('[data-noerd-tab-error]')
        expect(dot?.textContent).toBe('Contains errors')
        expect(tab('General').querySelector('[data-noerd-tab-error]')).toBeNull()

        await form.setErrorTabs([])

        expect(document.querySelector('[data-noerd-tab-error]')).toBeNull()
    })

    it('keeps a link outside the tab list, in the order of the layout', async () => {
        const link: TabEntry = { key: 'tab-3', label: 'Invoices', show: null, kind: 'link', url: '/zz-invoices' }
        const first: TabEntry = { key: 'tab-9', label: 'Back', show: null, kind: 'link', url: '/zz-back' }
        renderForm({ tabs: [first, ...threeTabs(), link] })
        await settled()

        const list = document.querySelector('[role="tablist"]')!
        expect(list.querySelectorAll('a')).toHaveLength(0)
        expect(tabs()).toHaveLength(3)

        const anchors = [...document.querySelectorAll<HTMLAnchorElement>('a')]
        expect(anchors.map((anchor) => anchor.getAttribute('href'))).toEqual(['/zz-back', '/zz-invoices'])
        expect(anchors.every((anchor) => !anchor.hasAttribute('role'))).toBe(true)

        const order = [...document.querySelectorAll('a, [role="tab"]')].map((element) => element.textContent?.trim())
        expect(order).toEqual(['Back', 'General', 'Notes', 'Billing', 'Invoices'])
    })
})

describe('tab bar keys', () => {
    it('moves with the arrows, Home and End and selects at once without an embedded page', async () => {
        const form = renderForm({ tabs: threeTabs() })
        await settled()
        tab('General').focus()

        expect(await press('ArrowRight')).toBe(true)
        expect(document.activeElement).toBe(tab('Notes'))
        expect(form.selectTab).toHaveBeenLastCalledWith('tab-1')

        await press('End')
        expect(document.activeElement).toBe(tab('Billing'))
        expect(form.current()).toBe('tab-2')

        await press('ArrowRight')
        expect(document.activeElement).toBe(tab('General'))

        await press('ArrowLeft')
        expect(document.activeElement).toBe(tab('Billing'))

        await press('Home')
        expect(document.activeElement).toBe(tab('General'))
        expect(form.current()).toBe('tab-0')
    })

    it('only moves the focus while a tab embeds a page; Enter and Space select', async () => {
        const embed: TabEntry = { key: 'tab-1', label: 'Addresses', show: null, kind: 'embed', url: '/zz-addresses' }
        const form = renderForm({ tabs: [panelTab('tab-0', 'General'), embed, panelTab('tab-2', 'Billing')] })
        await settled()
        tab('General').focus()

        await press('ArrowRight')
        expect(document.activeElement).toBe(tab('Addresses'))
        expect(form.selectTab).not.toHaveBeenCalled()
        expect(tab('General').getAttribute('aria-selected')).toBe('true')
        expect(tab('Addresses').tabIndex).toBe(0)

        await press('End')
        expect(document.activeElement).toBe(tab('Billing'))
        expect(form.selectTab).not.toHaveBeenCalled()

        // A button's own Enter and Space end in a click, which the browser sends; jsdom does not.
        await click(tab('Billing'))
        expect(form.selectTab).toHaveBeenCalledTimes(1)
        expect(form.current()).toBe('tab-2')
    })

    it('skips a tab a condition hides', async () => {
        const tabsWithCondition = [panelTab('tab-0', 'General'), panelTab('tab-1', 'Company', showIfCompany), panelTab('tab-2', 'Billing')]
        const form = renderForm({ tabs: tabsWithCondition, values: { is_company: false } })
        await settled()

        expect(tab('Company').closest<HTMLElement>('.inline-flex')!.style.display).toBe('none')

        tab('General').focus()
        await press('ArrowRight')
        expect(document.activeElement).toBe(tab('Billing'))
        expect(form.current()).toBe('tab-2')

        await press('ArrowLeft')
        expect(document.activeElement).toBe(tab('General'))
        expect(form.selectTab).not.toHaveBeenCalledWith('tab-1')
    })

    it('keeps the bar reachable with Tab while the open tab is hidden', async () => {
        const tabsWithCondition = [panelTab('tab-0', 'General'), panelTab('tab-1', 'Company', showIfCompany), panelTab('tab-2', 'Billing')]
        const form = renderForm({ tabs: tabsWithCondition, current: 'tab-1', values: { is_company: false } })
        await settled()

        // The open tab stays open (its panel hidden as well), the Tab stop moves to a tab one can see.
        expect(form.current()).toBe('tab-1')
        expect(tab('Company').getAttribute('aria-selected')).toBe('true')
        expect(tab('Company').tabIndex).toBe(-1)
        expect(tab('General').tabIndex).toBe(0)
        expect(panel('tab-1').style.display).toBe('none')
        expect(form.selectTab).not.toHaveBeenCalled()
    })

    it('keeps the arrows on the tabs away from the rows of a list in a tab', async () => {
        const embed: TabEntry = { key: 'tab-1', label: 'Addresses', show: null, kind: 'embed', url: '/zz-addresses' }
        const form = renderForm({ tabs: [panelTab('tab-0', 'General'), embed], current: 'tab-1', listIn: 'tab-1' })
        await settled()

        tab('Addresses').focus()
        await press('ArrowDown')
        await press('ArrowUp')
        await press('ArrowDown')
        expect(form.selectedRow()).toBe(0)

        await press('ArrowLeft')
        expect(document.activeElement).toBe(tab('General'))
        expect(form.selectedRow()).toBe(0)

        await press('ArrowDown', document.body)
        expect(form.selectedRow()).toBe(1)
    })
})
