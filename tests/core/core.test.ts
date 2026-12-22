import { translate as translateLine } from '../../core/translate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Host, HostVisit } from '../../core/host'
import { createListState } from '../../core/list'
import { createMessages } from '../../core/messages'
import { createModalStack } from '../../core/modal-stack'
import { createQuestions } from '../../core/questions'
import { reactivity } from '../../core/reactivity'
import { createRecordForm, CHANGE_DELAY_MS } from '../../core/record-form'
import { createAskFormChange, createFrameRequests, createFrameWrite, createRequestJson, refusalOf } from '../../core/requests'
import { createSetupForm } from '../../core/setup-form'
import { createSurfaces, type Surface } from '../../core/surface'
import type { DetailData } from '../../core/types/detail'
import type { ListData } from '../../core/types/list'

/*
 | The core (core/) without a component: a host that answers from memory.
 */

const translate = (key: string): string => key
const stops: (() => void)[] = []

function frontend(answer: (request: { method: string; url: string; data?: unknown }) => unknown = () => ({})) {
    const visits: { url: string; options: HostVisit }[] = []
    const requests: { method: string; url: string; data?: any; headers?: Record<string, string> }[] = []
    const host: Host = {
        request: async (request) => {
            requests.push({ ...request, data: typeof request.data === 'string' ? JSON.parse(request.data) : request.data })

            return { status: 200, data: JSON.stringify(answer(request)), headers: { 'x-inertia': 'true' } }
        },
        visit: (url, options = {}) => void visits.push({ url, options }),
        page: () => ({ url: '/customers', version: null }),
    }
    const messages = createMessages()
    const { ask } = createQuestions()
    const requestJson = createRequestJson({ host, sessionEnded: vi.fn(), leave: vi.fn() })
    const surfaces = createSurfaces({ host, requestFrame: createFrameRequests(host).requestFrame, leave: vi.fn(), sessionEnded: vi.fn() })
    const services = {
        host,
        ask,
        flash: messages.flash,
        flashFromPage: messages.flashFromPage,
        requestJson,
        frameWrite: createFrameWrite(requestJson),
        askFormChange: createAskFormChange(requestJson),
        postAction: vi.fn(),
        refusalText: (body: object, status: number) => refusalOf(body, status, translate),
    }

    return { host, visits, requests, messages, surfaces, services }
}

function scoped<T>(run: () => T): T {
    const [value, stop] = reactivity.scope(run)
    stops.push(stop)

    return value
}

function detail(record: Record<string, unknown>): DetailData {
    return {
        page: { modelId: 7 },
        record,
        version: 'v1',
        form: { fields: ['name', 'city'], panels: [], tabs: [], watch: ['city'] },
        urls: { save: '/customers/7', change: '/customers/changed', destroy: '/customers/7' },
    } as unknown as DetailData
}

const refused = (status: number, body: unknown) => Object.assign(new Error(), { response: { status, data: JSON.stringify(body) } })

afterEach(() => {
    stops.splice(0).forEach((stop) => stop())
    vi.useRealTimers()
})

describe('the reactivity', () => {
    it('tells its subscribers about every change, nested ones too', () => {
        const heard = vi.fn()
        const stop = reactivity.subscribe(heard)
        const state = reactivity.object({ record: { name: 'Ada' }, rows: [1] })

        state.record.name = 'Grace'
        state.record.name = 'Grace'
        expect(heard).toHaveBeenCalledOnce()

        const version = reactivity.version()
        state.rows.push(2)
        expect(reactivity.version()).toBeGreaterThan(version)

        stop()
        heard.mockClear()
        state.record.name = 'Hedy'
        expect(heard).not.toHaveBeenCalled()
    })
})

