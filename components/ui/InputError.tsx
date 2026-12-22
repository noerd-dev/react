import type { HTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'

export default function InputError({ messages = null, className, ...attrs }: HTMLAttributes<HTMLUListElement> & { messages?: string | string[] | null }) {
    const list = messages === null || messages === undefined || messages === '' ? [] : Array.isArray(messages) ? messages : [messages]

    if (list.length === 0) {
        return null
    }

    return (
        <ul {...attrs} data-noerd-field-error="" className={cx('text-sm text-red-600 space-y-1', className)}>
            {list.map((message, index) => (
                <li key={index}>{message}</li>
            ))}
        </ul>
    )
}
