import type { HTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'

export default function Box({ className, children, ...attrs }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div {...attrs} className={cx('p-4 sm:p-8 bg-brand-navi rounded-md mb-8', className)}>
            {children}
        </div>
    )
}
