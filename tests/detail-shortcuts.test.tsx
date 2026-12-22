import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Surface } from '../hooks/useSurface'

const frameWrite = vi.fn(async (..._arguments: unknown[]) => ({ ok: true, status: 200, body: { redirect: null } }))

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    Head: () => null,
    router: { visit: vi.fn(), on: () => () => {} },
}))
vi.mock('../runtime/frameWrite', async (importOriginal) => ({ ...(await importOriginal<typeof import('../runtime/frameWrite')>()), frameWrite }))

const { default: NoerdDetail } = await import('../components/detail/NoerdDetail')
const { SurfaceProvider } = await import('../hooks/useSurface')
const { default: registerCore } = await import('../noerd-module')
const { noerd } = await import('../runtime/registry')

registerCore(noerd)

/*
 | Several forms on one page (components/detail/NoerdDetail.tsx as a section
 | of a page): a shortcut saves the form the person is in, and only that one.
 */

const fixture = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../testing/contract/noerd/SetupLanguageDetail.json'), 'utf8')).props.detail

afterEach(() => {
    cleanup()
    frameWrite.mockClear()
})

function embedForm(save: string, fieldsOnly = false): HTMLElement {
    const surface = { kind: 'embed', children: new Set(), fieldsOnly, reload: vi.fn(async () => {}), changed: vi.fn(async () => {}), close: vi.fn() }
    const detail = structuredClone(fixture)
    detail.page.id = save
    detail.page.shortcuts = { save: 'ctrl+enter', delete: null }
    detail.page.actions = [{ label: 'Addresses', icon: null, show: null, link: { url: '/addresses', modal: true, newTab: false }, confirm: null }]
    detail.urls.save = save

    return render(
        <SurfaceProvider surface={surface as unknown as Surface}>
            <NoerdDetail detail={detail} />
        </SurfaceProvider>,
    ).container
}

async function pressSave(keys: KeyboardEventInit = { key: 'Enter', code: 'Enter', ctrlKey: true }): Promise<string[]> {
    const target = document.activeElement ?? document.body
    target.dispatchEvent(new KeyboardEvent('keydown', { ...keys, bubbles: true, cancelable: true }))
    await act(async () => {})

    return frameWrite.mock.calls.map((call) => String(call[1]))
}

describe('several forms on one page', () => {
    it('save the form the focus is in', async () => {
        embedForm('/one')
        const second = embedForm('/two')
        await waitFor(() => expect(second.querySelector('input')).not.toBeNull())
        second.querySelector<HTMLInputElement>('input')!.focus()

        expect(await pressSave()).toEqual(['/two'])
    })

    it('save none while the focus is in none of them', async () => {
        embedForm('/one')
        embedForm('/two')

        expect(await pressSave()).toEqual([])
    })

    it('save with Cmd+S and Ctrl+S too, instead of the browser saving the page', async () => {
        const form = embedForm('/one')
        await waitFor(() => expect(form.querySelector('input')).not.toBeNull())
        form.querySelector<HTMLInputElement>('input')!.focus()

        const event = new KeyboardEvent('keydown', { key: 's', code: 'KeyS', metaKey: true, bubbles: true, cancelable: true })
        document.activeElement!.dispatchEvent(event)
        await act(async () => {})

        expect(event.defaultPrevented).toBe(true)
        expect(await pressSave({ key: 's', code: 'KeyS', ctrlKey: true })).toEqual(['/one', '/one'])
    })

    it('leave their actions to the page around them', () => {
        expect(embedForm('/one').textContent).toContain('Addresses')
        expect(embedForm('/two', true).textContent).not.toContain('Addresses')
    })
})
