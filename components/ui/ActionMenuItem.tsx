import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../../runtime/cx'
import { Link } from '@inertiajs/react'
import { useActionMenu, useActionMenuParts } from './context'

/** One entry of an action menu; `onClick` fires however the entry is chosen (with the DOM event), and the menu closes afterwards. */
export default function ActionMenuItem({
    href = null,
    navigate = false,
    active = false,
    onClick,
    className,
    children,
    ...attrs
}: Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'onSelect'> & {
    href?: string | null
    navigate?: boolean
    active?: boolean
    onClick?: (event: Event) => void
    className?: string
    children?: ReactNode
    [attribute: `data-${string}`]: unknown
}) {
    const menu = useActionMenu()
    const { MenuItem } = useActionMenuParts()

    const classes = cx(
        'flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm outline-hidden select-none data-disabled:cursor-default data-disabled:opacity-50 data-highlighted:bg-gray-50 ' +
            (active ? 'font-semibold text-gray-900' : 'font-normal text-gray-700'),
        className,
    )

    /** The library chose the entry: tell the caller, then make sure the menu closes. */
    function select(event: Event): void {
        onClick?.(event)
        // A cancelled event keeps the library's menu open — close it here.
        if (event.defaultPrevented) {
            menu?.close()
        }
    }

    return (
        <MenuItem
            onSelect={select}
            render={(itemProps: Record<string, unknown>) =>
                href && navigate ? (
                    <Link {...(attrs as object)} {...itemProps} href={href} className={classes}>
                        {children}
                    </Link>
                ) : href ? (
                    <a {...attrs} {...itemProps} href={href} className={classes}>
                        {children}
                    </a>
                ) : (
                    <button {...attrs} {...itemProps} type="button" className={classes}>
                        {children}
                    </button>
                )
            }
        />
    )
}
