import { useRelationField } from '../../../hooks/useRelationField'
import type { FieldProps } from '../../../components/detail/types'

export default function RelationField(props: FieldProps) {
    const { state, label } = useRelationField(props)

    return (
        <div className="flex gap-2 text-sm">
            <div className="w-28 shrink-0 truncate text-gray-500" title={label}>
                {label}
            </div>
            <div className="min-w-0 truncate text-gray-900">{state.displayTitle}</div>
        </div>
    )
}
