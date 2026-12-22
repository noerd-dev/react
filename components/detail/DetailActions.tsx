import { useConditions } from '../../hooks/useConditions'
import { useSurface } from '../../hooks/useSurface'
import { postAction } from '../../runtime/actions'
import Icon from '../ui/Icon'
import { useBesideTabIndex } from '../ui/context'
import { actionClasses, type DetailAction } from './types'
import { ask } from '../../runtime/confirm'

/** The YAML `actions:` bar above the form. */
export default function DetailActions({ actions, buttonClasses = null }: { actions: DetailAction[]; buttonClasses?: string | null }) {
    const surface = useSurface()
    const visible = useConditions()
    const tabIndex = useBesideTabIndex()

    // When every action is conditional the bar follows them, so it never stays as an empty box.
    const barVisible = actions.some((action) => visible(action.show))

    async function run(action: DetailAction): Promise<void> {
        if (!(await ask(action.confirm, { destructive: action.destructive === true }))) {
            return
        }

        if (action.url) {
            const answer = await postAction(action.url)

            if (answer.ok && !answer.redirect) {
                await Promise.allSettled([surface.reload(), surface.changed(), ...[...(surface.children ?? [])].map((child) => child.reload())])
            }

            return
        }

        // What a dialog above the form wrote shows once it closes, like a relation tile.
        surface.follow(action.link, action.link?.modal ? { onClose: () => void surface.reload() } : undefined)
    }

    if (actions.length === 0) {
        return null
    }

    return (
        <div style={barVisible ? undefined : { display: 'none' }} className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
            {actions.map((action, index) => (
                <button
                    key={index}
                    style={visible(action.show) ? undefined : { display: 'none' }}
                    type="button"
                    tabIndex={tabIndex}
                    disabled={Boolean(action.unavailable) || (!action.link && !action.url)}
                    title={action.unavailable ?? undefined}
                    aria-description={action.unavailable ?? undefined}
                    className={actionClasses(buttonClasses)}
                    onClick={() => void run(action)}
                >
                    {action.icon && <Icon name={action.icon} className="h-4 w-4 text-gray-500" />}
                    {action.label}
                </button>
            ))}
        </div>
    )
}
