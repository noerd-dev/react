import { Suspense, type HTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'
import { icons } from '../../runtime/registry'
import Icon from './Icon'
import { parseIconName } from './lucide'

/** A tenant app's icon: a Lucide icon or a component a module registered. */
export default function AppIcon({ icon, className, ...attrs }: HTMLAttributes<HTMLElement> & { icon: string }) {
    const lucide = icons.has(icon) ? null : parseIconName(icon)

    const Registered = lucide ? null : (icons.get(icon) ?? null)

    if (lucide) {
        // Wrap the Lucide icon in the same structure as the registered app icons for consistent styling
        return (
            <div {...attrs} className={cx('my-auto flex-1', className)}>
                <Icon name={lucide} className="mx-auto h-5 w-5" style={{ strokeWidth: 1.5 }} />
            </div>
        )
    }

    return Registered ? (
        <Suspense fallback={null}>
            <Registered {...attrs} className={className} />
        </Suspense>
    ) : null
}
