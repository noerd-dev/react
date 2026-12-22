import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSendAction } from '../../core/actions'
import { leavePage, isOwnAddress } from '../../core/address'
import { parseCurrency } from '../../core/currency'
import type { Host, HostVisit } from '../../core/host'
import { createListState } from '../../core/list'
import { createMessages, download } from '../../core/messages'
import { createModalStack } from '../../core/modal-stack'
import { createQuestions } from '../../core/questions'
import { reactivity } from '../../core/reactivity'
import { CHANGE_DELAY_MS, createRecordForm } from '../../core/record-form'
import { createAskFormChange, createFrameRequests, createFrameWrite, createRequestJson, refusalOf } from '../../core/requests'
import { createSetupForm } from '../../core/setup-form'
import { createSurfaces } from '../../core/surface'
import { createUploader, type UploadConfig } from '../../core/uploads'
import type { DetailData } from '../../core/types/detail'
import type { ListData, ListRow } from '../../core/types/list'

/*
 | What a person entered is never lost, never saved twice and never replaced
 | by an answer that came late; an address of another site is never loaded.
 */

const texts = { failed: 'Failed', unread: 'Saved, but not read again.' }
const translate = (key: string): string => key
const refused = (status: number, body: unknown) => Object.assign(new Error(), { response: { status, data: JSON.stringify(body) } })

type Request = { method: string; url: string; data?: any }

function frontend(answer: (request: Request) => unknown = () => ({})) {
    const visits: { url: string; options: HostVisit }[] = []
    const requests: Request[] = []
    const host: Host = {
        request: async (request) => {
            const read = { ...request, data: typeof request.data === 'string' ? JSON.parse(request.data) : request.data } as Request
            requests.push(read)

            return { status: 200, data: JSON.stringify(await answer(read)), headers: { 'x-inertia': 'true' } }
        },
        visit: (url, options = {}) => void visits.push({ url, options }),
        page: () => ({ url: '/customers', version: null }),
    }
    const messages = createMessages()
    const questions = createQuestions()
    const requestJson = createRequestJson({ host, sessionEnded: vi.fn(), leave: vi.fn() })
    const surfaces = createSurfaces({ host, requestFrame: createFrameRequests(host).requestFrame, leave: vi.fn(), sessionEnded: vi.fn() })
    const services = {
        host,
        ask: questions.ask,
        flash: messages.flash,
        flashFromPage: messages.flashFromPage,
        requestJson,
        frameWrite: createFrameWrite(requestJson),
        askFormChange: createAskFormChange(requestJson),
        postAction: vi.fn(async () => ({ ok: true, redirect: null, body: {}, errors: {} })),
        refusalText: (body: object, status: number) => refusalOf(body, status, translate),
    }

    /** A frame above a page that is read again at once. */
    const frameSurface = () => surfaces.createFrameSurface('modal', { ...surfaces.createPageSurface(), reload: async () => true })

    return { host, visits, requests, messages, questions, surfaces, services, frameSurface }
}

function detail(record: Record<string, unknown>, version = 'v1', modelId: number | null = 7): DetailData {
    return {
        page: { modelId },
        record,
        version,
        form: { fields: ['name', 'city'], panels: [], tabs: [], watch: ['city'] },
        urls: { save: modelId === null ? '/customers' : '/customers/7', change: '/customers/changed', destroy: '/customers/7' },
    } as unknown as DetailData
}

/** A request that is answered by hand. */
function held<T>() {
    let resolve!: (value: T) => void
    const promise = new Promise<T>((done) => (resolve = done))

    return { promise, resolve }
}

const settle = async (): Promise<void> => {
    for (let turn = 0; turn < 20; turn++) {
        await Promise.resolve()
    }
}

afterEach(() => vi.useRealTimers())

