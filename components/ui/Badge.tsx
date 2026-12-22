import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../../runtime/cx'
import { colorClasses } from './colors'

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

const variants: Record<BadgeVariant, string> = {
    neutral: colorClasses('gray').badge,
    primary: 'bg-brand-primary/10 text-brand-primary',
    success: colorClasses('green').badge,
    warning: colorClasses('yellow').badge,
    danger: colorClasses('red').badge,
}

/** The one pill of the framework; `color` from a list YAML wins over the variant. */
export default function Badge({
    variant = 'neutral',
    color = null,
    className,
    children,
    ...attrs
}: Omit<HTMLAttributes<HTMLSpanElement>, 'color'> & { variant?: BadgeVariant | undefined; color?: string | null | undefined; children?: ReactNode | undefined }) {
    const variantClasses = color ? colorClasses(color).badge : variants[variant]

    return (
        <span {...attrs} className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs leading-tight font-medium whitespace-nowrap', variantClasses, className)}>
            {children}
        </span>
    )
}
