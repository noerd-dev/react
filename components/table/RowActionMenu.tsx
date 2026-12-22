import { useEffect, useState, type ButtonHTMLAttributes } from 'react'
import ActionMenu from '../ui/ActionMenu'
import ActionMenuItem from '../ui/ActionMenuItem'
import Icon from '../ui/Icon'
import { useListContext } from '../list/context'
import type { RowAction } from '../list/types'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

/** The trigger of the menu; it tells the menu around whether it is open, so the menu stays visible meanwhile. */
function MenuTrigger({ open, triggerProps, onOpen }: { open: boolean; triggerProps: ButtonHTMLAttributes<HTMLButtonElement>; onOpen: (open: boolean) => void }) {
    useEffect(() => onOpen(open), [open, onOpen])

    return (
        <button
            type="button"
            {...triggerProps}
            className="focus:ring-brand-border inline-flex h-full w-full cursor-pointer justify-center rounded-md bg-white px-3 py-1 text-xs font-semibold text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset hover:bg-gray-50 focus:ring-2 focus:outline-hidden"
            aria-label={__('Actions')}
        >
            <svg className="my-auto text-zinc-600" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <g fill="currentColor">
                    <circle cx="8" cy="8" r="2"></circle>
                    <circle cx="2" cy="8" r="2"></circle>
                    <circle cx="14" cy="8" r="2"></circle>
                </g>
            </svg>
        </button>
    )
}

/** The kebab menu of a row; the row stops a press inside, so it never opens the record. */
export default function RowActionMenu({ actions, rowId }: { actions: RowAction[]; rowId: string }) {
    const { runRowAction } = useListContext()
    const [menuOpen, setMenuOpen] = useState(false)

    /** Run the entry once the menu has closed, so nothing it opens shows under the menu. */
    function select(action: RowAction): void {
        setTimeout(() => void runRowAction(action))
    }

    return (
        <ActionMenu
            wrapperClass={cx('relative ml-auto inline-block text-left', menuOpen ? '' : 'group-hover:opacity-100 focus-within:opacity-100 [@media(hover:hover)]:opacity-0')}
            trigger={({ open, props }) => <MenuTrigger open={open} triggerProps={props as ButtonHTMLAttributes<HTMLButtonElement>} onOpen={setMenuOpen} />}
        >
            {actions.map((action, index) => (
                <ActionMenuItem key={`row-action-${rowId}-${index}`} onClick={() => select(action)}>
                    {action.icon && <Icon name={action.icon} className="h-4 w-4 text-gray-800" />}
                    {action.label}
                </ActionMenuItem>
            ))}
        </ActionMenu>
    )
}