describe('the form of a record', () => {
    it('saves a page as data and keeps what a refusal was entered with', async () => {
        const { host, requests, services, surfaces, visits } = frontend()
        const answer = host.request
        host.request = async (request) => {
            await answer(request)
            throw refused(422, { errors: { 'record.name': ['Required'] } })
        }
        const form = scoped(() => createRecordForm(reactivity.cell(detail({ name: 'Ada', city: '' })), surfaces.createPageSurface(), { failed: 'Failed' }, services))

        form.set('name', '')
        expect(await form.save()).toBe(false)
        expect(requests[0]).toMatchObject({ method: 'put', url: '/customers/7', data: { record: { name: '', city: '' }, version: 'v1' } })
        expect(requests[0].headers).not.toHaveProperty('X-Noerd-Frame')
        expect(visits).toHaveLength(0)
        expect(form.processing).toBe(false)
        expect(form.failed).toBe(true)
        expect(form.errors).toEqual({ 'record.name': ['Required'] })
    })

    it('changes settings, which have no id, by the method the server names', async () => {
        const { host, requests, services, surfaces } = frontend()
        const answer = host.request
        host.request = async (request) => {
            await answer(request)
            throw refused(422, { errors: { 'record.name': ['Required'] } })
        }
        const settings = detail({ name: 'Ada', city: '' })
        settings.page.modelId = null
        settings.urls = { save: '/settings', method: 'put', destroy: null, index: null }
        const form = scoped(() => createRecordForm(reactivity.cell(settings), surfaces.createPageSurface(), { failed: 'Failed' }, services))

        form.set('name', 'Grace')
        await form.save()

        expect(requests[0]).toMatchObject({ method: 'put', url: '/settings', data: { record: { name: 'Grace' } } })
    })

    it('goes on to the stored record with an entry of its own in the history', async () => {
        const { services, surfaces, visits } = frontend(() => ({ redirect: '/customers/8/edit', flash: { message: 'Saved' } }))
        const data = reactivity.cell(detail({ name: 'Ada', city: '' }))
        const form = scoped(() => createRecordForm(data, surfaces.createPageSurface(), { failed: 'Failed' }, services))

        form.set('name', 'Grace')
        const saved = form.save()
        await vi.waitFor(() => expect(visits).toHaveLength(1))
        expect(visits[0]).toMatchObject({ url: '/customers/8/edit', options: { preserveState: true, preserveScroll: true } })
        expect(visits[0].options.replace).toBeUndefined()
        // What is stored is nothing to lose any more, even when the page cannot be read.
        expect(form.dirty()).toBe(false)

        data.value = detail({ name: 'Grace', city: '' })
        visits[0].options.onSuccess?.()
        visits[0].options.onFinish?.()
        expect(await saved).toBe(true)
    })

    it('keeps the input of the person when the record is read again', () => {
        const { services, surfaces } = frontend()
        const data = reactivity.cell(detail({ name: 'Ada', city: 'Berlin' }))
        const form = scoped(() => createRecordForm(data, surfaces.createPageSurface(), { failed: 'Failed' }, services))

        form.set('name', 'Grace')
        data.value = detail({ name: 'Ada', city: 'Bonn' })

        expect(form.values).toEqual({ name: 'Grace', city: 'Bonn' })
    })

    it('fills in what the server answers to a watched field', async () => {
        vi.useFakeTimers()
        const { requests, services, surfaces } = frontend(() => ({ values: { name: 'Filled', city: 'Bonn' } }))
        const form = scoped(() => createRecordForm(reactivity.cell(detail({ name: '', city: '' })), surfaces.createPageSurface(), { failed: 'Failed' }, services))

        form.set('city', 'Bonn')
        await vi.advanceTimersByTimeAsync(CHANGE_DELAY_MS * 3)

        expect(form.get('name')).toBe('Filled')
        expect(requests).toHaveLength(1)
        expect(requests[0].data).toMatchObject({ field: 'city', modelId: 7 })
    })

    it('shows the reason of a refused write in a frame', async () => {
        const { host, services, surfaces } = frontend()
        host.request = () => Promise.reject(refused(422, { message: 'Others depend on it.' }))
        const frame = surfaces.createFrameSurface('modal', surfaces.createPageSurface())
        const form = scoped(() => createRecordForm(reactivity.cell(detail({ name: 'Ada' })), frame, { failed: 'Failed' }, services))

        expect(await form.destroy()).toBe(false)
        expect(form.refusal).toBe('Others depend on it.')
    })
})

