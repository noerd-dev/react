import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react'
import { createListState, type ListState } from '../../core/list'
import type { Surface } from '../../core/surface'
import type { CellRendererData, ListCell, ListColumn, ListData, ListRow } from '../../core/types/list'
import { useSurface } from '../../hooks/useSurface'
import { postAction } from '../../runtime/actions'
import { ask } from '../../runtime/confirm'
import { flash } from '../../runtime/flash'
import { frameWrite, refusalText } from '../../runtime/frameWrite'
import { useCoreView, usePropDerived, useWatched } from '../../runtime/host'
import { cells, type AnyComponent } from '../../runtime/registry'
import { warn } from '../../runtime/warn'

/** What the page of a list draws itself in a cell (`cells[field]`). */
export interface ListCellScope {
    cell: ListCell
    row: ListRow
    column: ListColumn
}

/** The slots of the list: `cells` (one per field), `empty`, `toolbar`, `actions`. */
export interface ListSlots {
    cells?: Record<string, (scope: ListCellScope) => ReactNode> | undefined
    empty?: ReactNode | undefined
    toolbar?: ReactNode | undefined
    actions?: ReactNode | undefined
}

export interface ListContextValue extends ListState {
    slots: ListSlots
}

export const ListContext = createContext<ListContextValue | null>(null)

/** The state of a list, made once per component; hand it to `<ListProvider>` for the parts below. */
export function useCreateListContext(list: ListData, surface?: Surface, slots: ListSlots = {}): ListContextValue {
    const pageSurface = useSurface()
    const data = usePropDerived(list)
    const state = useCoreView(
        () =>
            createListState(data, surface ?? pageSurface, {
                flash: (...message) => flash(...message),
                ask,
                frameWrite: (...write) => frameWrite(...write),
                postAction: (...action) => postAction(...action),
                refusalText: (...refusal) => refusalText(...refusal),
            }),
        [data],
    )
    const loading = useWatched(() => state.loading)

    return useMemo(() => {
        const { selected } = state

        // `isSelected` is another function after every tick, so a memoised row sees it.
        return { ...state, loading, isSelected: (id) => selected.includes(id), slots }
    }, [state, loading, slots])
}

export function ListProvider({ value, children }: { value: ListContextValue; children?: ReactNode }) {
    return createElement(ListContext.Provider, { value }, children)
}

/** The list around; another object after every change of its state. */
export function useListContext(): ListContextValue {
    const context = useContext(ListContext)

    if (!context) {
        throw new Error('useListContext() is only available inside a noerd list.')
    }

    return context
}

/** The React renderer of a custom cell; null falls back to the column type. */
export function cellRenderer(renderer: CellRendererData | undefined): AnyComponent | null {
    if (!renderer) {
        return null
    }

    const component = cells.get(renderer.key) ?? null
    if (component === null) {
        warn(`The cell [${renderer.key}] is not registered; the list shows its text.`)
    }

    return component
}
