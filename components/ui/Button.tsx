import { Suspense, type ButtonHTMLAttributes, type ComponentProps, type MouseEvent, type ReactNode } from 'react'
import { Button as LibraryButton } from '@ui-sdk/react/button'
import { icons } from '../../runtime/registry'
import { cx } from '../../runtime/cx'
import { warn } from '../../runtime/warn'
import { useButtonTheme, useTabStops } from './context'
import { resolveIcon } from './lucide'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'pill' | 'ghost' | 'icon' | 'control' | 'bare'

/**
 * A native <button> on the UI library's Button; without a size it follows the theme.
 * The variant `bare` brings no colours, the size `none` no measures: `className` names them.
 */
export default function Button({
    variant = 'primary',
    size = null,
    icon = null,
    loading = null,
    busy = loading === true,
    type = null,
    theme = null,
    className,
    onClick,
    children,
    ...attrs
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick'> & {
    variant?: ButtonVariant
    size?: 'none' | 'sm' | 'md' | 'lg' | null
    icon?: string | null
    /** Show the spinner instead of the icon (a request is running); null: the button never spins. */
    loading?: boolean | null
    /** A request is running: the button takes no press, but keeps the focus, which `disabled` would drop. */
    busy?: boolean
    type?: 'button' | 'submit' | 'reset' | null
    /** The button classes of a theme (ThemeDefinition::buttonClasses). */
    theme?: string | null
    onClick?: (event: MouseEvent<HTMLElement>) => void
    children?: ReactNode
    [attribute: `data-${string}`]: unknown
}) {
    const injectedTheme = useButtonTheme()
    const tabStops = useTabStops()
    const tabIndex = attrs.tabIndex ?? (tabStops === 'none' ? -1 : undefined)

    const resolvedIcon = icon === null && variant === 'danger' ? 'trash' : icon

    // `control` mirrors the modal panel chrome, so header actions sit flush with it.
    const isIconOnly = variant === 'icon' || variant === 'control'

    const buttonType = type ?? (variant === 'primary' ? 'submit' : 'button')

    let base =
        'inline-flex cursor-pointer items-center justify-center gap-2 transition focus:outline-hidden focus:ring-2 focus:ring-offset-2 disabled:opacity-25 aria-disabled:cursor-default aria-disabled:opacity-25'

    let themeButtonClasses: string | null = null
    if (size === null && !isIconOnly) {
        themeButtonClasses = theme ?? injectedTheme ?? null
    }

    if (size !== 'none') {
        base += ' my-auto'
    }

    // A theme's buttonClasses may carry its own corner rounding — only then skip the default.
    if (size !== 'none' && (themeButtonClasses === null || !themeButtonClasses.includes('rounded'))) {
        base += variant === 'pill' ? ' rounded-lg' : ' rounded-sm'
    }

    const sizeName = size ?? 'md'
    const sizeClasses =
        themeButtonClasses ??
        (sizeName === 'none'
            ? ''
            : sizeName === 'sm'
              ? isIconOnly
                  ? 'h-6 w-6'
                  : 'h-6 px-2.5 py-1 text-xs'
              : sizeName === 'lg'
                ? isIconOnly
                    ? 'h-10 w-10'
                    : 'h-10 px-5 py-2.5 text-base'
                : isIconOnly
                  ? 'h-8 w-8'
                  : 'h-8 px-4 py-1.5 text-sm')

    const variantClasses: Record<ButtonVariant, string> = {
        primary: 'bg-brand-primary! text-brand-primary-text shadow-xs hover:bg-brand-primary/80 focus:ring-brand-border',
        secondary: 'border border-gray-300 bg-brand-secondary! text-brand-secondary-text shadow-xs hover:bg-brand-secondary/80 focus:ring-brand-primary/80',
        danger: 'bg-brand-danger! text-brand-danger-text border border-gray-300 shadow-xs hover:bg-brand-danger/80 focus:ring-red-500',
        pill: 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-brand-primary/80',
        ghost: 'text-gray-700 hover:bg-gray-100 focus:ring-brand-primary/80',
        icon: 'text-gray-700 hover:bg-gray-100 focus:ring-brand-primary/80',
        control: 'border border-gray-300 text-gray-700 hover:bg-gray-100 focus:ring-brand-primary/80',
        bare: 'focus:ring-brand-primary/80',
    }

    const classes = cx(`${base} ${sizeClasses} ${variantClasses[variant]}`.trim(), className)

    /** The library's press: hand the click on, and answer nothing, so the button never waits for a promise; a thrown error is reported, not kept as the library's error state. */
    function press(event: MouseEvent<HTMLElement>): void {
        if (busy) {
            event.preventDefault()

            return
        }

        try {
            onClick?.(event)
        } catch (error) {
            reportError(error)
        }
    }

    const iconSize = size === 'sm' || variant === 'control' ? 'w-4 h-4' : 'w-5 h-5'

    const IconComponent = !resolvedIcon ? null : icons.has(resolvedIcon) ? (icons.get(resolvedIcon) ?? null) : resolveIcon(resolvedIcon)

    if (resolvedIcon && !IconComponent) {
        warn(`The icon [${resolvedIcon}] is unknown.`)
    }

    const content = (
        <>
            {loading && (
                <svg className={cx('animate-spin', iconSize)} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            )}

            {IconComponent &&
                (loading !== null ? (
                    <span className="inline-flex" style={loading ? { display: 'none' } : undefined}>
                        <Suspense fallback={null}>
                            <IconComponent className={iconSize} aria-hidden="true" />
                        </Suspense>
                    </span>
                ) : (
                    <Suspense fallback={null}>
                        <IconComponent className={iconSize} aria-hidden="true" />
                    </Suspense>
                ))}

            {children}
        </>
    )

    const state = busy ? { 'aria-disabled': true } : {}

    // A trigger of another library part stays a plain <button>.
    if ('data-slot' in attrs) {
        return (
            <button {...attrs} {...state} {...(tabIndex === undefined ? {} : { tabIndex })} type={buttonType} className={classes} onClick={press}>
                {content}
            </button>
        )
    }

    return (
        <LibraryButton {...(attrs as ComponentProps<typeof LibraryButton>)} {...state} {...(tabIndex === undefined ? {} : { tabIndex })} type={buttonType} className={classes} onClick={press}>
            {content}
        </LibraryButton>
    )
}

function reportError(error: unknown): void {
    if (typeof globalThis.reportError === 'function') {
        globalThis.reportError(error)
    } else {
        setTimeout(() => {
            throw error
        })
    }
}
