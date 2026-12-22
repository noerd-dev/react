import { useState } from 'react'
import { Switch } from '@ui-sdk/react/switch'
import { cx } from '../../runtime/cx'
import { keepNativeEnter, randomId } from './checkbox-model'

/** An on/off switch for a yes/no setting. */
export default function Toggle({
    value = false,
    onChange,
    label = null,
    description = null,
    disabled = false,
    id = null,
    className,
    ...attrs
}: {
    value?: unknown
    onChange?: (checked: boolean) => void
    label?: string | null
    description?: string | null
    disabled?: boolean
    id?: string | null
    className?: string
    [attribute: string]: unknown
}) {
    const [fallbackId] = useState(() => randomId('toggle'))
    const inputId = id ?? fallbackId
    const hasText = label !== null || description !== null

    return (
        <div className={className}>
            <label htmlFor={inputId} className={cx('group flex items-center gap-6 select-none', { 'justify-between': hasText, 'cursor-pointer': !disabled, 'cursor-not-allowed': disabled })}>
                {hasText && (
                    <span className="min-w-0 flex-1">
                        {label !== null && <span className={cx('block text-sm font-medium leading-6', disabled ? 'text-gray-400' : 'text-gray-900')}>{label}</span>}
                        {description !== null && <span className="mt-0.5 block text-sm leading-5 text-gray-500">{description}</span>}
                    </span>
                )}

                <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
                    {/* Track: the switch itself */}
                    <Switch
                        {...attrs}
                        id={inputId}
                        disabled={disabled}
                        checked={!!value}
                        className="peer absolute inset-0 cursor-[inherit] rounded-full bg-gray-200 shadow-[inset_0_1px_2px_rgba(15,23,42,0.12)] ring-1 ring-gray-900/5 transition-[background-color,box-shadow] duration-300 ease-out ring-inset group-hover:bg-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-40 data-checked:bg-brand-primary data-checked:shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] data-checked:ring-transparent group-hover:disabled:bg-gray-200 group-hover:data-checked:bg-brand-primary/90 group-hover:disabled:data-checked:bg-brand-primary"
                        onCheckedChange={(next: boolean) => onChange?.(next)}
                        onKeyDown={keepNativeEnter}
                    />

                    {/* Knob: springs across, stretches while pressed (iOS-style), shows a check while on */}
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-[0_1px_2px_rgba(15,23,42,0.2),0_2px_6px_rgba(15,23,42,0.12)] transition-[translate,width] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:w-6 peer-disabled:shadow-none peer-data-checked:translate-x-5 group-active:peer-disabled:w-5 group-active:peer-data-checked:translate-x-4 group-active:peer-disabled:peer-data-checked:translate-x-5"
                    >
                        <svg
                            viewBox="0 0 12 12"
                            fill="none"
                            className="h-3 w-3 scale-50 text-brand-primary opacity-0 transition duration-200 group-has-data-checked:scale-100 group-has-data-checked:opacity-100"
                        >
                            <path d="M3 6.25 5.1 8.3 9 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </span>
                </span>
            </label>
        </div>
    )
}
