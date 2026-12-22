import { CircleCheckIcon } from 'lucide-react'
import { useEffect, useState, type HTMLAttributes } from 'react'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'

/** How long the message fades out once `show` turns false. */
const LEAVE_DURATION = 1000

/** The transient "saved" feedback next to a button; the caller decides when it shows. */
export default function SuccessIndicator({ message = null, show = false, className, style, ...attrs }: HTMLAttributes<HTMLDivElement> & { message?: string | null; show?: boolean }) {
    const [leaving, setLeaving] = useState(false)
    const [wasShown, setWasShown] = useState(show)

    if (show && !wasShown) {
        setWasShown(true)
        setLeaving(false)
    } else if (!show && wasShown) {
        setWasShown(false)
        setLeaving(true)
    }

    useEffect(() => {
        if (!leaving) {
            return
        }
        const timer = setTimeout(() => setLeaving(false), LEAVE_DURATION)

        return () => clearTimeout(timer)
    }, [leaving])

    return (
        <div {...attrs} className={cx('flex', leaving && 'transition-opacity duration-1000 opacity-0', className)} style={show || leaving ? style : { ...style, display: 'none' }}>
            <div className="ml-auto flex">
                <div className="shrink-0">
                    <CircleCheckIcon className="h-5 w-5 text-green-600" aria-hidden="true" />
                </div>
                <div className="ml-3">
                    <p className="text-sm font-medium text-green-800">{message || __('Successfully saved')}</p>
                </div>
            </div>
        </div>
    )
}
