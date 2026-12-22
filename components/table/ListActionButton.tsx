import type { MouseEvent } from 'react'
import Button from '../ui/Button'
import { useShortcut } from '../../hooks/useKeyboard'
import { useListContext } from '../list/context'
import type { ListHeaderAction } from '../list/types'

/** One header action of a list; the first one carries the new-entry shortcut unless it names its own. */
export default function ListActionButton({ action, variant }: { action: ListHeaderAction; variant: 'primary' | 'secondary' }) {
    const { runHeaderAction, acting } = useListContext()

    const icon = action.icon ?? (variant === 'primary' ? 'plus' : null)

    function trigger(): void {
        void runHeaderAction(action)
    }

    useShortcut(action.shortcut?.shortcut ?? null, trigger)

    return (
        <div className={variant === 'secondary' ? 'shrink-0' : undefined}>
            <Button
                variant={variant}
                icon={icon}
                className="relative h-8 whitespace-nowrap"
                disabled={!action.link && acting}
                onClick={(event: MouseEvent) => {
                    event.preventDefault()
                    trigger()
                }}
            >
                {action.label}
                {/* Hidden on touch widths: the badge only advertises a keyboard shortcut. */}
                {action.shortcut &&
                    (variant === 'primary' ? (
                        <kbd className="ml-2 hidden rounded border border-white/30 bg-white/20 px-1 py-0.5 text-xs text-brand-primary-text lg:inline-block">{action.shortcut.badge}</kbd>
                    ) : (
                        <kbd className="ml-2 hidden rounded border border-gray-300 bg-gray-100 px-1 py-0.5 text-xs text-gray-500 lg:inline-block">{action.shortcut.badge}</kbd>
                    ))}
            </Button>
        </div>
    )
}
