import type { PostAction } from './actions'
import type { Messages } from './messages'
import { withQuery, withoutGroup, type QueryChange } from './query'
import type { Questions } from './questions'
import { reactivity, type Derived } from './reactivity'
import type { FrameWrite, FrameWriteAnswer, FrameWriteBody } from './requests'
import type { Link, PickedRow, Surface } from './surface'
import type { BulkAction, ListData, ListHeaderAction, ListRow, RowAction } from './types/list'

/** What every part of a list shares; the ticked rows are the only state kept here, the rest lives in the URL. */
export interface ListState {
    readonly list: ListData
    readonly loading: boolean
    /** An action of the list is running: its buttons wait, a second press runs nothing. */
    readonly acting: boolean
    sortBy(field: string): void
    /** Sort by `field` in the given direction (the sort dropdown of a grid). */
    sortTo(field: string, asc: boolean): void
    /** Back to the sorting the list starts with. */
    sortByDefault(): void
    switchView(key: string): void
    setPage(page: number): void
    setPerPage(perPage: number): void
    search(term: string): void
    setColumnFilter(field: string, expression: string): void
    clearColumnFilter(field: string): void
    clearAllFilters(): void
    setFilter(field: string, value: string): void
    readonly selected: string[]
    isSelected(id: string): boolean
    toggleSelected(id: string): void
    toggleAllVisible(): void
    clearSelection(): void
    /** An entry of the row menu. */
    runRowAction(action: RowAction): Promise<void>
    /** An action on the ticked rows. */
    runBulkAction(action: BulkAction): Promise<void>
    /** A button of the list header: its link, or a direct action posted once. */
    runHeaderAction(action: ListHeaderAction): Promise<void>
    /** Hand the ticked rows to the page that opened the list to pick several. */
    returnSelection(): void
    /** A row click: open the record, or hand it to the form that asked. */
    open(row: ListRow): void
    follow(link: Link | null | undefined): void
    /** Go to another state of the list (a saved filter). */
    visit(url: string): void
    /** Save one value of a row; false when the server refused it. */
    saveCell(row: ListRow, field: string, value: unknown): Promise<boolean>
    /** Move a row of the page to the position of another. */
    moveRow(from: number, to: number): Promise<void>
    /** Run a write of the list and read it again. */
    write(method: 'post' | 'put' | 'delete', url: string, data?: unknown): Promise<boolean>
}

export interface ListServices extends Pick<Messages, 'flash'>, Pick<Questions, 'ask'> {
    frameWrite: FrameWrite
    postAction: PostAction
    refusalText(body: FrameWriteBody, status: number): string
}

/** Tells the server that the person changed the list: it keeps the state for the session. */
const CHANGED = { only: ['list'], headers: { 'X-Noerd-List-Changed': '1' } }

