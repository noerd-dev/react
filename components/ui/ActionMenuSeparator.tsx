import { useActionMenuParts } from './context'

/** Divider between groups of action menu entries. */
export default function ActionMenuSeparator() {
    const { MenuSeparator } = useActionMenuParts()

    return <MenuSeparator className="my-1 border-t border-gray-100" />
}
