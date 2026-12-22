import type { ServerValue, ServerValues } from './values'
import type { Link } from '../surface'

/** The data of a record's form as DetailPresenter sends it; which component draws an element is decided here. */

/**
 * One `showIf` / `showIfNot` condition: `value` null = the field is truthy, a boolean = the field is
 * filled (true) or empty (false), a string = the field reads as that text.
 */
export interface Condition {
    path: string
    value: string | boolean | null
    negate: boolean
}

/** What the server resolved for an element besides the YAML (the options of a select). */
export interface ResolvedFieldData {
    options?: SelectOption[]
    display?: { format: string; text: string; phone: string }
    /** The `step` of a number input, null on every other type. */
    step?: string | null
    [key: string]: unknown
}

export interface SelectOption {
    value: string | number
    label: string
}

/** The YAML field (theme, number and readOnly already applied by the block). */
export interface FieldConfig {
    name?: string
    label?: string
    type?: string
    theme?: string
    number?: number | undefined
    readOnly?: boolean
    required?: boolean
    placeholder?: string | null
    step?: string | number | null
    options?: Array<SelectOption | string>
    helpText?: string | null
    resolved?: ResolvedFieldData
    /** Lines of a textarea. */
    rows?: number
    /** Tokens the editor offers, by what they stand for. */
    placeholders?: Record<string, string> | null
    [key: string]: ServerValue
}

/** What every field element gets: the YAML field and what the server resolved for its type. */
export interface FieldProps {
    field: FieldConfig
    extra?: ServerValues
}

export type Span = 'full' | number

export interface FieldEntry {
    kind: 'field'
    key: string
    type: string
    name: string | null
    theme: string
    /** Grid columns of the entry: 'full' or 1–12. */
    span: Span
    highlighted: boolean
    show: Condition[] | null
    context: { helpText: string | null; translatable: boolean; highlighted: boolean }
    /** The element that draws the field (`input-select`, `address-card`). */
    element: string
    /** Who ships the element: `noerd` or a module (`customer`). */
    module: string
    field: FieldConfig
    /** What a module's field type resolved for its element (a related record, URLs). */
    extra: ServerValues
}

export interface NestedBlockEntry {
    kind: 'block'
    key: string
    span: Span
    show: Condition[] | null
    block: BlockData
}

export type BlockEntry = FieldEntry | NestedBlockEntry

export interface BlockData {
    title: string | null
    description: string | null
    theme: string
    cols: string
    fields: BlockEntry[]
}

export interface TabEntry {
    key: string
    label: string
    show: Condition[] | null
    /** `panel`: fields of this form; `embed`: another page inside the tab; `link`: a page to go to. */
    kind: 'panel' | 'embed' | 'link'
    number?: number | undefined
    url?: string | null
    /** The figure of `count:`. */
    count?: string | null
}

export interface PanelData {
    number: number
    show: Condition[] | null
    block: BlockData
}

export interface CurrencyConfig {
    code: string
    symbol: string
    decimal_separator: string
    thousands_separator: string
    symbol_position: 'before' | 'after'
}

/** A relation tile above a saved record's form; a click opens `url` above it. */
export interface RelationTile {
    key: string
    label: string
    icon: string | null
    /** The number of related records; null shows none. */
    count: number | null
    url: string
    /** `showIf` / `showIfNot` of a YAML tile. */
    show?: Condition[] | null
}

export interface FormData {
    tabs: TabEntry[]
    panels: PanelData[]
    /** The relation tiles of a saved record; absent or empty without any (a new record, a settings page). */
    relations?: RelationTile[]
    /** The fields the form sends (dot paths). */
    fields: string[]
    /** The fields whose change the server answers with values to fill in (`changed()` of the controller). */
    watch?: string[]
    currency: CurrencyConfig
    language?: string | null
}

/** An icon button a module adds to the header of every list and form (`ShellRegistry::headerTool()`). */
export interface HeaderToolLink {
    key: string
    label: string
    icon: string | null
    link: Link
    /** The link answers a file: the browser saves it and stays on the page. */
    download?: boolean
}

