import type { CellRendererData } from '../core/types/list'
import { lazy, type ComponentType } from 'react'
import { expandLooks } from './looks'
import { warn } from './warn'

/** The client registries: the server names things, the registries hold the React component behind each name. */
type Loader = () => Promise<unknown>

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyComponent = ComponentType<any>

/** A glob entry is a loader (`() => import()`) or an eager module. */
function componentOf(loader: unknown): AnyComponent {
    return typeof loader === 'function' ? lazy(loader as () => Promise<{ default: AnyComponent }>) : (loader as { default: AnyComponent }).default
}

/** What the renderer of a list cell gets. */
export type CellProps = Omit<CellRendererData, 'key'>

export interface GlobOptions {
    /** The namespace of the module: `customer` makes `customer::address-card` and the page `customer/CustomerFile`. */
    prefix?: string
    /** The folder the names start below, when it is not the usual one (`pages`, `fields`, `cells`). */
    base?: string
    /** Replacing an entry of the same name is meant: the files of the host. */
    override?: boolean
}

/** The name of a globbed file below `base`, null for a file elsewhere. */
function nameBelow(path: string, base: string): string | null {
    const start = path.indexOf(`/${base}/`)
    if (start === -1) {
        warn(`[${path}] is not below the folder [${base}] and was not registered; name its folder with the option "base".`)

        return null
    }

    return path.slice(start + base.length + 2).replace(/\.tsx$/, '')
}

export class Registry {
    private entries = new Map<string, AnyComponent>()

    constructor(
        private readonly label: string,
        private readonly folder: string,
    ) {}

    register(key: string, component: AnyComponent, { override = false }: Pick<GlobOptions, 'override'> = {}): void {
        if (!override && this.entries.has(key) && this.entries.get(key) !== component) {
            warn(`The ${this.label} [${key}] is registered twice; the later one wins.`)
        }
        this.entries.set(key, component)
    }

    registerMany(map: Record<string, AnyComponent>): void {
        for (const [key, component] of Object.entries(map)) {
            this.register(key, component)
        }
    }

    /** Register a folder of React files by convention: `fields/themes/default/input.tsx` becomes `{prefix}::themes.default.input`. */
    registerGlob(glob: Record<string, unknown>, { prefix = '', base = this.folder, override = false }: GlobOptions = {}): void {
        for (const [path, loader] of Object.entries(glob)) {
            const name = nameBelow(path, base)?.split('/').join('.')

            if (name) {
                this.register(prefix === '' ? name : `${prefix}::${name}`, componentOf(loader), { override })
            }
        }
    }

    get(key: string | null | undefined): AnyComponent | undefined {
        return key ? this.entries.get(key) : undefined
    }

    has(key: string | null | undefined): boolean {
        return !!key && this.entries.has(key)
    }

    keys(): string[] {
        return Array.from(this.entries.keys())
    }
}

/** The field elements; the `look.tsx` of a theme folder registers every element the look draws. */
class FieldRegistry extends Registry {
    override registerGlob(glob: Record<string, unknown>, options?: GlobOptions): void {
        super.registerGlob(expandLooks(glob), options)
    }
}

const GENERIC_PAGES: Record<string, string> = {
    list: 'noerd/ResourceList',
    detail: 'noerd/ResourceDetail',
    settings: 'noerd/ResourceDetail',
    dashboard: 'noerd/Dashboard',
}

/** The Inertia pages; a page registered later replaces one of the same name, so a host overrides it with its own file. */
export class PageRegistry {
    private loaders = new Map<string, Loader | { default: AnyComponent }>()

    /** Register `import.meta.glob('./pages/**\/*.tsx')`; `prefix` namespaces a module's pages (`customer/…`). */
    registerGlob(glob: Record<string, unknown>, { prefix = '', base = 'pages', override = false }: GlobOptions = {}): void {
        for (const [path, loader] of Object.entries(glob)) {
            const name = nameBelow(path, base)

            if (name) {
                this.add(prefix === '' ? name : `${prefix}/${name}`, loader as Loader, override)
            }
        }
    }

    register(name: string, component: AnyComponent, { override = false }: Pick<GlobOptions, 'override'> = {}): void {
        this.add(name, { default: component }, override)
    }

    private add(name: string, entry: Loader | { default: AnyComponent }, override: boolean): void {
        if (!override && this.loaders.has(name)) {
            warn(`The page [${name}] is registered twice; the later one wins.`)
        }
        this.loaders.set(name, entry)
    }

    has(name: string): boolean {
        return this.loaders.has(name)
    }

    /** `kind` is the prop `screen` of the page: a screen without a file of its own is drawn by the generic page of its kind. */
    async resolve(name: string, kind?: unknown): Promise<AnyComponent> {
        const entry = this.loaders.get(name) ?? this.loaders.get(GENERIC_PAGES[kind as string] ?? '')

        if (!entry) {
            throw new Error(`Unknown page [${name}].`)
        }

        const module = typeof entry === 'function' ? ((await entry()) as { default: AnyComponent }) : entry

        return module.default
    }
}

export const pages = new PageRegistry()
/** Field elements: `noerd::themes.default.input`, `customer::address-card`. */
export const fields = new FieldRegistry('field element', 'fields')
/** List cell renderers (the `cell:` key of a column). */
export const cells = new Registry('cell', 'cells')
/** Named icons (`customer::icons.app`). */
export const icons = new Registry('icon', 'icons')
/** Entries a module puts into the shell, by the key the server names (`customer.selected`). */
export const shell = new Registry('shell entry', 'shell')

/** The entries of the shell the client knows; a key no module registered draws nothing. */
export function knownShellEntries<T extends { key: string }>(entries: T[] | undefined): T[] {
    return (entries ?? []).filter((entry) => {
        if (shell.has(entry.key)) {
            return true
        }
        warn(`The shell entry [${entry.key}] is not registered.`)

        return false
    })
}

export interface NoerdModuleApi {
    pages: PageRegistry
    fields: Registry
    cells: Registry
    icons: Registry
    shell: Registry
}

export const noerd: NoerdModuleApi = { pages, fields, cells, icons, shell }

/** The shape of a module's `resources/js/noerd-module.ts`. */
export type NoerdModule = (api: NoerdModuleApi) => void
