import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSendAction } from '../../core/actions'
import { createPageTools } from '../../core/custom-page'
import type { Host } from '../../core/host'
import { firstErrors, refusalOf, type FrameWriteAnswer, type FrameWriteBody } from '../../core/requests'
import type { Surface } from '../../core/surface'

/*
 | `testing/spec/answers.json` is what every backend answers a write and a refusal
 | (noerd/framework proves its side in tests/Contract/AnswerContractTest.php).
 | The client reads exactly these bodies.
 */

interface Example {
    name: string
    status?: number
    body: FrameWriteBody & Record<string, unknown>
}

interface Shape {
    required: string[]
    optional: string[]
    examples: Example[]
}

const answers = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../testing/spec/answers.json'), 'utf8')) as { frameAnswer: Shape; refusal: Shape }
const translate = (key: string): string => key

function client(answer: FrameWriteAnswer) {
    const visits: string[] = []
    const flashes: { text: string; type?: string }[] = []
    const flashed: unknown[] = []
    const host: Host = { request: async () => ({ data: {} }), visit: (url) => void visits.push(url), page: () => ({ url: '/' }) }
    const send = createSendAction({
        host,
        requestJson: async () => answer,
        flash: (text: string, type?: string) => void flashes.push({ text, type }),
        flashFromPage: (flash: unknown) => void flashed.push(flash),
        refusalText: (body, status) => refusalOf(body, status, translate),
    } as Parameters<typeof createSendAction>[0])

    return { send, visits, flashes, flashed }
}

describe('a write answers in the one form', () => {
    it.each(answers.frameAnswer.examples.map((example) => [example.name, example] as const))('%s', async (_name, example) => {
        expect(Object.keys(example.body).filter((key) => !answers.frameAnswer.required.includes(key) && !answers.frameAnswer.optional.includes(key))).toEqual([])

        const { send, visits, flashed } = client({ ok: true, status: 200, body: example.body })
        const answer = await send('post', '/spec-tasks', {})

        expect(answer.ok).toBe(true)
        expect(answer.redirect).toBe(example.body.redirect)
        expect(answer.body.close).toBe(example.body.close)
        expect(answer.body.data).toEqual(example.body.data)
        expect(flashed).toEqual([example.body.flash])
        expect(visits).toEqual(example.body.redirect ? [example.body.redirect] : [])
    })
})

describe('a refusal answers in the one form', () => {
    it.each(answers.refusal.examples.map((example) => [example.name, example] as const))('%s', async (_name, example) => {
        const status = example.status ?? 422
        const expected = Object.values(firstErrors(example.body))[0] ?? example.body.message

        expect(refusalOf(example.body, status, translate)).toBe(expected)

        const { send, flashes, visits } = client({ ok: false, status, body: example.body })
        const answer = await send('post', '/spec-tasks', {})

        expect(answer.ok).toBe(false)
        expect(visits).toEqual([])
        expect(flashes).toEqual([{ text: expected, type: 'error' }])

        const withFields = await client({ ok: false, status, body: example.body }).send('put', '/spec-tasks/1', {}, { fieldErrors: true })
        expect(withFields.errors).toEqual(status === 422 ? firstErrors(example.body) : {})
    })
})

describe('a tool of a custom page', () => {
    function page(body: FrameWriteBody) {
        const surface = { follow: vi.fn(), reload: vi.fn(async () => true), children: new Set() } as unknown as Surface
        const { send } = client({ ok: true, status: 200, body })
        const tools = createPageTools<{ finish: unknown }>(() => ({ tools: { finish: { url: '/custom/tools/finish', readOnly: false, confirm: null, destructive: false } } }), surface, {
            ask: async () => true,
            flash: () => {},
            postAction: (url, data, options) => send('post', url, data, options),
            sendAction: send,
            requestJson: async () => ({ ok: true, status: 200, body }),
            refusalText: (refused, status) => refusalOf(refused, status, translate),
            translate,
        })

        return { surface, tools }
    }

    it('goes on to the page it answered', async () => {
        const example = answers.frameAnswer.examples.find((candidate) => candidate.name === 'a tool of a custom page goes on to a page')!
        const { surface, tools } = page(example.body)

        expect(await tools.finish.run()).toEqual(example.body.data)
        expect(surface.follow).toHaveBeenCalledWith({ url: example.body.redirect })
        expect(surface.reload).not.toHaveBeenCalled()
    })

    it('reads the page again without one', async () => {
        const { surface, tools } = page({ flash: null, redirect: null, close: false, data: 1 })

        await tools.finish.run()
        expect(surface.follow).not.toHaveBeenCalled()
        expect(surface.reload).toHaveBeenCalled()
    })
})