describe('two people on one record', () => {
    it('keeps the old version while a field both changed is open, so the save meets the conflict', () => {
        const { services, surfaces, requests } = frontend()
        const data = reactivity.cell(detail({ name: 'Ada', city: 'Berlin' }, 'v1'))
        const form = createRecordForm(data, surfaces.createPageSurface(), texts, services)

        form.set('name', 'Grace')
        data.value = detail({ name: 'Hedy', city: 'Berlin' }, 'v2')
        // Read once more: the conflict is not forgotten.
        data.value = detail({ name: 'Hedy', city: 'Bonn' }, 'v3')

        void form.save()

        return settle().then(() => expect(requests[0].data).toMatchObject({ record: { name: 'Grace' }, version: 'v1' }))
    })

    it('takes the new version when the other person changed another field', async () => {
        const { services, surfaces, requests } = frontend()
        const data = reactivity.cell(detail({ name: 'Ada', city: 'Berlin' }, 'v1'))
        const form = createRecordForm(data, surfaces.createPageSurface(), texts, services)

        form.set('name', 'Grace')
        data.value = detail({ name: 'Ada', city: 'Bonn' }, 'v2')
        void form.save()
        await settle()

        expect(requests[0].data).toMatchObject({ record: { name: 'Grace', city: 'Bonn' }, version: 'v2' })
    })
})

describe('saving over a conflict', () => {
    const stale = (body: object) => refused(409, body)

    it('is offered for a record somebody changed, not for another refusal', async () => {
        const { host, services, surfaces } = frontend()
        host.request = () => Promise.reject(stale({ message: 'Changed', conflict: true }))
        const form = createRecordForm(reactivity.cell(detail({ name: 'Ada', city: '' })), surfaces.createPageSurface(), texts, services)
        await form.save()
        expect(form.conflict).toBe(true)

        host.request = () => Promise.reject(refused(422, { message: 'No', conflict: false }))
        await form.save()
        expect(form.conflict).toBe(false)
        expect(form.refusal).toBe('No')
    })

    it('sends what the person changed and no version', async () => {
        const { services, surfaces, requests } = frontend()
        const data = reactivity.cell({
            ...detail({ name: 'Ada', city: 'Berlin', address: { street: 'Main', town: 'Bonn' }, custom_attributes: { one: 1, two: 2 } }),
            form: { fields: ['name', 'city', 'address.street', 'address.town', 'custom_attributes.one', 'custom_attributes.two'], panels: [], tabs: [], watch: [] },
        } as unknown as DetailData)
        const form = createRecordForm(data, surfaces.createPageSurface(), texts, services)
        form.set('name', 'Grace')
        form.set('address.street', 'Side')
        form.set('custom_attributes.two', 3)

        void form.overwrite()
        await settle()

        expect(requests[0].data).toEqual({ record: { name: 'Grace', address: { street: 'Side', town: 'Bonn' }, custom_attributes: { two: 3 } } })
    })
})

