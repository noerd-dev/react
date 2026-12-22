import { CircleAlertIcon } from 'lucide-react'
import type { HTMLAttributes } from 'react'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { useSaveFailed } from './context'

/** A save the validation refused, shown while the page chrome provides `saveFailed`. */
export default function ErrorIndicator({ message = null, className, style, ...attrs }: HTMLAttributes<HTMLDivElement> & { message?: string | null }) {
    const visible = useSaveFailed()

    return (
        <div {...attrs} role="alert" data-noerd-save-failed="" className={cx('flex', className)} style={visible ? style : { ...style, display: 'none' }}>
            <div className="ml-auto flex">
                <div className="shrink-0">
                    <CircleAlertIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                </div>
                <div className="ml-3">
                    <p className="text-sm font-medium text-red-700">{message || __('Not saved – please check the marked fields')}</p>
                </div>
            </div>
        </div>
    )
}
