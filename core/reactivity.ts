/** One value the screen follows; `.value` reads and writes it. */
export interface Cell<T> {
    value: T
}

export interface Derived<T> {
    readonly value: T
}

interface Reactivity {
    cell<T>(value: T): Cell<T>
    /** An object or a list followed in its depth. */
    object<T extends object>(value: T): T
    /** Keep an object out of what is followed in its depth. */
    raw<T extends object>(value: T): T
    derived<T>(read: () => T): Derived<T>
    watch<T>(read: () => T, changed: (now: T, before: T) => void): void
    /** Runs `start` now and, inside a scope, again on every resume; what it returns undoes it on every stop. */
    whileActive(start: () => () => void): void
    /** Resolves once the watchers heard of the last change. */
    settled(): Promise<void>
    subscribe(listener: () => void): () => void
    /** Grows with every change, or only with the changes of the state `of`, made by `object()` or `scope()`. */
    version(of?: object): number
    /** The changes of `part`, made outside, count as changes of `state`. */
    adopt(part: object, state: object): void
    /** What `make` creates later counts as part of `state`. */
    within<T>(state: object, make: () => T): T
    /** The state behind another object after every change, always reading the live values; what memoises by identity sees the change. */
    view<T extends object>(state: T, version: number): T
    /** What `run` watches ends with the first function, as a component goes, and goes on with the second. */
    scope<T>(run: () => T): [T, () => void, () => void]
}

/** Counts the changes of one state. */
interface Owner {
    version: number
}

function createReactivity(): Reactivity {
    const listeners = new Set<() => void>()
    const raws = new WeakSet<object>()
    const followed = new WeakMap<object, object>()
    let version = 0
    let scoped: { stop: () => void; resume: () => void }[] | null = null
    let owner: Owner | null = null
    const owners = new WeakMap<object, Owner>()
    const views = new WeakMap<object, { version: number; view: object }>()
    const viewed = new WeakMap<object, object>()

    function touch(of: Owner | null): void {
        version++
        if (of) {
            of.version++
        }
        for (const listener of [...listeners]) {
            listener()
        }
    }

    function subscribe(listener: () => void): () => void {
        listeners.add(listener)

        return () => void listeners.delete(listener)
    }

    function follow<T>(value: T, of: Owner | null = owner): T {
        if (value === null || typeof value !== 'object' || raws.has(value) || !(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype)) {
            return value
        }

        const known = followed.get(value)
        if (known) {
            return known as T
        }

        const proxy = new Proxy(value as object, {
            get: (target, key) => follow(Reflect.get(target, key), of),
            set: (target, key, next) => {
                const changed = !Object.is(Reflect.get(target, key), next)
                Reflect.set(target, key, next)
                if (changed) {
                    touch(of)
                }

                return true
            },
            deleteProperty: (target, key) => {
                Reflect.deleteProperty(target, key)
                touch(of)

                return true
            },
        })
        followed.set(value, proxy)
        followed.set(proxy, proxy)
        if (of) {
            owners.set(proxy, of)
        }

        return proxy as T
    }

    return {
        cell: (initial) => {
            let current = initial
            const made = owner

            const cell = {
                get value() {
                    return current
                },
                set value(next) {
                    if (!Object.is(current, next)) {
                        current = next
                        touch(owners.get(cell) ?? made)
                    }
                },
            }

            return cell
        },
        // Made outside a scope it is a state of its own.
        object: (value) => follow(value, owner ?? { version: 0 }),
        adopt: (part, state) => {
            const of = owners.get(state)
            if (of) {
                owners.set(part, of)
            }
        },
        within: (state, make) => {
            const outer = owner
            owner = owners.get(state) ?? null

            try {
                return make()
            } finally {
                owner = outer
            }
        },
        view: <T extends object>(state: T, now: number): T => {
            const source = (viewed.get(state) ?? state) as T
            const last = views.get(source)

            if (last?.version === now) {
                return last.view as T
            }

            const view = new Proxy(source, {})
            const of = owners.get(source)
            viewed.set(view, source)
            views.set(source, { version: now, view })
            if (of) {
                owners.set(view, of)
            }

            return view
        },
        raw: (value) => {
            raws.add(value)

            return value
        },
        derived: (read) => ({
            get value() {
                return read()
            },
        }),
        watch: (read, changed) => {
            let before = read()
            const listener = (): void => {
                const now = read()
                if (!Object.is(now, before)) {
                    const last = before
                    before = now
                    changed(now, last)
                }
            }
            let stop = subscribe(listener)
            scoped?.push({
                stop: () => stop(),
                resume: () => {
                    stop = subscribe(listener)
                    listener()
                },
            })
        },
        whileActive: (start) => {
            let stop = start()
            scoped?.push({
                stop: () => stop(),
                resume: () => {
                    stop = start()
                },
            })
        },
        settled: () => Promise.resolve(),
        subscribe,
        version: (of) => (of ? owners.get(of)?.version : undefined) ?? version,
        scope: (run) => {
            const outer = scoped
            const outerOwner = owner
            const made: Owner = { version: 0 }
            owner = made
            const watchers: { stop: () => void; resume: () => void }[] = []
            let running = true
            scoped = watchers

            try {
                const state = run()
                if (state !== null && typeof state === 'object') {
                    owners.set(state, made)
                }

                return [
                    state,
                    () => {
                        running = false
                        watchers.forEach((watcher) => watcher.stop())
                    },
                    () => {
                        if (!running) {
                            running = true
                            watchers.forEach((watcher) => watcher.resume())
                        }
                    },
                ]
            } finally {
                scoped = outer
                owner = outerOwner
            }
        },
    }
}

/** Every state of the core lives in it; a component re-renders when it changed. */
export const reactivity = createReactivity()