describe('saving', () => {
    it('sends one request however often it is asked', async () => {
        const write = held<unknown>()
        const { services, surfaces, requests } = frontend(() => write.promise)
        const form = createRecordForm(reactivity.cell(detail({ name: 'Ada' })), surfaces.createPageSurface(), texts, services)

        void form.save()
        void form.save()
        await settle()
        void form.save()
        void form.destroy()
        await settle()

        expect(requests).toHaveLength(1)
    })

    it('asks and sends a setup form once', async () => {
        const write = held<unknown>()
        const { services, surfaces, requests } = frontend(() => write.promise)
        const form = createSetupForm({ name: 'Ada' }, surfaces.createPageSurface(), services)

        void form.send('post', '/setup/users')
        void form.send('post', '/setup/users')
        await settle()

        expect(requests).toHaveLength(1)
    })

    it.each([403, 404, 409, 500])('keeps the input of a page the server refuses with %i', async (status) => {
        const { host, services, surfaces, visits } = frontend()
        host.request = () => Promise.reject(refused(status, { message: 'No' }))
        const form = createRecordForm(reactivity.cell(detail({ name: 'Ada', city: '' })), surfaces.createPageSurface(), texts, services)
        form.set('name', 'Grace')

        expect(await form.save()).toBe(false)
        expect(form.values.name).toBe('Grace')
        expect(form.dirty()).toBe(true)
        expect(form.refusal).toBe('No')
        expect(visits).toHaveLength(0)
    })

    it('waits for what the server fills in after the last change', async () => {
        const change = held<unknown>()
        const { services, surfaces, requests } = frontend((request) => (request.url.includes('changed') ? change.promise : {}))
        const form = createRecordForm(reactivity.cell(detail({ name: '', city: '' })), surfaces.createPageSurface(), texts, services)

        form.set('city', 'Bonn')
        void form.save()
        await vi.waitFor(() => expect(requests).toHaveLength(1))
        change.resolve({ values: { name: 'Filled' } })
        await vi.waitFor(() => expect(requests).toHaveLength(2))

        expect(requests[1].data).toMatchObject({ record: { name: 'Filled', city: 'Bonn' } })
    })

    it('keeps what was typed while the save was under way', async () => {
        const write = held<unknown>()
        const page = (name: string, version: string) => ({
            component: 'customer/CustomerDetail',
            url: '/customers/7/edit',
            version: null,
            props: { detail: detail({ name, city: 'Berlin' }, version) },
        })
        const { requests, services, frameSurface } = frontend((request) => (request.method === 'put' ? write.promise : page(requests.some((sent) => sent.method === 'put') ? 'Grace' : 'Ada', 'v2')))
        const frame = frameSurface()
        await frame.load('/customers/7/edit')
        const form = createRecordForm(
            reactivity.derived(() => frame.page!.props.detail as DetailData),
            frame,
            texts,
            services,
        )

        form.set('name', 'Grace')
        const saved = form.save()
        await settle()
        form.set('name', 'Grace Hopper')
        write.resolve({ redirect: null })

        expect(await saved).toBe(true)
        expect(form.values).toEqual({ name: 'Grace Hopper', city: 'Berlin' })
        expect(form.dirty()).toBe(true)
    })

    it('neither empties the form nor creates twice when the new record cannot be read', async () => {
        let reachable = false
        const { host, requests, messages, services, frameSurface } = frontend()
        const answer = host.request
        host.request = (request) => {
            if (request.method === 'get' && !reachable) {
                return Promise.reject(refused(500, {}))
            }

            return request.method === 'get'
                ? Promise.resolve({
                      status: 200,
                      headers: { 'x-inertia': 'true' },
                      data: JSON.stringify({ component: 'c', url: request.url, version: null, props: { detail: detail({ name: 'Grace', city: '' }) } }),
                  })
                : answer(request).then(() => ({ status: 200, data: JSON.stringify({ redirect: '/customers/7/edit', flash: { message: 'Saved' } }) }))
        }
        const frame = frameSurface()
        const form = createRecordForm(
            reactivity.derived(() => (frame.page?.props.detail as DetailData) ?? empty),
            frame,
            texts,
            services,
        )

        form.set('name', 'Grace')
        expect(await form.save()).toBe(false)
        expect(form.values.name).toBe('Grace')
        expect(form.refusal).toBe(texts.unread)
        expect(messages.messages).toHaveLength(0)

        expect(await form.save()).toBe(false)
        expect(requests.filter((request) => request.method === 'post')).toHaveLength(1)

        reachable = true
        expect(await form.save()).toBe(true)
        expect(requests.filter((request) => request.method === 'post')).toHaveLength(1)
        expect(form.refusal).toBeNull()
    })

    it('waits for what a field still holds back', async () => {
        const { services, surfaces, visits } = frontend()
        const form = createRecordForm(reactivity.cell(detail({ name: 'Ada' })), surfaces.createPageSurface(), texts, services)

        form.hold('name', 'The amount cannot be read.')
        expect(await form.save()).toBe(false)
        expect(form.errors).toEqual({ name: ['The amount cannot be read.'] })
        expect(form.failed).toBe(true)
        expect(visits).toHaveLength(0)

        form.hold('name', null)
        expect(form.errors).toEqual({})
        void form.save()
        await settle()
        expect(visits).toHaveLength(1)
    })
})

const empty = detail({ name: '', city: '' }, 'v0', null)

