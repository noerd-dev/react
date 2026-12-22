import { FunnelIcon } from 'lucide-react'
import Popover from '../ui/Popover'
import { useListContext } from '../list/context'
import { useDraft } from '../../hooks/useDraft'
import type { ColumnFilterData } from '../list/types'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

const optionClass = (selected: boolean): string => `block w-full rounded px-3 py-1.5 text-left text-sm ${selected ? 'bg-gray-100 font-medium' : 'text-gray-700 hover:bg-gray-50'}`

/** An Excel-style column filter in a popover; keys pressed inside never reach the list's shortcuts. */
export default function ColumnFilter({
    field,
    name,
    filter,
    align = 'left',
}: {
    field: string
    /** The label of the column. */
    name: string
    filter: ColumnFilterData
    align?: string
}) {
    const { setColumnFilter, clearColumnFilter } = useListContext()

    const [value, setValue] = useDraft(filter.emptiness === null ? filter.value : '')

    function apply(expression: string, close: () => void): void {
        setColumnFilter(field, expression)
        close()
    }

    function clear(close: () => void): void {
        setValue('')
        clearColumnFilter(field)
        close()
    }

    /** A text filter starts in its field; the choices of the others start on the first one. */
    const initialFocus = filter.kind === 'bool' || filter.kind === 'options' ? 'auto' : 'input[type="text"]'

    const label = __('Filter :column', { column: name })

    return (
        <Popover
            align="right"
            width="w-56"
            panelClass="p-2"
            wrapperClass={align === 'right' ? 'relative ml-1' : 'relative ml-auto'}
            initialFocus={initialFocus}
            trigger={({ open, props: triggerProps }) => (
                <button
                    type="button"
                    {...triggerProps}
                    title={label}
                    aria-label={label}
                    className={cx(
                        'flex items-center rounded p-0.5',
                        filter.active ? 'text-brand-primary' : 'text-gray-500 hover:text-gray-700',
                        !filter.active && !open && 'group-hover/th:opacity-100 focus:opacity-100 [@media(hover:hover)]:opacity-0',
                    )}
                >
                    <FunnelIcon className={cx('size-3.5', filter.active ? 'fill-current' : '')} />
                </button>
            )}
        >
            {({ close }) =>
                filter.kind === 'bool' ? (
                    <>
                        {[
                            ['', __('All')],
                            ['1', __('Yes')],
                            ['0', __('No')],
                        ].map(([optionValue, optionLabel]) => (
                            <button key={optionValue} type="button" className={optionClass(filter.value === optionValue)} onClick={() => apply(optionValue!, close)}>
                                {optionLabel}
                            </button>
                        ))}
                    </>
                ) : filter.kind === 'options' ? (
                    <div className="max-h-64 overflow-y-auto">
                        <button type="button" className={optionClass(filter.value === '')} onClick={() => apply('', close)}>
                            {__('All')}
                        </button>
                        <button type="button" className={optionClass(filter.emptiness === true)} onClick={() => apply('=', close)}>
                            {__('(Empty)')}
                        </button>
                        <button type="button" className={optionClass(filter.emptiness === false)} onClick={() => apply('!=', close)}>
                            {__('(Not empty)')}
                        </button>
                        {filter.options.map((option) => (
                            <button key={option.value} type="button" className={optionClass(filter.value === option.value)} onClick={() => apply(option.value, close)}>
                                {option.label}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="p-1">
                        <div className="mb-2 flex gap-1">
                            {(
                                [
                                    ['=', true, __('Empty')],
                                    ['!=', false, __('Not empty')],
                                ] as Array<[string, boolean, string]>
                            ).map(([expression, state, label]) => (
                                <button
                                    key={expression}
                                    type="button"
                                    className={cx(
                                        'flex-1 rounded-md border px-2 py-1 text-xs',
                                        filter.emptiness === state ? 'border-brand-primary bg-gray-100 font-medium text-brand-primary' : 'border-zinc-300 text-gray-700 hover:bg-gray-50',
                                    )}
                                    onClick={() => {
                                        setValue('')
                                        apply(expression, close)
                                    }}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <input
                            value={value}
                            type="text"
                            placeholder={filter.placeholder}
                            aria-label={label}
                            aria-invalid={filter.error ? true : undefined}
                            className="focus:ring-brand-border w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm focus:ring-2 focus:outline-none"
                            onChange={(event) => setValue(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault()
                                    apply(value, close)
                                }
                            }}
                        />
                        {filter.error && (
                            <p role="alert" className="mt-1 text-xs text-red-600">
                                {filter.error}
                            </p>
                        )}
                        <div className="mt-2 flex items-center justify-end gap-2">
                            {filter.active && (
                                <button type="button" className="rounded-md px-3 py-1 text-sm text-gray-600 hover:bg-gray-100" onClick={() => clear(close)}>
                                    {__('Clear filter')}
                                </button>
                            )}
                            <button type="button" className="bg-brand-primary rounded-md px-3 py-1 text-sm text-brand-primary-text hover:opacity-90" onClick={() => apply(value, close)}>
                                {__('Apply')}
                            </button>
                        </div>
                    </div>
                )
            }
        </Popover>
    )
}
