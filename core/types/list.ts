import type { ServerValues } from './values'
import type { Link } from '../surface'
import type { HeaderTool } from './detail'

export interface ListShortcut {
    shortcut: string
    badge: string
}

export interface ListOption {
    value: string
    label: string
}

export interface ColumnFilterData {
    kind: 'text' | 'options' | 'bool'
    value: string
    active: boolean
    /** true: only empty values, false: only filled ones. */
    emptiness: boolean | null
    /** Why the value does not filter, null while it does. */
    error?: string | null
    options: ListOption[]
    placeholder: string
}

export interface ListColumn {
    field: string
    label: string
    type: string
    align: 'left' | 'center' | 'right'
    /** The share of the table width; 0: as narrow as the content (the row menu). */
    widthPercent: number
    sortable: boolean
    translatable: boolean
    filter: ColumnFilterData | null
    /** How the column is edited in its cell (`editable: true`); null for a column to read. */
    edit?: CellEditor | null
}

export interface CellEditor {
    kind: 'text' | 'number' | 'date' | 'checkbox' | 'select'
    options: ListOption[]
    required: boolean
    step: string | null
}

/** The heading above the rows of a group, with the figures of the whole group. */
export interface ListGroup {
    key: string
    label: string
    count: number | null
    summary: Array<{ text: string | null; alignRight: boolean }> | null
}

export interface CellRendererData {
    key: string
    value: unknown
    text: string
    row: Record<string, unknown>
    column: Record<string, unknown>
}

/** An entry of the row menu: a link to follow, or a URL to post the action to. */
export interface RowAction {
    label: string
    icon: string | null
    confirm: string | null
    /** It cannot be undone: its question puts the focus on Cancel. */
    destructive?: boolean
    link: Link | null
    url: string | null
}

/** What can be done with the ticked rows. */
export interface BulkAction {
    name: string
    label: string
    icon: string | null
    variant: 'primary' | 'secondary' | 'danger'
    confirm: string | null
    /** It cannot be undone: its question puts the focus on Cancel. */
    destructive?: boolean
    url: string
    /** Opens `url` as a dialog with the ticked ids (`?ids[]=…`) instead of posting them. */
    modal?: boolean
}

/** A dropdown filter of the header; its choice is `filter[field]` of the URL. */
export interface HeaderFilterData {
    field: string
    label: string
    kind: 'picklist' | 'date'
    value: string
    valueLabel: string
    isCustomDate: boolean
    options: ListOption[]
}

/** How the server asks a cell to be drawn. */
export type CellKind =
    | 'text'
    | 'number'
    | 'currency'
    | 'date'
    | 'datetime'
    | 'bool'
    | 'boolCheck'
    | 'badge'
    | 'relationBadge'
    | 'badgeWithText'
    | 'coloredText'
    | 'customAttribute'
    | 'relationLink'
    | 'preview'
    | 'rowActions'

export interface ListCell {
    kind: CellKind
    /** The plain value of an editable cell. */
    value?: unknown
    actions?: RowAction[]
    text?: string
    /** The color name of a `badge` cell. */
    color?: string | null
    label?: string
    truthy?: boolean
    link?: Link | null
    renderer?: CellRendererData
    badgeWithText?: { badge: string; variant: 'neutral' | 'primary' | 'success' | 'warning' | 'danger'; text: string } | null
    coloredText?: { prefix: string; text: string; color: string | null; icon: string | null } | null
    /** A picture: an image URL, or an icon tile in `color` with a short label. */
    preview?: { url: string | null; icon: string | null; color: string; label: string } | null
}

export interface ListRow {
    key: string
    position: number
    id: string
    /** Where a click on the row leads; null in a list to pick from. */
    link: Link | null
    /** The record as the API reads it — only in a list to pick from. */
    values: ServerValues | null
    /** The title the row hands back — only in a list to pick from. */
    title?: string | null
    cells: ListCell[]
    /** The key of its group. */
    group?: string | null
    /** Where an edited cell is saved. */
    updateUrl?: string | null
    /** The version of the record the row shows: a cell saved on an older one meets the conflict. */
    version?: string | null
}

export interface ListHeaderAction {
    index: number
    label: string
    icon: string | null
    link: Link | null
    /** A direct action without a record: the button posts here (null for a link). */
    url?: string | null
    /** What it asks before it posts (from the action class). */
    confirm?: string | null
    /** It cannot be undone: its question puts the focus on Cancel. */
    destructive?: boolean
    secondary: boolean
    shortcut: ListShortcut | null
}

export interface ListPagination {
    currentPage: number
    perPage: number
    total: number
    from: number | null
    to: number | null
    onFirstPage: boolean
    hasMorePages: boolean
    summary: string
    perPageOptions: number[]
}

export interface FilterChip {
    field: string
    label: string
    value: string
}

export interface ListHeaderData {
    totalFormatted: string | null
    views: Array<{ key: string; title: string; active: boolean }>
    search: ListShortcut | null
    /** The icon buttons modules add (`ShellRegistry::headerTool()`); absent in a picker. */
    tools?: HeaderTool[]
    secondary: ListHeaderAction[]
    primary: ListHeaderAction[]
    filters: HeaderFilterData[]
    chips: FilterChip[]
    hasClearAll: boolean
    hasFilters: boolean
    hasFilterRow: boolean
}

export interface ListData {
    listId: string
    /** `right`: its modal is a panel at the right edge (`modalPosition:` of the YAML). */
    modalPosition?: 'center' | 'right'
    objectAccessDenied: boolean
    /** The list is opened to pick a record from. */
    select: boolean
    title: string
    description: string | null
    sortField: string
    sortAsc: boolean
    search: string
    columns: ListColumn[]
    rows: ListRow[]
    groups?: ListGroup[]
    /** Takes the ids of the page in their new order; null while the rows cannot be moved. */
    reorderUrl?: string | null
    /** `grid`: the rows as cards (`displayMode:` of the YAML). */
    displayMode?: 'table' | 'grid'
    /** Cards per row at the largest breakpoint, 1–6. */
    gridColumns?: number
    /** Seconds between two readings of the rows (`poll:` of the YAML); null reads them once. */
    poll?: number | null
    /** Rows can be ticked: there is something to do with the selection. */
    multiSelect: boolean
    /** Opened to pick several (`?select=many`): the ticked rows are handed back. */
    returnsSelection?: boolean
    bulkActions: BulkAction[]
    showLineNumbers: boolean
    pagination: ListPagination | null
    summary: Array<{ text: string | null; alignRight: boolean }> | null
    header: ListHeaderData | null
}
