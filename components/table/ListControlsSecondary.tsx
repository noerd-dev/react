import ListActionButton from './ListActionButton'
import type { ListHeaderAction } from '../list/types'

/** The actions of a list marked `style: secondary`. */
export default function ListControlsSecondary({ actions }: { actions: ListHeaderAction[] }) {
    return (
        <>
            {actions.map((action) => (
                <ListActionButton key={`list-secondary-action-${action.index}`} action={action} variant="secondary" />
            ))}
        </>
    )
}
