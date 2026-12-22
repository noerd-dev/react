import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { Component, Suspense, type ComponentType, type ErrorInfo, type ReactNode } from 'react'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/*
 | The contract between the backends and this package.
 |
 | `testing/contract/` holds one Inertia page object per page
 | (component, url, props with the shared props), written by noerd/framework
 | (`NOERD_CONTRACT=export vendor/bin/pest tests/Contract` in its checkout, which
 | without the flag fails while an answer no longer has the shape of its fixture).
 | The Rust and Go backends test the shape of their answers against the same
 | files. Here every page renders inside its layout with its fixture, and must
 | do so without an error of React: a page that needs a prop the fixtures do
 | not carry fails here, so all three backends learn of it.
 */

const page = { component: '', url: '/', props: {} as Record<string, any>, flash: {} }

vi.mock('@inertiajs/react', async (importOriginal) => {
    const original = await importOriginal<typeof import('@inertiajs/react')>()
    const router = {
        on: () => () => {},
        visit: vi.fn(),
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
        reload: vi.fn(),
        replace: vi.fn(),
        cancelAll: vi.fn(),
        prefetch: vi.fn(),
    }

    return { ...original, usePage: () => page, router, Head: () => null }
})

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'testing', 'contract')

function fixtures(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)

        return statSync(path).isDirectory() ? fixtures(path) : name.endsWith('.json') ? [path] : []
    })
}

const pageFiles = import.meta.glob('../pages/**/*.tsx')

const { default: AppLayout } = await import('../layouts/AppLayout')
const { default: AuthLayout } = await import('../components/auth/AuthLayout')
const { default: registerCore } = await import('../noerd-module')
const { noerd } = await import('../runtime/registry')
const { setCurrentPage } = await import('../runtime/host')

registerCore(noerd)
noerd.pages.registerGlob(pageFiles)

/** The layout createNoerdApp() gives a page that names none. */
function layoutOf(name: string): ComponentType<{ children?: ReactNode }> {
    return name.startsWith('noerd/auth/') || name === 'noerd/NoTenant' ? AuthLayout : AppLayout
}

class Catch extends Component<{ onError: (error: unknown) => void; children?: ReactNode }, { failed: boolean }> {
    state = { failed: false }

    static getDerivedStateFromError(): { failed: boolean } {
        return { failed: true }
    }

    componentDidCatch(error: unknown, info: ErrorInfo): void {
        this.props.onError(`${(error as Error)?.stack ?? error}\n${info.componentStack ?? ''}`)
    }

    render(): ReactNode {
        return this.state.failed ? null : this.props.children
    }
}

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

describe('the contract fixtures', () => {
    const files = fixtures(root)

    it('cover every page of the package', () => {
        const covered = new Set(files.map((file) => JSON.parse(readFileSync(file, 'utf8')).component))
        const pages = Object.keys(pageFiles).map((path) => path.replace('../pages/', '').replace(/\.tsx$/, ''))

        // The generic pages draw the screens that have no file of their own.
        expect(pages.filter((name) => !covered.has(name))).toEqual(['noerd/ResourceDetail', 'noerd/ResourceList'])
    })

    it.each(files.map((file) => [relative(root, file), file]))('render %s', async (_name, file) => {
        const fixture = JSON.parse(readFileSync(file, 'utf8'))
        const Page = await noerd.pages.resolve(fixture.component, fixture.props.screen)
        const Layout = layoutOf(fixture.component)

        Object.assign(page, { component: fixture.component, url: fixture.url, props: fixture.props, flash: {} })
        setCurrentPage({ ...page, version: null } as any)

        const problems: string[] = []
        vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => void problems.push(`error: ${args.map(String).join(' ')}`))

        let container!: HTMLElement
        await act(async () => {
            container = render(
                <Catch onError={(error) => problems.push(`error: ${error}`)}>
                    <Suspense fallback={null}>
                        <Layout>
                            <Page {...fixture.props} />
                        </Layout>
                    </Suspense>
                </Catch>,
            ).container
            await new Promise((resolve) => setTimeout(resolve, 0))
        })

        expect(problems).toEqual([])
        expect(container.innerHTML.length).toBeGreaterThan(0)
    })
})