/** A tool its module draws itself: the component registered under the key (`api.shell`) gets the props. */
export interface HeaderToolComponent {
    key: string
    props: Record<string, unknown>
}

export type HeaderTool = HeaderToolLink | HeaderToolComponent

export interface DetailAction {
    label: string
    icon: string | null
    show: Condition[] | null
    link: Link | null
    /** An action of the resource: the URL it posts to. */
    url?: string | null
    confirm: string | null
    /** It cannot be undone: its question puts the focus on Cancel. */
    destructive?: boolean
    /** Why the step of the button cannot run now: it is shown disabled with the reason. */
    unavailable?: string | null
}

export interface PageChrome {
    id: string
    /** The type of the record: a new record keeps its form once it is saved. */
    resource?: string
    modelId: string | number | null
    /** The record to read (`show`): the same layout without inputs. */
    readOnly: boolean
    /** The short form of a new record (`quickCreate:` of the YAML). */
    quickCreate?: boolean
    canSave: boolean
    canDelete: boolean
    /** Seconds between two readings of the record (`poll:` of the YAML); null reads it once. */
    poll?: number | null
    /** The label of the save button (`saveLabel:` of the YAML, the fallback of its variants); null = "Save". */
    saveLabel?: string | null
    /** Variants of the label by the state of the form: the first whose conditions hold wins. */
    saveLabels?: { label: string; show: Condition[] | null }[] | null
    /** What the save asks first (the dialog of an action that confirms); null = nothing. */
    saveConfirm?: string | null
    deleteLabel: string | null
    deleteMessage: string
    shortcuts: { save?: string; delete?: string }
    theme: string
    modalTitle: string
    /** `right`: its modal is a panel at the right edge (`modalPosition:` of the YAML). */
    modalPosition?: 'center' | 'right'
    /** The text below the title (`description:` of the YAML), translated. */
    description?: string | null
    actions: DetailAction[]
    tools?: HeaderTool[]
}

/** What a write said once (`RecordAnswer`), the same answer REST and MCP get. */
export interface WriteAnswer {
    message: string | null
    lines: { label: string; value: string; secret?: boolean }[]
}

export interface DetailData {
    page: PageChrome
    form: FormData
    record: ServerValues
    version: string | null
    /** What the last save said once, or null. */
    answer?: WriteAnswer | null
    /** `save` is null for a record to read; `change` is where a change of a watched field is reported; `method` is how settings are saved, else the record tells. */
    urls: { save: string | null; method?: 'post' | 'put'; destroy: string | null; index: string | null; change?: string | null }
}

// Written out so Tailwind sees every class.
const spanClasses: Record<number, string> = {
    1: 'sm:col-span-1',
    2: 'sm:col-span-2',
    3: 'sm:col-span-3',
    4: 'sm:col-span-4',
    5: 'sm:col-span-5',
    6: 'sm:col-span-6',
    7: 'sm:col-span-7',
    8: 'sm:col-span-8',
    9: 'sm:col-span-9',
    10: 'sm:col-span-10',
    11: 'sm:col-span-11',
    12: 'sm:col-span-12',
}

export function spanClass(span: Span): string {
    return span === 'full' ? 'col-span-full' : `col-span-1 ${spanClasses[span] ?? 'sm:col-span-12'}`
}

/** A highlighted field tints its controls. */
export const HIGHLIGHT_CLASSES = '[&_input:not([type=checkbox])]:bg-amber-50 [&_select]:bg-amber-50 [&_textarea]:bg-amber-50 [&_[contenteditable]]:bg-amber-50'

export function actionClasses(buttonClasses: string | null): string {
    let size = buttonClasses ?? 'px-2.5 py-1.5 text-xs'
    if (!size.includes('rounded')) {
        size += ' rounded-md'
    }

    return `inline-flex cursor-pointer items-center gap-1.5 border border-gray-300 bg-white font-medium text-gray-700 shadow-xs hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white ${size}`
}
