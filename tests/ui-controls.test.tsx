import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import Checkbox from '../components/ui/Checkbox'
import Toggle from '../components/ui/Toggle'
import CheckboxControl from '../components/ui/CheckboxControl'
import HeaderTools from '../components/ui/HeaderTools'
import Icon from '../components/ui/Icon'
import AppIcon from '../components/ui/AppIcon'
import InputError from '../components/ui/InputError'
import Badge from '../components/ui/Badge'
import TabBar, { TAB_BAR_LIST_CLASS } from '../components/ui/TabBar'
import TabBarTab, { TAB_BAR_TAB_CLASS } from '../components/ui/TabBarTab'
import ErrorIndicator from '../components/ui/ErrorIndicator'
import { SaveFailedContext } from '../components/ui/context'
import { parseIconName } from '../components/ui/lucide'
import { SurfaceProvider, type Surface } from '../hooks/useSurface'
import { settled } from './ui-support'

/*
 | The small controls of components/ui: the checkbox and the switch on the UI
 | library, bound to a boolean or an array; the header tools; the icons; the
 | plain parts that pass their attributes on.
 */

afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
})

describe('Checkbox', () => {
    it('toggles a value in an array model, with name and value on the hidden input', async () => {
        let model: unknown = ['a']
        function Host() {
            const [value, setValue] = useState<unknown>(['a'])
            model = value

            return (
                <Checkbox value={value} onChange={setValue} checkedValue="b" name="zz-letters" id="zz-b">
                    B
                </Checkbox>
            )
        }
        const view = render(<Host />)
        const control = document.getElementById('zz-b') as HTMLButtonElement
        const input = view.container.querySelector('input[type="checkbox"]') as HTMLInputElement

        expect(control.getAttribute('aria-checked')).toBe('false')
        expect(input.name).toBe('zz-letters')
        expect(input.value).toBe('b')

        await act(async () => control.labels![0].click())

        expect(model).toEqual(['a', 'b'])
        expect(control.getAttribute('aria-checked')).toBe('true')
    })

    it('writes a boolean for a plain model', async () => {
        const onChange = vi.fn()
        render(<Checkbox value={false} onChange={onChange} id="zz-flag" />)

        await act(async () => document.getElementById('zz-flag')!.click())

        expect(onChange).toHaveBeenCalledWith(true)
    })

    it('neither toggles nor submits a form without a submit button on Enter', () => {
        const onChange = vi.fn()
        const view = render(
            <form>
                <CheckboxControl value={false} onChange={onChange} id="zz-enter" />
            </form>,
        )
        const control = view.container.querySelector('#zz-enter')!
        const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
        control.dispatchEvent(event)

        expect(event.defaultPrevented).toBe(true)
        expect(onChange).not.toHaveBeenCalled()
    })
})

describe('Toggle', () => {
    it('is a switch with its label and description, disabled when asked', () => {
        render(<Toggle value={true} label="Notify" description="By e-mail" disabled id="zz-notify" />)
        const control = document.getElementById('zz-notify') as HTMLButtonElement

        expect(control.getAttribute('role')).toBe('switch')
        expect(control.getAttribute('aria-checked')).toBe('true')
        expect(control.disabled).toBe(true)
        expect(control.labels?.[0]?.textContent).toContain('Notify')
    })

    it('writes the new state', async () => {
        const onChange = vi.fn()
        render(<Toggle value={false} onChange={onChange} id="zz-switch" />)

        await act(async () => document.getElementById('zz-switch')!.click())

        expect(onChange).toHaveBeenCalledWith(true)
    })
})

