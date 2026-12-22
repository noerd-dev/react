import { useState } from 'react'
import { GripVerticalIcon } from 'lucide-react'
import Popover from '../ui/Popover'
import { __ } from '../../runtime/i18n'

/** The handle that moves a row: by dragging, with the arrow keys or with the entries a press opens. */
export default function RowMove({
    isFirst,
    isLast,
    onMove,
    onDragStart,
    onDragEnd,
}: {
    isFirst: boolean
    isLast: boolean
    onMove: (by: -1 | 1) => void
    onDragStart: () => void
    onDragEnd: () => void
}) {
    const [open, setOpen] = useState(false)

    function move(by: -1 | 1): void {
        setOpen(false)
        onMove(by)
    }

    const entryClass = 'block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50'

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            width="w-40"
            panelClass="py-1"
            trigger={({ props }) => (
                <button
                    type="button"
                    {...props}
                    draggable="true"
                    data-noerd-move
                    className="cursor-grab px-1 text-gray-500 hover:text-gray-700"
                    aria-label={__('Move row')}
                    title={__('Move row')}
                    onDragStart={() => {
                        setOpen(false)
                        onDragStart()
                    }}
                    onDragEnd={onDragEnd}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                            event.preventDefault()
                            event.stopPropagation()
                            onMove(event.key === 'ArrowUp' ? -1 : 1)
                        }
                    }}
                >
                    <GripVerticalIcon className="size-4" />
                </button>
            )}
        >
            <button type="button" className={entryClass} disabled={isFirst} onClick={() => move(-1)}>
                {__('Move up')}
            </button>
            <button type="button" className={entryClass} disabled={isLast} onClick={() => move(1)}>
                {__('Move down')}
            </button>
        </Popover>
    )
}