describe('the form of a setup page', () => {
    it('keeps the input, shows the refusal and resets', async () => {
        const { host, services, surfaces, visits } = frontend()
        host.request = () => Promise.reject(refused(422, { errors: { name: ['Taken'] } }))
        const form = createSetupForm({ name: 'Ada' }, surfaces.createPageSurface(), services)

        form.set('name', 'Grace')
        expect(await form.send('post', '/setup/users')).toBe(false)
        expect(visits).toHaveLength(0)
        expect(form.errors).toEqual({ name: ['Taken'] })
        expect(form.data.name).toBe('Grace')

        form.reset()
        expect(form.data).toEqual({ name: 'Ada' })
    })

    it('drops the message of a field the person corrects, and of the field a confirmation confirms', async () => {
        const { host, services, surfaces } = frontend()
        host.request = () => Promise.reject(refused(422, { errors: { name: ['Required'], password: ['Does not match'] } }))
        const form = scoped(() => createSetupForm({ name: '', password: '', password_confirmation: '' }, surfaces.createPageSurface(), services))

        expect(await form.send('put', '/setup/users/1/password')).toBe(false)

        form.set('password_confirmation', 'secret')
        await reactivity.settled()
        expect(form.errors).toEqual({ name: ['Required'] })

        form.set('name', 'Ada')
        await reactivity.settled()
        expect(form.errors).toEqual({})
    })

    it('says so when the server cannot be reached, as a page and as a record form', async () => {
        const { host, services, surfaces } = frontend()
        host.request = () => Promise.reject(new Error('offline'))
        const setup = createSetupForm({ name: 'Ada' }, surfaces.createPageSurface(), services)
        const record = createRecordForm(reactivity.cell(detail({ name: 'Ada', city: '' })), surfaces.createPageSurface(), { failed: 'Failed' }, services)

        expect(await setup.send('post', '/setup/users')).toBe(false)
        expect(setup.refusal).toBe('The action could not be completed.')

        expect(await record.save()).toBe(false)
        expect(record.refusal).toBe('Failed')
    })
})

