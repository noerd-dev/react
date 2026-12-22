import { __ } from '../../../runtime/i18n'
import type { FieldConfig } from '../../../components/detail/types'
import type { MediaFileData } from '../default/media-file'

export default function MediaFile({ field, extra }: { field: FieldConfig; extra?: Record<string, unknown> }) {
    const file = (extra?.file as MediaFileData | null | undefined) ?? null

    return (
        <div className="flex gap-2 text-sm">
            <div className="w-28 shrink-0 truncate text-gray-500" title={__(field.label ?? '')}>
                {__(field.label ?? '')}
            </div>
            <div className="min-w-0 truncate text-gray-900">{file?.name ?? ''}</div>
        </div>
    )
}
