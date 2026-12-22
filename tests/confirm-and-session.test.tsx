import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'

const request = vi.fn()

vi.mock('@inertiajs/react', async (original) => ({ ...(await original<object>()), http: { getClient: () => ({ request }) } }))

const { default: ConfirmDialog } = await import('../modal/components/ConfirmDialog')
const { ask } = await import('../runtime/confirm')
const { flashMessages } = await import('../runtime/flash')
const { sendAction } = await import('../runtime/actions')
const { setCurrentPage } = await import('../runtime/host')

beforeEach(() => {
    setCurrentPage({ url: '/customers', props: {} } as never)
    flashMessages.splice(0)
    render(<ConfirmDialog />)
})

afterEach(() => cleanup())

const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('[role=alertdialog] button')].find((entry) => entry.textContent?.trim() === label)!

it('asks above the page and answers with the button pressed', async () => {
    let yes!: Promise<boolean>
    await act(async () => void (yes = ask('Delete it?')))
    expect(document.querySelector('[role=alertdialog]')?.textContent).toContain('Delete it?')
    act(() => button('Confirm').click())
    expect(await yes).toBe(true)

    let no!: Promise<boolean>
    await act(async () => void (no = ask('Delete it?')))
    act(() => button('Cancel').click())
    expect(await no).toBe(false)
    expect(document.querySelector('[role=alertdialog]')).toBeNull()
})

it('asks nothing without a question', async () => {
    expect(await ask(null)).toBe(true)
})

it('keeps the page when the session ended and offers to sign in in a new tab', async () => {
    request.mockRejectedValue({ response: { status: 419, data: '' } })

    expect((await sendAction('post', '/zz')).ok).toBe(false)
    await sendAction('post', '/zz')

    expect(flashMessages).toHaveLength(1)
    expect(flashMessages[0].link?.url).toBe('/')
})

it('says why an action was refused', async () => {
    request.mockRejectedValue({ response: { status: 422, data: '{"message":"Not now."}' } })
    await sendAction('post', '/zz')

    expect(flashMessages.map((message) => message.text)).toEqual(['Not now.'])
})