describe('a watched field', () => {
    beforeEach(() => vi.useFakeTimers())

    it('leaves alone what the person entered while the server was asked', async () => {
        const asked = held<unknown>()
        const { services, surfaces } = frontend(() => asked.promise)
        const form = createRecordForm(reactivity.cell(detail({ name: '', city: '' })), surfaces.createPageSurface(), texts, services)

        form.set('city', 'Bonn')
        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS)
        form.set('name', 'Mine')
        asked.resolve({ values: { name: 'Filled' } })
        await vi.advanceTimersByTimeAsync(0)

        expect(form.get('name')).toBe('Mine')
    })

    it('forgets an answer a newer question overtook', async () => {
        const first = held<unknown>()
        const second = held<unknown>()
        const answers = [first, second]
        const { services, surfaces } = frontend(() => answers.shift()!.promise)
        const form = createRecordForm(reactivity.cell(detail({ name: '', city: '' })), surfaces.createPageSurface(), texts, services)

        form.set('city', 'Bonn')
        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS)
        form.set('city', 'Berlin')
        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS)
        second.resolve({ values: { name: 'of Berlin' } })
        await vi.advanceTimersByTimeAsync(0)
        first.resolve({ values: { name: 'of Bonn' } })
        await vi.advanceTimersByTimeAsync(0)

        expect(form.get('name')).toBe('of Berlin')
    })
})

describe('an upload', () => {
    it('tells the form while it runs', async () => {
        const sent = held<unknown>()
        const { host } = frontend(() => sent.promise)
        const running: boolean[] = []
        const config: UploadConfig = { url: '/uploads', kind: 'file', multiple: false, accept: null, extensions: [], maxFileSize: 0, maxFileSizeLabel: null, chunk: { files: 1, bytes: 0 } }
        const uploads = createUploader({ host, translate }).createUploads(reactivity.cell<unknown>(null), () => config, { running: (now) => running.push(now) })

        const added = uploads.add([new File(['a'], 'a.txt')])
        expect(running).toEqual([true])
        sent.resolve({ uploads: [{ reference: 'noerd-upload:a', name: 'a.txt', size: 1, mime: null }] })
        await added

        expect(running).toEqual([true, false])
    })
})

describe('the modal stack', () => {
    beforeEach(() => window.history.replaceState(null, '', '/customers'))

    function stackOf(front = frontend((request) => ({ component: 'customer/CustomerDetail', props: {}, url: request.url, version: null }))) {
        const stack = createModalStack({ createFrameSurface: front.surfaces.createFrameSurface, flash: front.messages.flash, ask: front.questions.ask })

        return { ...front, stack, page: front.surfaces.createPageSurface() }
    }

    it('asks before it closes what holds unsaved input', async () => {
        vi.useFakeTimers()
        const { stack, page, questions } = stackOf()
        const release = questions.hostQuestions()
        const opened = stack.openModal('/customers/7/edit', page)
        await vi.advanceTimersByTimeAsync(0)
        const entry = (await opened)!
        let dirty = true
        entry.surface.unsaved = () => dirty

        stack.closeTopModal()
        await vi.advanceTimersByTimeAsync(0)
        expect(questions.question.value?.text).toBe('Discard the changes?')
        questions.question.value!.answer(false)
        await vi.advanceTimersByTimeAsync(1000)
        expect(stack.modals).toHaveLength(1)

        stack.dismissModal(entry.key)
        await vi.advanceTimersByTimeAsync(0)
        questions.question.value!.answer(true)
        await vi.advanceTimersByTimeAsync(1000)
        expect(stack.modals).toHaveLength(0)

        dirty = false
        const second = stack.openModal('/customers/7/edit', page)
        await vi.advanceTimersByTimeAsync(0)
        await second
        stack.closeTopModal()
        await vi.advanceTimersByTimeAsync(1000)
        expect(stack.modals).toHaveLength(0)
        release()
    })

    it('asks for a form embedded in the modal too', async () => {
        const { stack, page, questions, surfaces } = stackOf()
        const release = questions.hostQuestions()
        const entry = (await stack.openModal('/customers/7/edit', page))!
        const embedded = surfaces.createFrameSurface('embed', entry.surface)
        embedded.unsaved = () => true
        entry.surface.children.add(embedded)

        stack.closeTopModal()
        await settle()

        expect(questions.question.value?.text).toBe('Discard the changes?')
        release()
    })

    it('opens an address once however often it is clicked while it loads', async () => {
        const { stack, page } = stackOf()

        await Promise.all([stack.openModal('/customers/7/edit', page), stack.openModal('/customers/7/edit', page)])

        expect(stack.modals).toHaveLength(1)
    })

    it.each(['/%09/evil.test/x', '/%0A/evil.test/x', '//evil.test/x', '/%5Cevil.test/x', 'https://evil.test/x'])('never names another site (%s)', (url) => {
        const { stack } = stackOf()
        window.history.replaceState(null, '', `/customers#modal=${url}`)

        expect(stack.modalUrlsInAddress()).toEqual([])
    })
})

