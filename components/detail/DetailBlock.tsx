import type { ReactNode } from 'react'
import { useConditions } from '../../hooks/useConditions'
import { theme } from '../../runtime/themes'
import { cx } from '../../runtime/cx'
import DetailField from './DetailField'
import { HIGHLIGHT_CLASSES, spanClass, type BlockData } from './types'

// sm:grid-cols-{n} is written out so Tailwind sees every class.
const gridCols: Record<string, string> = {
    '1': 'sm:grid-cols-1',
    '2': 'sm:grid-cols-2',
    '3': 'sm:grid-cols-3',
    '4': 'sm:grid-cols-4',
    '5': 'sm:grid-cols-5',
    '6': 'sm:grid-cols-6',
    '7': 'sm:grid-cols-7',
    '8': 'sm:grid-cols-8',
    '9': 'sm:grid-cols-9',
    '10': 'sm:grid-cols-10',
    '11': 'sm:grid-cols-11',
    '12': 'sm:grid-cols-12',
}

const hidden = (show: boolean) => (show ? undefined : { display: 'none' })

/** The form grid of one block; nested blocks recurse. */
export default function DetailBlock({ block, blockActions }: { block: BlockData; blockActions?: ReactNode }) {
    const visible = useConditions()
    const gridClasses = theme(block.theme).gridClasses

    return (
        <div className="not-last:mb-8">
            {(block.title !== null || block.description !== null || blockActions) && (
                <div className="mb-2 flex items-start gap-4">
                    <div className="min-w-0">
                        {block.title !== null && <h3 className="text-sm font-semibold text-gray-900">{block.title}</h3>}
                        {block.description !== null && <p className="mt-1 text-sm text-gray-500">{block.description}</p>}
                    </div>
                    {blockActions && <div className="ml-auto flex shrink-0 items-center gap-2">{blockActions}</div>}
                </div>
            )}
            <div data-theme={block.theme !== 'default' ? block.theme : undefined} className={cx('grid grid-cols-1', gridClasses, gridCols[block.cols] ?? 'sm:grid-cols-12')}>
                {block.fields.map((entry) =>
                    entry.kind === 'block' ? (
                        <div key={entry.key} style={hidden(visible(entry.show))} className={spanClass(entry.span)}>
                            <DetailBlock block={entry.block} />
                        </div>
                    ) : (
                        <div
                            key={entry.key}
                            style={hidden(visible(entry.show))}
                            className={cx(spanClass(entry.span), entry.highlighted ? HIGHLIGHT_CLASSES : '')}
                            data-highlight={entry.highlighted ? '' : undefined}
                        >
                            <DetailField entry={entry} />
                        </div>
                    ),
                )}
            </div>
        </div>
    )
}