export function createListState(list: Derived<ListData>, surface: Surface, services: ListServices): ListState {
    const { flash, ask, frameWrite, postAction, refusalText } = services
    const go = (change: QueryChange): void => {
        // Built on the address asked for last: a second filter set while the first loads keeps it.
        void surface.visit(withQuery(surface.asked(), change), CHANGED)
    }

    // A list opened to pick several keeps what was ticked while the person searches, filters or pages:
    // it starts with the records already chosen and remembers the values of every row seen.
    const picking = (): boolean => !!list.value.returnsSelection
    const selected = reactivity.cell<string[]>(picking() ? [...new Set(surface.preselected ?? [])] : [])
    const seenRows = new Map<string, PickedRow>()
    const visibleIds = (): string[] => (list.value.rows ?? []).map((row) => row.id).filter((id) => id !== '')
    const picked = (row: ListRow): PickedRow => ({ id: row.id, values: row.values ?? {}, ...(row.title ? { title: row.title } : {}) })
    const remember = (): void => (list.value.rows ?? []).forEach((row) => seenRows.set(row.id, picked(row)))

    remember()

    // A reload keeps the ticks of the rows still shown; a picker of several keeps them all.
    reactivity.watch(
        () => list.value,
        () => {
            if (picking()) {
                remember()
            } else {
                const ids = visibleIds()

                selected.value = selected.value.filter((id) => ids.includes(id))
            }
        },
    )

    const acting = reactivity.cell(false)

    /** One action at a time: a second press while one runs does nothing. */
    const once = async (run: () => Promise<void>): Promise<void> => {
        if (acting.value) {
            return
        }

        acting.value = true

        try {
            await run()
        } finally {
            acting.value = false
        }
    }

    /** What the action changed shows here and in every page beneath. */
    const refresh = async (): Promise<void> => {
        await Promise.allSettled([surface.reload({ only: ['list'] }), surface.changed()])
    }

    const write: ListState['write'] = async (method, url, data = {}) => {
        const answer = await frameWrite(method, url, data, 'modal').catch((): FrameWriteAnswer => ({ ok: false, status: 0, body: {} }))

        if (!answer.ok) {
            flash(refusalText(answer.body, answer.status), 'error')
        } else if (answer.body.flash?.message) {
            flash(answer.body.flash.message)
        }

        await refresh()

        return answer.ok
    }

    /** The order asked for while a move is being stored: the next move builds on it. */
    let order: string[] | null = null
    let moves: Promise<unknown> = Promise.resolve()

    const state: ListState = {
        get list() {
            return list.value
        },
        get loading() {
            return surface.loading
        },
        get acting() {
            return acting.value
        },
        get selected() {
            return selected.value
        },
        write,
        visit: (url) => void surface.visit(url, CHANGED),
        saveCell: async (row, field, value) => {
            if (!row.updateUrl) {
                return false
            }

            // `custom_attributes.color` is sent nested, like a form sends it.
            const record = field.split('.').reduceRight<unknown>((inner, key) => ({ [key]: inner }), value) as Record<string, unknown>

            return write('put', row.updateUrl, row.version ? { record, version: row.version } : { record })
        },
        moveRow: async (from, to) => {
            const url = list.value.reorderUrl
            const moved = visibleIds()[from]

            if (!url || from === to || moved === undefined || visibleIds()[to] === undefined) {
                return
            }

            const ids = (order ?? visibleIds()).filter((id) => id !== moved)
            ids.splice(to, 0, moved)
            order = ids

            const stored = moves.then(() => write('post', url, { ids }))
            moves = stored
            await stored

            if (order === ids) {
                order = null
            }
        },
        sortBy: (field) => {
            const same = list.value.sortField === field

            go({ sort: field, direction: same && list.value.sortAsc ? 'desc' : 'asc', page: null })
        },
        sortTo: (field, asc) => go({ sort: field, direction: asc ? 'asc' : 'desc', page: null }),
        sortByDefault: () => go({ sort: null, direction: null, page: null }),
        switchView: (key) => go({ view: key, page: null }),
        setPage: (page) => go({ page: page > 1 ? page : null }),
        setPerPage: (perPage) => go({ per_page: perPage, page: null }),
        search: (term) => go({ search: term, page: null }),
        setColumnFilter: (field, expression) => go({ cf: { [field]: expression }, page: null }),
        clearColumnFilter: (field) => go({ cf: { [field]: null }, page: null }),
        clearAllFilters: () => {
            // An emptied dropdown stays in the URL: it must not fall back to its default.
            const cleared = Object.fromEntries((list.value.header?.filters ?? []).map((filter) => [filter.field, '']))

            void surface.visit(withQuery(withoutGroup(surface.asked(), 'cf'), { filter: cleared, page: null }), CHANGED)
        },
        setFilter: (field, value) => go({ filter: { [field]: value }, page: null }),
        isSelected: (id) => selected.value.includes(id),
        toggleSelected: (id) => {
            selected.value = selected.value.includes(id) ? selected.value.filter((other) => other !== id) : [...selected.value, id]
        },
        toggleAllVisible: () => {
            const ids = visibleIds()
            const all = ids.length > 0 && ids.every((id) => selected.value.includes(id))

            selected.value = all ? selected.value.filter((id) => !ids.includes(id)) : [...new Set([...selected.value, ...ids])]
        },
        clearSelection: () => (selected.value = []),
        runRowAction: async (action) => {
            if (action.link) {
                surface.follow(action.link)

                return
            }

            await once(async () => {
                if (!action.url || !(await ask(action.confirm, { destructive: action.destructive === true }))) {
                    return
                }

                const answer = await postAction(action.url)

                if (answer.ok && !answer.redirect) {
                    await refresh()
                }
            })
        },
        runBulkAction: (action) =>
            once(async () => {
                if (selected.value.length === 0 || !(await ask(action.confirm, { destructive: action.destructive === true }))) {
                    return
                }

                // A dialog that works on the ticked rows: what it changed shows once it closed.
                if (action.modal) {
                    surface.follow(
                        { url: withQuery(action.url, { ids: Object.fromEntries(selected.value.map((id, index) => [String(index), id])) }), modal: true },
                        {
                            onClose: () => {
                                selected.value = []
                                void refresh()
                            },
                        },
                    )

                    return
                }

                const answer = await postAction(action.url, { ids: selected.value })

                // A refused action may still have changed some rows.
                if (!answer.redirect) {
                    if (answer.ok) {
                        selected.value = []
                    }
                    await refresh()
                }
            }),
        runHeaderAction: async (action) => {
            if (action.link) {
                surface.follow(action.link)

                return
            }

            await once(async () => {
                if (!action.url || !(await ask(action.confirm, { destructive: action.destructive === true }))) {
                    return
                }

                const answer = await postAction(action.url)

                if (answer.ok && !answer.redirect) {
                    await refresh()
                }
            })
        },
        returnSelection: () => {
            if (surface.selectMany && selected.value.length > 0) {
                // The rows ticked on any page the person saw; a record ticked before the list opened has none.
                const rows = selected.value.map((id) => seenRows.get(id)).filter((row): row is PickedRow => row !== undefined)

                surface.selectMany([...selected.value], rows)
            }
        },
        open: (row) => {
            if (list.value.returnsSelection) {
                state.toggleSelected(row.id)
            } else if (list.value.select && surface.select) {
                surface.select(picked(row))
            } else {
                surface.follow(row.link)
            }
        },
        follow: (link) => surface.follow(link),
    }

    return state
}