describe('the list', () => {
    it('sorts through its URL and ticks the visible rows', () => {
        const { services, surfaces, visits } = frontend()
        const data = reactivity.cell({ rows: [{ id: '1' }, { id: '2' }], sortField: 'name', sortAsc: true } as unknown as ListData)
        const list = scoped(() => createListState(data, surfaces.createPageSurface(), services))

        list.sortBy('name')
        expect(visits[0].url).toBe('/customers?sort=name&direction=desc')
        expect(visits[0].options.only).toEqual(['list'])

        list.toggleAllVisible()
        expect(list.selected).toEqual(['1', '2'])
    })

    it('clears the ticked rows of a plain list when other records show', async () => {
        const { services, surfaces } = frontend()
        const data = reactivity.cell({ rows: [{ id: '1' }, { id: '2' }] } as unknown as ListData)
        const list = scoped(() => createListState(data, surfaces.createPageSurface(), services))

        list.toggleSelected('1')
        data.value = { rows: [{ id: '3' }] } as unknown as ListData
        await reactivity.settled()

        expect(list.selected).toEqual([])
    })

    it('asks for a step that cannot be undone as such', async () => {
        const { services, surfaces } = frontend()
        const ask = vi.fn(async () => false)
        const data = reactivity.cell({ rows: [{ id: '1' }] } as unknown as ListData)
        const list = scoped(() => createListState(data, surfaces.createPageSurface(), { ...services, ask }))
        const step = { label: 'Lose', icon: null, link: null, url: '/zz/lose', confirm: 'Lose it?', destructive: true }

        list.toggleSelected('1')
        await list.runRowAction(step)
        await list.runBulkAction({ ...step, name: 'zz_lose', variant: 'secondary' })
        await list.runHeaderAction({ ...step, index: 0, secondary: true, shortcut: null })
        await list.runRowAction({ ...step, destructive: false })

        expect(ask.mock.calls).toEqual([true, true, true, false].map((destructive) => ['Lose it?', { destructive }]))
        expect(services.postAction).not.toHaveBeenCalled()
    })

    it('runs an action once while it is still running', async () => {
        const { services, surfaces } = frontend()
        let finish: (answer: unknown) => void = () => {}
        services.postAction.mockImplementation(() => new Promise((resolve) => (finish = resolve)))
        const data = reactivity.cell({ rows: [{ id: '1' }] } as unknown as ListData)
        const list = scoped(() => createListState(data, surfaces.createPageSurface(), services))
        const action = { name: 'zz_book', label: 'Book', icon: null, variant: 'primary', confirm: null, url: '/zz/book', modal: false }

        list.toggleSelected('1')
        const first = list.runBulkAction(action as never)
        await vi.waitFor(() => expect(services.postAction).toHaveBeenCalled())
        await list.runBulkAction(action as never)

        expect(list.acting).toBe(true)
        expect(services.postAction).toHaveBeenCalledOnce()

        // An answer that leads on reads nothing again here.
        finish({ ok: true, redirect: '/zz/booked' })
        await first
        expect(list.acting).toBe(false)
    })

    it('keeps the ticked rows a reload still shows', async () => {
        const { services, surfaces } = frontend()
        const data = reactivity.cell({ rows: [{ id: '1' }, { id: '2' }] } as unknown as ListData)
        const list = scoped(() => createListState(data, surfaces.createPageSurface(), services))

        list.toggleSelected('1')
        list.toggleSelected('2')
        data.value = { rows: [{ id: '1' }, { id: '3' }] } as unknown as ListData
        await reactivity.settled()

        expect(list.selected).toEqual(['1'])
    })

    it('keeps what a picker of several had ticked while the person searches, and starts with the chosen ones', async () => {
        const { services, surfaces } = frontend()
        const selectMany = vi.fn()
        const surface = surfaces.createFrameSurface('modal', surfaces.createPageSurface(), { selectMany, preselected: ['9'] })
        const data = reactivity.cell({ returnsSelection: true, rows: [{ id: '1', values: { name: 'Ada' } }, { id: '2' }] } as unknown as ListData)
        const list = scoped(() => createListState(data, surface, services))

        expect(list.selected).toEqual(['9'])

        list.toggleSelected('1')
        data.value = { returnsSelection: true, rows: [{ id: '3', values: { name: 'Grace' } }] } as unknown as ListData
        await reactivity.settled()
        list.toggleSelected('3')

        expect(list.selected).toEqual(['9', '1', '3'])

        list.returnSelection()
        expect(selectMany).toHaveBeenCalledWith(
            ['9', '1', '3'],
            [
                { id: '1', values: { name: 'Ada' } },
                { id: '3', values: { name: 'Grace' } },
            ],
        )
    })
})

describe('a list the person changed', () => {
    it('tells the server, which keeps the state; a reload never does', () => {
        const { surfaces, visits, services } = frontend()
        const surface = surfaces.createPageSurface()
        const list = scoped(() => createListState(reactivity.cell({ rows: [] } as unknown as ListData), surface, services))

        list.sortTo('name', true)
        list.clearAllFilters()
        void surface.reload({ only: ['list'] })

        expect(visits.map((visit) => visit.options.headers?.['X-Noerd-List-Changed'])).toEqual(['1', '1', undefined])
    })
})

