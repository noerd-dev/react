import { createContext, useContext, type ComponentType, type Context } from 'react'

/** The contexts live on global symbols, so a provider in another bundle chunk matches. */
function sharedContext<T>(key: string, fallback: T): Context<T> {
    const registry = globalThis as unknown as Record<symbol, Context<T> | undefined>

    return (registry[Symbol.for(key)] ??= createContext<T>(fallback))
}

/** The active theme's button size classes (ThemeDefinition::buttonClasses). */
export const ButtonThemeContext = sharedContext<string | null>('noerd.ui.buttonTheme', null)

/** helpText / translatable / highlighted of the field being rendered. */
export interface FieldLabelContext {
    helpText?: string | null
    translatable?: boolean
    highlighted?: boolean
}
export const FieldContext = sharedContext<FieldLabelContext | null>('noerd.ui.fieldContext', null)

/** The `saveFailed` flag of the page chrome for the error indicator. */
export const SaveFailedContext = sharedContext<boolean | null>('noerd.ui.saveFailed', null)

/** The surrounding action menu, for an entry that closes it. */
export interface ActionMenuContextValue {
    close: () => void
}
export const ActionMenuContext = sharedContext<ActionMenuContextValue | null>('noerd.ui.actionMenu', null)

/** The library's item parts of the surrounding action menu, so the entries need no library import of their own. */
export interface ActionMenuParts {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MenuItem: ComponentType<any>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MenuSeparator: ComponentType<any>
}
export const ActionMenuPartsContext = sharedContext<ActionMenuParts | null>('noerd.ui.actionMenuParts', null)

/** What the Tab key reaches: everything, in a form only its fields (`fields`), in the parts around them nothing (`none`). */
export type TabStops = 'all' | 'fields' | 'none'
export const TabStopsContext = sharedContext<TabStops>('noerd.ui.tabStops', 'all')

export function useButtonTheme(): string | null {
    return useContext(ButtonThemeContext)
}

export function useTabStops(): TabStops {
    return useContext(TabStopsContext)
}

/** The `tabIndex` of a control beside a field: no Tab stop while the Tab key only leads through the fields. */
export function useBesideTabIndex(): -1 | undefined {
    return useTabStops() === 'all' ? undefined : -1
}

export function useFieldContext(): FieldLabelContext | null {
    return useContext(FieldContext)
}

export function useSaveFailed(): boolean {
    return !!useContext(SaveFailedContext)
}

export function useActionMenu(): ActionMenuContextValue | null {
    return useContext(ActionMenuContext)
}

export function useActionMenuParts(): ActionMenuParts {
    const parts = useContext(ActionMenuPartsContext)

    if (!parts) {
        throw new Error('ActionMenuItem and ActionMenuSeparator belong inside an ActionMenu.')
    }

    return parts
}