describe('an address', () => {
    it('is of this host only when the browser resolves it to it', () => {
        expect(isOwnAddress('/customers?page=2')).toBe(true)
        expect(isOwnAddress(window.location.origin + '/customers')).toBe(true)
        expect(isOwnAddress('/\t/evil.test/x')).toBe(false)
        expect(isOwnAddress('javascript:alert(1)')).toBe(false)
        expect(isOwnAddress('http://')).toBe(false)
    })

    it('is never loaded into a frame from another site', async () => {
        const { host, requests } = frontend()

        await expect(createFrameRequests(host).requestFrame('/\t/evil.test/x', 'modal')).rejects.toThrow()
        expect(requests).toHaveLength(0)
    })

    it('is left for only as a page, never as a script', () => {
        const go = { assign: vi.fn(), reload: vi.fn() }

        leavePage('javascript:alert(1)', go)
        expect(go.assign).not.toHaveBeenCalled()
        expect(go.reload).toHaveBeenCalledOnce()

        leavePage('/customers', go)
        expect(go.assign).toHaveBeenCalledWith(new URL('/customers', window.location.origin).href)
        leavePage(null, go)
        expect(go.reload).toHaveBeenCalledTimes(2)
    })

    it('is never opened, downloaded or followed in a new tab as a script', () => {
        const open = vi.spyOn(window, 'open').mockImplementation(() => null)
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
        const { surfaces } = frontend()
        const surface = surfaces.createPageSurface()

        surface.follow({ url: 'javascript:alert(1)', newTab: true })
        download('javascript:alert(1)')
        expect(open).not.toHaveBeenCalled()
        expect(click).not.toHaveBeenCalled()

        surface.follow({ url: '/report.pdf', newTab: true })
        download('/report.pdf')
        expect(open).toHaveBeenCalledWith(new URL('/report.pdf', window.location.origin).href, '_blank', 'noopener')
        expect(click).toHaveBeenCalledOnce()
    })
})

describe('a list', () => {
    it('frees a cell whose save met no server', async () => {
        const { messages, services, frameSurface } = frontend()
        services.frameWrite = () => Promise.reject(new Error('offline'))
        const list = createListState(reactivity.cell({ rows: [] } as unknown as ListData), frameSurface(), services)

        expect(await list.saveCell({ id: '1', updateUrl: '/customers/1' } as unknown as ListRow, 'name', 'Ada')).toBe(false)
        expect(messages.messages[0]).toMatchObject({ type: 'error' })
    })

    it('saves a cell on the version of the record its row shows, and says so when somebody changed it meanwhile', async () => {
        const { messages, requests, services, host, frameSurface } = frontend()
        host.request = async (request) => {
            requests.push({ ...request, data: JSON.parse(request.data as string) })
            throw refused(409, { message: 'Changed meanwhile.', conflict: true })
        }
        const list = createListState(reactivity.cell({ rows: [] } as unknown as ListData), frameSurface(), services)

        expect(await list.saveCell({ id: '1', updateUrl: '/customers/1', version: 'v1' } as unknown as ListRow, 'name', 'Ada')).toBe(false)
        expect(requests[0]!.data).toEqual({ record: { name: 'Ada' }, version: 'v1' })
        expect(messages.messages[0]).toMatchObject({ type: 'error', text: 'Changed meanwhile.' })
    })
})

