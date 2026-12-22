import Button from '../ui/Button'
import { useListContext } from './context'
import { __ } from '../../runtime/i18n'

/** The footer of a list with ticked rows and its bulk actions. */
export default function ListSelectionBar() {
    const { list, selected, clearSelection, runBulkAction, returnSelection, loading, acting } = useListContext()

    return (
        <div className="flex w-full items-center gap-3" data-noerd-list-selection>
            <span className="text-sm text-gray-600">
                {selected.length} {__('selected')}
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={() => clearSelection()}>
                {__('Clear selection')}
            </Button>
            <div className="ml-auto flex items-center gap-2">
                {(list.bulkActions ?? []).map((action) => (
                    <Button key={`bulk-action-${action.name}`} type="button" variant={action.variant} icon={action.icon} busy={loading || acting} onClick={() => void runBulkAction(action)}>
                        {action.label}
                    </Button>
                ))}
                {list.returnsSelection && (
                    <Button type="button" variant="primary" icon="check" busy={loading || acting} data-noerd-list-return-selection onClick={() => returnSelection()}>
                        {__('Apply selection')}
                    </Button>
                )}
            </div>
        </div>
    )
}
