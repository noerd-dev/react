import ListActionButton from './ListActionButton'
import type { ListHeaderAction } from '../list/types'

/** The primary list buttons: every YAML action that is not `style: secondary`. */
export default function ListControlsPrimary({ actions }: { actions: ListHeaderAction[] }) {
    if (actions.length === 0) {
        return null
    }

    return (
        <div className="flex shrink-0 gap-2">
            {actions.map((action) => (
                <ListActionButton key={`list-primary-action-${action.index}`} action={action} variant="primary" />
            ))}
        </div>
    )
}
