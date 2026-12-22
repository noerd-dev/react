import { useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type MouseEvent } from 'react'
import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react'
import Popover from '../ui/Popover'
import { useListContext } from '../list/context'
import type { HeaderFilterData } from '../list/types'
import { useDraft } from '../../hooks/useDraft'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

/** A date header filter: relative periods plus a picked date in a second popover beside it. */
export default function DateDropdown({ filter }: { filter: HeaderFilterData }) {
    const { setFilter } = useListContext()

    const [open, setOpenState] = useState(false)
    const [showDatePicker, setShowDatePickerState] = useState(false)
    /** Where the focus goes when the picker opens: into the date input, or nowhere (opened by hovering). */
    const [pickerFocus, setPickerFocus] = useState<'auto' | 'none'>('auto')
    const [customDate, setCustomDate] = useDraft(filter.isCustomDate ? filter.value : '')
    const dateInput = useRef<HTMLInputElement | null>(null)

    /** The picker is open because the pointer rested on "Select date" — a press then keeps it open. */
    const openedByHover = useRef(false)

    function setShowDatePicker(isOpen: boolean): void {
        setShowDatePickerState(isOpen)
        if (!isOpen) {
            openedByHover.current = false
            setPickerFocus('auto')
        }
    }

    function setOpen(isOpen: boolean): void {
        setOpenState(isOpen)
        if (!isOpen) {
            setShowDatePicker(false)
        }
    }

    /** The pointer rests on "Select date": the picker opens beside it, the focus stays where it is. */
    function hoverDate(): void {
        if (showDatePicker) {
            return
        }
        openedByHover.current = true
        setPickerFocus('none')
        setShowDatePickerState(true)
    }

    /** A press after hovering keeps the picker open; it runs before the popover's handler, which skips a cancelled press. */
    function keepOpenOnPress(event: MouseEvent): void {
        if (openedByHover.current && showDatePicker) {
            event.preventDefault()
            openedByHover.current = false
            dateInput.current?.focus()
        }
    }

    /** Arrow Right on "Select date" opens the picker with the focus in the date input. */
    function openDatePicker(): void {
        if (showDatePicker) {
            openedByHover.current = false
            dateInput.current?.focus()

            return
        }
        setPickerFocus('auto')
        setShowDatePickerState(true)
    }

    function choose(value: string): void {
        setShowDatePicker(false)
        setOpen(false)
        setFilter(filter.field, value)
    }

    function applyDate(): void {
        if (customDate) {
            choose(customDate)
        }
    }

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            align="left"
            width="w-48"
            panelClass="origin-top-left py-1"
            wrapperClass="relative shrink-0"
            trigger={({ props: triggerProps }) => (
                <button
                    {...triggerProps}
                    className={cx(
                        filter.value !== '' ? 'border-2 border-brand-primary' : 'border border-dashed border-zinc-300',
                        'flex items-center gap-1 rounded-md px-3 h-8 py-1 text-sm leading-[1.375rem] focus:outline-none focus:ring-2 focus:ring-brand-border whitespace-nowrap',
                    )}
                >
                    <span>{filter.label}</span>
                    {filter.value !== '' && (
                        <>
                            <span className="text-gray-400 mx-0.5">|</span>
                            <span>{filter.valueLabel}</span>
                        </>
                    )}
                    <ChevronDownIcon className="ml-1 size-3.5 text-gray-400" aria-hidden="true" />
                </button>
            )}
        >
            {filter.options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    className={cx(
                        'block w-full px-4 py-2 text-left text-sm',
                        filter.value === option.value ? 'bg-gray-100 font-medium' : 'text-gray-700 hover:bg-gray-50',
                        'focus:bg-gray-50 focus:outline-hidden',
                    )}
                    onClick={() => choose(option.value)}
                    onMouseEnter={() => setShowDatePicker(false)}
                >
                    {option.label}
                </button>
            ))}

            <Popover
                open={showDatePicker}
                onOpenChange={setShowDatePicker}
                side="right"
                align="left"
                width="w-56"
                panelClass="p-4"
                wrapperClass="mt-1 border-t border-zinc-200"
                initialFocus={pickerFocus === 'none' ? 'none' : 'input[type=date]'}
                trigger={({ props }) => {
                    const triggerProps = props as ButtonHTMLAttributes<HTMLButtonElement>

                    return (
                        // The press handler runs before the popover's, so a cancelled press keeps the picker open.
                        <button
                            type="button"
                            {...triggerProps}
                            className={cx(
                                'flex w-full items-center justify-between px-4 py-2 text-left text-sm',
                                filter.isCustomDate ? 'bg-gray-100 font-medium' : 'text-gray-700 hover:bg-gray-50',
                                'focus:bg-gray-50 focus:outline-hidden',
                            )}
                            onClick={(event: MouseEvent<HTMLButtonElement>) => {
                                keepOpenOnPress(event)
                                triggerProps.onClick?.(event)
                            }}
                            onMouseEnter={(event: MouseEvent<HTMLButtonElement>) => {
                                triggerProps.onMouseEnter?.(event)
                                hoverDate()
                            }}
                            onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
                                triggerProps.onKeyDown?.(event)
                                if (event.key === 'ArrowRight') {
                                    event.preventDefault()
                                    openDatePicker()
                                }
                            }}
                        >
                            <span>{__('Select date')}</span>
                            <ChevronRightIcon className="size-3.5 text-gray-400" aria-hidden="true" />
                        </button>
                    )
                }}
            >
                {({ close }) => (
                    <>
                        <input
                            ref={dateInput}
                            value={customDate}
                            onChange={(event) => setCustomDate(event.target.value)}
                            type="date"
                            aria-label={__('Select date')}
                            className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-border"
                        />
                        <div className="mt-3 flex justify-end gap-2">
                            <button type="button" className="rounded-md px-3 py-1 text-sm text-gray-600 hover:bg-gray-100" onClick={() => close()}>
                                {__('Cancel')}
                            </button>
                            <button type="button" className="rounded-md bg-brand-primary px-3 py-1 text-sm text-brand-primary-text hover:opacity-90" onClick={applyDate}>
                                {__('Apply')}
                            </button>
                        </div>
                    </>
                )}
            </Popover>
        </Popover>
    )
}
