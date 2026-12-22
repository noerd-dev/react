import type { HTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'

/** The flashed `status` of the auth screens. */
export default function AuthSessionStatus({ status, className, ...attrs }: HTMLAttributes<HTMLDivElement> & { status?: string | null }) {
    return status ? (
        <div {...attrs} className={cx('text-sm font-medium text-green-600', className)}>
            {status}
        </div>
    ) : null
}