describe('HeaderTools', () => {
    it('renders a labelled icon button per tool that opens its link', async () => {
        const follow = vi.fn()
        const columns = { url: '/reports/columns/setup/users-list', modal: true, newTab: false }
        const view = render(
            <SurfaceProvider surface={{ follow } as unknown as Surface}>
                <HeaderTools
                    tools={[
                        { key: 'reports.columns', label: 'Choose columns', icon: 'columns-3', link: columns },
                        { key: 'reports.share', label: 'Share report', icon: null, link: { url: '/reports/share', modal: true, newTab: false } },
                    ]}
                />
            </SurfaceProvider>,
        )
        const buttons = [...view.container.querySelectorAll('[data-header-tool]')]

        expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Choose columns', 'Share report'])

        await act(async () => fireEvent.click(buttons[0]))
        expect(follow).toHaveBeenCalledWith(columns)
    })

    it('renders nothing without tools', () => {
        const view = render(<HeaderTools tools={[]} />)

        expect(view.container.querySelector('[data-header-tool]')).toBeNull()
    })
})

describe('icons', () => {
    it('renders a Lucide icon by name, nothing for an unknown one', async () => {
        const view = render(
            <>
                <Icon name="clock" className="size-4" />
                <Icon name="zz-no-such-icon" />
            </>,
        )
        await settled()

        expect(view.container.querySelectorAll('svg')).toHaveLength(1)
        expect(view.container.querySelector('svg')!.getAttribute('class')).toContain('lucide-clock')
        expect(view.container.querySelector('svg')!.getAttribute('data-slot')).toBe('icon')
    })

    it('renders a tenant app icon stored as lucide:{name}', async () => {
        const view = render(<AppIcon icon="lucide:calculator" className="border-l-2" />)
        await settled()

        expect(view.container.querySelector('div')!.className).toContain('border-l-2')
        expect(view.container.querySelector('svg')!.getAttribute('class')).toContain('lucide-calculator')
    })

    it('reads a name with and without the lucide: prefix, never a registered name', () => {
        expect(parseIconName('lucide:clock')).toBe('clock')
        expect(parseIconName('clock')).toBe('clock')
        expect(parseIconName('sales::icon')).toBeNull()
        expect(parseIconName(null)).toBeNull()
    })
})

describe('plain parts', () => {
    it('pass className and attributes on to their root', () => {
        const view = render(
            <>
                <InputError messages="Required" className="mt-2" id="zz-error" />
                <Badge color="green" className="ml-1" data-zz="1">
                    Paid
                </Badge>
            </>,
        )

        expect(document.getElementById('zz-error')!.className).toContain('mt-2')
        expect(view.getByText('Paid').className).toContain('bg-green-100')
        expect(view.getByText('Paid').className).toContain('ml-1')
        expect(view.getByText('Paid').getAttribute('data-zz')).toBe('1')
    })

    it('shows the error indicator only while the save failed', () => {
        const view = render(
            <SaveFailedContext value={true}>
                <ErrorIndicator className="mb-2" />
            </SaveFailedContext>,
        )
        const alert = view.getByRole('alert')

        expect(alert.style.display).toBe('')
        expect(alert.className).toContain('mb-2')
        cleanup()
        expect(render(<ErrorIndicator />).getByRole('alert', { hidden: true }).style.display).toBe('none')
    })
})

describe('TabBar', () => {
    it('draws a segmented control while its caller names no classes, and leaves a styled bar alone', async () => {
        const view = render(
            <>
                <TabBar selected="all" label="Messages">
                    <TabBarTab value="all">All</TabBarTab>
                    <TabBarTab value="unread">Unread</TabBarTab>
                </TabBar>
                <TabBar selected="a" label="Tabs" listClass="">
                    <TabBarTab value="a" className="own-tab">
                        A
                    </TabBarTab>
                </TabBar>
            </>,
        )
        await settled()

        const [segmented, plain] = Array.from(view.container.querySelectorAll('[role="tablist"]'))
        expect(segmented.className).toBe(TAB_BAR_LIST_CLASS)
        expect(segmented.querySelector('[role="tab"]')!.className).toBe(TAB_BAR_TAB_CLASS)
        expect(plain.className).toBe('')
        expect(plain.querySelector('[role="tab"]')!.className).toBe('own-tab')
    })
})