describe('a request', () => {
    it('gives up on a server that does not answer, and tells the person to look before trying again', async () => {
        vi.useFakeTimers()
        const host: Host = {
            request: (request) => new Promise((_, reject) => request.signal?.addEventListener('abort', () => reject(new Error('aborted')))),
            visit: vi.fn(),
            page: () => ({ url: '/', version: null }),
        }
        const requestJson = createRequestJson({ host, sessionEnded: vi.fn(), leave: vi.fn(), timeout: () => 1000 })

        const answer = requestJson('put', '/customers/1', { record: {} })
        await vi.advanceTimersByTimeAsync(1000)

        expect(await answer).toEqual({ ok: false, status: 0, body: { message: 'The server did not answer in time. Check whether it was done before you try again.' } })
    })

    it('never holds a save back for an answer to a changed field that does not come', async () => {
        vi.useFakeTimers()
        const requests: string[] = []
        const host: Host = {
            request: (request) => {
                requests.push(request.url)

                return request.url.includes('changed')
                    ? new Promise((_, reject) => request.signal?.addEventListener('abort', () => reject(new Error('aborted'))))
                    : Promise.resolve({ status: 200, data: '{}' })
            },
            visit: vi.fn(),
            page: () => ({ url: '/', version: null }),
        }
        const { services, surfaces } = frontend()
        const requestJson = createRequestJson({ host, sessionEnded: vi.fn(), leave: vi.fn(), timeout: () => 1000 })
        const form = createRecordForm(reactivity.cell(detail({ name: '', city: '' })), surfaces.createPageSurface(), texts, {
            ...services,
            host,
            frameWrite: createFrameWrite(requestJson),
            askFormChange: createAskFormChange(requestJson),
        })

        form.set('city', 'Bonn')
        void form.save()
        await vi.advanceTimersByTimeAsync(2000)

        expect(requests).toEqual(['/customers/changed', '/customers/7'])
    })

    it('waits for ever when no limit is set', async () => {
        const host: Host = { request: async (request) => ({ status: 200, data: JSON.stringify({ signal: request.signal === undefined }) }), visit: vi.fn(), page: () => ({ url: '/' }) }

        expect((await createRequestJson({ host, sessionEnded: vi.fn(), leave: vi.fn(), timeout: () => 0 })('get', '/x')).body).toEqual({ signal: true })
    })
})

describe('an action', () => {
    it('runs once for a double click and again later', async () => {
        const { requests, services } = frontend(() => ({ redirect: null }))
        const send = createSendAction(services)

        const answers = await Promise.all([send('post', '/customers/7/action', { a: 1 }), send('post', '/customers/7/action', { a: 1 })])
        expect(answers.map((answer) => answer.ok)).toEqual([true, true])
        expect(requests).toHaveLength(1)

        await send('post', '/customers/7/action', { a: 1 })
        expect(requests).toHaveLength(2)
    })
})

describe('an amount', () => {
    it('reads a leading zero as a decimal, never as a thousands group', () => {
        expect(parseCurrency('0.500', ',')).toEqual({ valid: true, value: 0.5 })
        expect(parseCurrency('-0.125', ',')).toEqual({ valid: true, value: -0.125 })
        expect(parseCurrency('0,500', '.')).toEqual({ valid: true, value: 0.5 })
        expect(parseCurrency('1.500', ',')).toEqual({ valid: true, value: 1500 })
        expect(parseCurrency('012.500', ',').valid).toBe(false)
        expect(parseCurrency('0.500,25', ',').valid).toBe(false)
    })

    it('never reads a word as an empty amount', () => {
        expect(parseCurrency('abc', ',').valid).toBe(false)
        expect(parseCurrency('€', ',')).toEqual({ valid: true, value: null })
    })
})

describe('a form', () => {
    it('is unsaved only once its input differs from what is stored', () => {
        const { services, surfaces } = frontend()
        const surface = surfaces.createPageSurface()
        const form = createRecordForm(reactivity.cell(detail({ name: 'Ada', city: '12.50', born: '2026-01-02' })), surface, texts, services)

        expect(surface.unsaved?.()).toBe(false)
        form.set('city', 12.5)
        expect(form.dirty()).toBe(false)
        form.set('name', 'Grace')
        expect(surface.unsaved?.()).toBe(true)
        form.set('name', 'Ada')
        expect(form.dirty()).toBe(false)
    })
})

