/** The figure next to the text of a tab. */
export default function TabCount({ count }: { count?: string | null | undefined }) {
    if (!count) {
        return null
    }

    return (
        <span data-noerd-tab-count className="ml-1.5 rounded-full bg-gray-200 px-2 text-xs leading-5 text-gray-700">
            {count}
        </span>
    )
}
