import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const requestFrame = vi.fn()
const ask = vi.fn(async () => false)

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn() }, usePage: () => ({ url: '/customers' }) }))
vi.mock('../../runtime/transport', () => ({ requestFrame, leave: vi.fn() }))
vi.mock('../../runtime/confirm', () => ({ ask }))

const { closeModal, modals, onHistoryStep, openModal, resetForTests, restoreModalsFromAddress } = await import('../../modal/store')

/*
 | The address bar while modals are open: it keeps the page beneath and names
 | the modals in its hash, which never reaches the server — a reload shows the
 | page beneath again and the stack opens the same modals above it.
 */

const opener = { kind: 'page' } as any

function answer(url: string) {
    return { type: 'page', page: { component: 'customer/CustomerFile', props: {}, url, version: null } }
}

const address = (): string => window.location.pathname + window.location.search + window.location.hash
const settle = () => new Promise((resolve) => setTimeout(resolve, 250))

describe('the address bar of the modal stack', () => {
    beforeEach(() => {
        window.addEventListener('popstate', onHistoryStep, true)
        resetForTests()
        requestFrame.mockReset()
        requestFrame.mockImplementation(async (url: string) => answer(url))
        window.history.replaceState(null, '', '/customers?sort=name')
    })

    afterEach(() => {
        window.removeEventListener('popstate', onHistoryStep, true)
        resetForTests()
    })

    it('closes the top modal with the back button of the browser, one at a time', async () => {
        const other = vi.fn()
        window.addEventListener('popstate', other)
        await openModal('/customers/12/file', opener)
        await openModal('/customer/addresses/3/edit', opener)

        window.history.back()
        await settle()
        await settle()
        expect(modals.map((modal) => modal.url)).toEqual(['/customers/12/file'])
        expect(address()).toBe('/customers?sort=name#modal=/customers/12/file')

        window.history.back()
        await settle()
        expect(modals).toHaveLength(0)
        expect(address()).toBe('/customers?sort=name')

        // The page beneath never heard of it: what was entered there stays.
        expect(other).not.toHaveBeenCalled()
        window.removeEventListener('popstate', other)
    })

    it('leaves no entry of its own below the next page once a modal was closed', async () => {
        const file = await openModal('/customers/12/file', opener)
        closeModal(file!.key)
        await settle()
        await settle()

        window.history.pushState(null, '', '/next')
        window.history.back()
        await settle()
        expect(address()).toBe('/customers?sort=name')
    })

    it('keeps the page beneath and names the open modals in the hash', async () => {
        await openModal('/customers/12/file', opener)
        expect(address()).toBe('/customers?sort=name#modal=/customers/12/file')

        await openModal('/customer/addresses/3/edit?customer_id=12&tab=2', opener)
        expect(address()).toBe('/customers?sort=name#modal=/customers/12/file&modal=/customer/addresses/3/edit?customer_id=12%26tab=2')
    })

    it('gives the address back once the modals closed', async () => {
        const file = await openModal('/customers/12/file', opener)
        const address2 = await openModal('/customer/addresses/3/edit', opener)

        closeModal(address2!.key)
        await settle()
        expect(address()).toBe('/customers?sort=name#modal=/customers/12/file')

        closeModal(file!.key)
        await settle()
        expect(address()).toBe('/customers?sort=name')
    })

    it('opens the modals the hash names again after a reload', async () => {
        window.history.replaceState(null, '', '/customers#modal=/customers/12/file&modal=/customer/addresses/3/edit?customer_id=12%26tab=2')

        await restoreModalsFromAddress(opener)

        expect(requestFrame.mock.calls.map((call) => call[0])).toEqual(['/customers/12/file', '/customer/addresses/3/edit?customer_id=12&tab=2'])
        expect(modals.map((modal) => modal.url)).toEqual(['/customers/12/file', '/customer/addresses/3/edit?customer_id=12&tab=2'])
        expect(modals[1].surface.parent).toBe(modals[0].surface)
    })

    it('opens no modal of another site and drops a modal that cannot be loaded', async () => {
        requestFrame.mockImplementation(async (url: string) => {
            if (url === '/gone') {
                throw Object.assign(new Error('Not found'), { status: 404 })
            }

            return answer(url)
        })
        window.history.replaceState(null, '', '/customers#modal=//evil.test/x&modal=/gone&modal=/customers/12/file')

        await restoreModalsFromAddress(opener)

        expect(requestFrame.mock.calls.map((call) => call[0])).toEqual(['/gone'])
        expect(modals).toHaveLength(0)
        expect(address()).toBe('/customers')
    })

    it('asks before the back button closes a modal a reload brought back', async () => {
        window.history.replaceState(null, '', '/customers')
        window.history.pushState(null, '', '/customers#modal=/customers/12/edit')

        await restoreModalsFromAddress(opener)
        modals[0].surface.unsaved = () => true
        window.history.back()

        await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(1))
        expect(ask).toHaveBeenCalledWith(expect.any(String), { destructive: true })
        expect(modals).toHaveLength(1)
        expect(address()).toContain('#modal=')
    })
})
