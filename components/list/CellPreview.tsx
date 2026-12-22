import Icon from '../ui/Icon'
import { colorClasses } from '../ui/colors'
import { cx } from '../../runtime/cx'
import type { ListCell } from './types'

/** The picture of a `preview` cell, cropped from its top edge so a document shows its head. */
export default function CellPreview({ preview, large = false, className }: { preview: NonNullable<ListCell['preview']>; large?: boolean; className?: string }) {
    return preview.url ? (
        <img src={preview.url} alt="" loading="lazy" className={cx('object-cover object-top', large ? 'h-40 w-full' : 'h-8 w-8 rounded', className)} />
    ) : (
        <div className={cx('flex flex-col items-center justify-center gap-1', large ? 'h-40 w-full' : 'h-8 w-8 rounded', colorClasses(preview.color).tile, className)}>
            <Icon name={preview.icon ?? undefined} className={large ? 'h-10 w-10' : 'h-4 w-4'} />
            {large && preview.label && <span className="text-xs font-medium uppercase">{preview.label}</span>}
        </div>
    )
}
