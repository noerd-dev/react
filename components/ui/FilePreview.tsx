import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'

export interface PreviewFile {
    url: string
    name: string
    kind: 'pdf' | 'image' | 'file'
    thumbnailUrl?: string | null
}

function extension(name: string): string {
    const dot = name.lastIndexOf('.')

    return dot > 0 ? name.slice(dot + 1) : ''
}

/** A file beside a form: a PDF in the viewer of the browser, an image inline, anything else as a link. */
export default function FilePreview({ file, className }: { file: PreviewFile; className?: string }) {
    return (
        <figure className={cx('flex h-full shrink-0 flex-col', className)}>
            <figcaption className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-1.5 text-xs">
                <span className="truncate text-gray-700" title={file.name}>
                    {file.name}
                </span>
                <a href={file.url} target="_blank" rel="noopener" className="text-brand-primary shrink-0 hover:underline">
                    {__('Open in new tab')}
                </a>
            </figcaption>

            {file.kind === 'pdf' ? (
                <iframe src={`${file.url}#toolbar=0&navpanes=0&view=FitH`} title={file.name} className="min-h-0 w-full flex-1 bg-white" />
            ) : file.kind === 'image' ? (
                <div className="min-h-0 flex-1 overflow-y-auto bg-white">
                    <img src={file.url} alt={file.name} className="w-full object-contain" />
                </div>
            ) : (
                <a href={file.url} target="_blank" rel="noopener" className="flex min-h-0 flex-1 items-center justify-center">
                    {file.thumbnailUrl ? (
                        <img src={file.thumbnailUrl} alt={file.name} className="max-h-full object-contain" />
                    ) : (
                        <span className="text-sm text-gray-500 uppercase">{extension(file.name) || __('File')}</span>
                    )}
                </a>
            )}
        </figure>
    )
}