describe('reading a surface again in the background', () => {
    it('visits the page beside the other visits and waits while one of the person loads', async () => {
        const { surfaces, visits } = frontend()
        const surface = surfaces.createPageSurface()

        void surface.reload({ only: ['list'], background: true })
        expect(visits[0]).toMatchObject({ url: '/customers', options: { only: ['list'], background: true, preserveUrl: true } })
        expect(surface.loading).toBe(false)

        void surface.visit('/customers?search=ada', { only: ['list'] })
        expect(await surface.reload({ only: ['list'], background: true })).toBe(true)
        expect(visits).toHaveLength(2)
        expect(visits[1].options.background).toBeUndefined()
    })

    it('keeps the answer of the search of the person in a frame', async () => {
        const { host, surfaces } = frontend()
        const answers: ((url: string) => void)[] = []
        host.request = (request) =>
            new Promise((resolve) => {
                answers.push((rows) =>
                    resolve({ status: 200, headers: { 'x-inertia': 'true' }, data: JSON.stringify({ component: 'customers/CustomersList', url: request.url, props: { rows }, version: null }) }),
                )
            })
        const frame = surfaces.createFrameSurface('modal', surfaces.createPageSurface())

        const loaded = frame.load('/customers')
        answers[0]('all')
        await loaded

        const searched = frame.visit('/customers?search=ada')
        await frame.reload({ background: true })
        answers[1]('ada')
        await searched

        expect(answers).toHaveLength(2)
        expect(frame.page?.props).toMatchObject({ rows: 'ada' })
        expect(frame.url).toBe('/customers?search=ada')
    })
})

describe('the modal stack', () => {
    beforeEach(() => window.history.replaceState(null, '', '/customers'))

    it('opens a page above another, names it in the address and closes it', async () => {
        const { messages, services, surfaces } = frontend((request) => ({ component: 'customer/CustomerDetail', props: {}, url: request.url, version: null }))
        const stack = createModalStack({ createFrameSurface: surfaces.createFrameSurface, flash: messages.flash, ask: services.ask })
        const picked = vi.fn()
        const page: Surface = surfaces.createPageSurface()
        surfaces.setOpener((url, opener, options) => void stack.openModal(url, opener, options))

        page.follow({ url: '/customers/7/edit', modal: true }, { onSelect: picked })
        await vi.waitFor(() => expect(stack.modals).toHaveLength(1))
        expect(stack.modals[0].component).toBe('customer/CustomerDetail')

        stack.modals[0].surface.select?.({ id: '7', values: {} })
        expect(picked).toHaveBeenCalledWith({ id: '7', values: {} })
        await vi.waitFor(() => expect(stack.modals).toHaveLength(0))

        await stack.openModal('/customers/8/edit', page)
        expect(window.location.hash).toBe('#modal=/customers/8/edit')
        stack.resetForTests()
    })

    it('hands a picker of several the ids already chosen', async () => {
        const { messages, services, surfaces } = frontend((request) => ({ component: 'customer/CustomersList', props: {}, url: request.url, version: null }))
        const stack = createModalStack({ createFrameSurface: surfaces.createFrameSurface, flash: messages.flash, ask: services.ask })
        const page: Surface = surfaces.createPageSurface()
        surfaces.setOpener((url, opener, options) => void stack.openModal(url, opener, options))

        page.follow({ url: '/customers?select=many', modal: true }, { selected: [4, '5'], onSelectMany: vi.fn() })
        await vi.waitFor(() => expect(stack.modals).toHaveLength(1))

        expect(stack.modals[0].surface.preselected).toEqual(['4', '5'])
        stack.resetForTests()
    })
})

describe('translate', () => {
    it('never takes a shorter name for the start of a longer one', () => {
        expect(translateLine({}, ':name is one of :names', { name: 'Ada', names: 'Ada, Grace' })).toBe('Ada is one of Ada, Grace')
    })
})
