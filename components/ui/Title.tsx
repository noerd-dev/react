import type { HTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'

/** `row` keeps the header on one non-wrapping row at every breakpoint. */
export default function Title({ row = false, className, children, ...attrs }: HTMLAttributes<HTMLDivElement> & { row?: boolean }) {
    return (
        <div {...attrs} className={cx('mx-auto my-auto w-full items-center font-semibold text-slate-900', { 'lg:flex lg:h-7.5': !row, 'flex h-7.5': row }, className)}>
            {children}
        </div>
    )
}