describe('a refused field the person corrects', () => {
    it('loses its message as soon as its value changes, the others keep theirs', async () => {
        const { services, surfaces, host } = frontend()
        host.request = () => Promise.reject(refused(422, { errors: { name: ['Name is required.'], city: ['City is required.'] } }))
        const form = createRecordForm(reactivity.cell(detail({ name: '', city: '' })), surfaces.createPageSurface(), texts, services)

        await form.save()
        expect(Object.keys(form.errors)).toEqual(['name', 'city'])

        form.set('name', 'Ada')
        await reactivity.settled()

        expect(form.errors).toEqual({ city: ['City is required.'] })
        expect(form.failed).toBe(true)

        // The last marked field is corrected: the notice "Not saved" goes too.
        form.set('city', 'Berlin')
        await reactivity.settled()

        expect(form.errors).toEqual({})
        expect(form.failed).toBe(false)
    })
})

describe('a new record', () => {
    it('binds its fields by name even when the server sent the empty record as a list', () => {
        const { services, surfaces } = frontend()
        const form = createRecordForm(reactivity.cell({ ...detail({}, 'v0', null), record: [] as never }), surfaces.createPageSurface(), texts, services)

        form.set('name', 'Ada')

        expect(Array.isArray(form.values)).toBe(false)
        expect(JSON.parse(JSON.stringify(form.values))).toEqual({ name: 'Ada' })
    })
})

describe('quick steps of a list', () => {
    const rows = (): ListData => ({ rows: [{ id: '1' }, { id: '2' }, { id: '3' }], reorderUrl: '/reorder' }) as unknown as ListData

    it('keeps a filter set before the first answer arrived', () => {
        const { services, surfaces, visits } = frontend()
        const list = createListState(reactivity.cell(rows()), surfaces.createPageSurface(), services)

        list.setFilter('status', 'open')
        list.setFilter('type', 'a')

        expect(decodeURIComponent(visits.at(-1)!.url)).toBe('/customers?filter[status]=open&filter[type]=a')
    })

    it('shows the page asked for while a cell was being stored', async () => {
        const { services, surfaces, visits } = frontend()
        const list = createListState(reactivity.cell(rows()), surfaces.createPageSurface(), services)

        const saved = list.saveCell({ id: '1', updateUrl: '/customers/1' } as unknown as ListRow, 'name', 'x')
        list.setPage(2)
        await vi.waitFor(() => expect(visits).toHaveLength(2))
        expect(visits.map((visit) => visit.url)).toEqual(['/customers?page=2', '/customers?page=2'])
        expect(visits[1].options.preserveUrl).toBe(false)

        visits.forEach((visit) => visit.options.onFinish?.())
        await saved
    })

    it('builds the second move on the first', async () => {
        const { services, surfaces, requests, visits } = frontend()
        const list = createListState(reactivity.cell(rows()), surfaces.createPageSurface(), services)

        void list.moveRow(0, 1)
        void list.moveRow(2, 1)
        await vi.waitFor(() => expect(visits).toHaveLength(1))
        visits[0].options.onFinish?.()
        await vi.waitFor(() => expect(requests).toHaveLength(2))

        expect(requests.map((request) => request.data.ids)).toEqual([
            ['2', '1', '3'],
            ['2', '3', '1'],
        ])
    })
})

describe('a page that has to load anew', () => {
    const deployed = { response: { status: 409, data: '', headers: { 'x-inertia-location': '/customers/1', 'x-inertia-version': 'new' } } }

    it('is never left by a poll of a frame', async () => {
        const leave = vi.fn()
        const { host } = frontend()
        let answer: () => Promise<unknown> = async () => ({ status: 200, data: JSON.stringify({ component: 'x', props: {}, url: '/chat', version: 'old' }), headers: { 'x-inertia': 'true' } })
        host.request = () => answer() as ReturnType<Host['request']>
        const surfaces = createSurfaces({ host, requestFrame: createFrameRequests(host).requestFrame, leave, sessionEnded: vi.fn() })
        const frame = surfaces.createFrameSurface('embed', surfaces.createPageSurface())
        await frame.load('/chat')
        answer = () => Promise.reject(deployed)

        expect(await frame.reload({ background: true })).toBe(false)
        expect(leave).not.toHaveBeenCalled()

        expect(await frame.reload()).toBe(false)
        expect(leave).toHaveBeenCalledWith('/customers/1', 'version')
    })
})
