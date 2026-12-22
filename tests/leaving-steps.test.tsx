import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const listeners: Record<string, (event: never) => void> = {}
const router = { post: vi.fn(), on: (name: string, listener: (event: never) => void) => ((listeners[name] = listener), () => {}) }
const leavePage = vi.fn()

vi.mock('@inertiajs/react', async (original) => ({ ...(await original<object>()), router }))
vi.mock('../core/address', async (original) => ({ ...(await original<object>()), leavePage }))

const { leaveBy, watchUnsaved } = await import('../runtime/leaving')
const { keepPageAfterSessionEnd } = await import('../runtime/session')
const { question } = await import('../runtime/confirm')
const { hostQuestions } = await import('../runtime/confirm')
const { flashMessages } = await import('../runtime/flash')

let unsaved = false
watchUnsaved(() => unsaved)
hostQuestions()
keepPageAfterSessionEnd()

beforeEach(() => {
    unsaved = false
    flashMessages.splice(0)
})

afterEach(() => vi.clearAllMocks())

describe('a step that takes the page away', () => {
    it('is posted at once without unsaved input', async () => {
        await leaveBy('/tenant', { tenant: 2 })

        expect(router.post).toHaveBeenCalledWith('/tenant', { tenant: 2 })
    })

    it('asks first while input is not saved', async () => {
        unsaved = true
        const step = leaveBy('/logout')
        await vi.waitFor(() => expect(question.value).not.toBeNull())
        expect(router.post).not.toHaveBeenCalled()

        question.value!.answer(false)
        await step
        expect(router.post).not.toHaveBeenCalled()
    })
})

describe('a session that ended', () => {
    function end(visit: { method: string; url: string; async: boolean }): boolean {
        listeners.start!({ detail: { visit } } as never)
        const event = new CustomEvent('httpException', { cancelable: true, detail: { response: { status: 401 } } })
        listeners.httpException!(event as never)

        return event.defaultPrevented
    }

    it('leads to the sign-in when nothing is lost', () => {
        expect(end({ method: 'get', url: 'https://zz.test/things', async: false })).toBe(true)
        expect(leavePage).toHaveBeenCalledWith('https://zz.test/things')

        end({ method: 'get', url: 'https://zz.test/', async: true })
        expect(leavePage).toHaveBeenLastCalledWith(null)
        expect(flashMessages).toHaveLength(0)
    })

    it('keeps the page with unsaved input and after a write', () => {
        unsaved = true
        end({ method: 'get', url: 'https://zz.test/', async: true })
        unsaved = false
        end({ method: 'post', url: 'https://zz.test/', async: false })

        expect(leavePage).not.toHaveBeenCalled()
        expect(flashMessages).toHaveLength(1)
    })
})
