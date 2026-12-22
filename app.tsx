import { createInertiaApp, router, type usePage } from '@inertiajs/react'
import { createElement, StrictMode, type ReactElement, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { pageTitle } from './core/page-title'
import AppLayout from './layouts/AppLayout'
import AuthLayout from './components/auth/AuthLayout'
import { installModals } from './modal'
import registerCore from './noerd-module'
import { flashFromPage } from './runtime/flash'
import { setRequestTimeout } from './runtime/frameWrite'
import { followPage } from './runtime/host'
import { keepPageAfterSessionEnd } from './runtime/session'
import { guardUnsavedInput } from './runtime/leaving'
import { followTenant } from './runtime/tenant'
import { __, setTranslations } from './runtime/i18n'
import { noerd, pages, type AnyComponent, type NoerdModule } from './runtime/registry'

type Page = ReturnType<typeof usePage>

/** The shared props the app reads while it boots. */
interface BootProps {
    app?: { name?: string; locale?: string }
}

type LayoutPage = AnyComponent & { layout?: (child: ReactNode) => ReactNode }

export interface CreateNoerdAppOptions {
    /** `import.meta.glob('…/resources/js/noerd-module.ts', { eager: true })` of every module. */
    modules?: Record<string, { default: NoerdModule }>
    /** The host's own pages; one of the same name replaces a package page. */
    pages?: Record<string, () => Promise<unknown>>
    /** Form themes of the host: `import.meta.glob('./fields/themes/**&#47;*.tsx')`. */
    themes?: Record<string, () => Promise<unknown>>
    /** The layout of a page that names none; default: the auth layout for `noerd/auth/*`, the app layout otherwise. */
    layout?: (name: string) => AnyComponent
    modalPanel?: AnyComponent
    /** Wrap the app (providers of the host). */
    wrap?: (app: ReactNode) => ReactNode
    /** How long a request of a form, list or step may take before it is given up, in milliseconds; default 30 000, 0 waits for ever. */
    requestTimeout?: number
}

/** Pages a guest sees: no shell around them. */
function defaultLayout(name: string): AnyComponent {
    return name.startsWith('noerd/auth/') || name === 'noerd/NoTenant' ? AuthLayout : AppLayout
}

/** Boot a noerd application: register the core, every module and the host, then start Inertia. */
export function createNoerdApp(options: CreateNoerdAppOptions = {}): Promise<void> {
    if (options.requestTimeout !== undefined) {
        setRequestTimeout(options.requestTimeout)
    }

    registerCore(noerd)

    for (const module of Object.values(options.modules ?? {})) {
        if (module.default && module.default !== registerCore) {
            // A module that fails to register costs its own parts, not the whole application.
            try {
                module.default(noerd)
            } catch (error) {
                console.error('noerd: a module could not be registered.', error)
                globalThis.reportError?.(error)
            }
        }
    }

    // Registered last, so the host wins over a module and the core.
    pages.registerGlob(options.pages ?? {}, { override: true })
    noerd.fields.registerGlob(options.themes ?? {}, { prefix: 'noerd', override: true })

    const layout = options.layout ?? defaultLayout

    return createInertiaApp({
        progress: { color: 'var(--color-brand-primary, #000)' },
        title: (title) => pageTitle(title, ((router as unknown as { page?: Page }).page?.props as BootProps | undefined)?.app?.name),
        resolve: async (name: string, visited?: { props: Record<string, unknown> }) => {
            const page = (await pages.resolve(name, visited?.props.screen)) as LayoutPage

            // Inertia draws the page before its events name it: a page in another language must not be drawn in the last one.
            if (visited?.props.translations) {
                setTranslations(visited.props.translations as Record<string, string>)
            }

            // A persistent layout: the shell stays mounted from page to page, until the person changes the language.
            // Inertia calls it with the bare props first, only to see that it answers an element.
            page.layout ??= (child: ReactNode) => createElement(layout(name), { key: (child as ReactElement<BootProps | undefined> | null)?.props?.app?.locale }, child)

            return page
        },
        setup({ el, App, props }) {
            const initialPage = props.initialPage as Page
            followPage(router, initialPage)

            installModals({
                router,
                panel: options.modalPanel ?? null,
                translate: (key) => __(key),
                refreshPage: (url) => router.replace({ url, preserveState: true, preserveScroll: true }),
            })
            // Inertia announces the flash of every page as an event, the first page's included: shown once.
            router.on('flash', (event) => flashFromPage(event.detail.flash))
            followTenant(initialPage.props)
            keepPageAfterSessionEnd()
            // After the modals: their stack answers the back button first.
            guardUnsavedInput(router)

            const app = createElement(StrictMode, null, createElement(App, props))
            createRoot(el!).render(options.wrap ? options.wrap(app) : app)
        },
    }) as Promise<void>
}

export { noerd } from './runtime/registry'
export type { NoerdModule, NoerdModuleApi } from './runtime/registry'
