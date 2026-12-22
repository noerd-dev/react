import { PaperclipIcon, XIcon } from 'lucide-react'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { formatBytes, type Upload } from './uploads'

/** The files of an upload field that wait for the save, each with a way to take it out again. */
export default function UploadList({ uploads, disabled, className, onRemove }: { uploads: Upload[]; disabled?: boolean; className?: string; onRemove?: (reference: string) => void }) {
    if (uploads.length === 0) {
        return null
    }

    return (
        <ul data-noerd-upload-list className={cx('divide-y divide-gray-200 rounded-lg border border-gray-200', className)}>
            {uploads.map((upload) => (
                <li key={upload.reference} className="flex items-center justify-between px-4 py-2 hover:bg-gray-50">
                    <div className="flex min-w-0 flex-1 items-center">
                        <PaperclipIcon className="mr-3 h-5 w-5 shrink-0 text-gray-400" />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">{upload.name}</p>
                            <p className="text-xs text-gray-500">{formatBytes(upload.size)}</p>
                        </div>
                    </div>

                    {!disabled && (
                        <button
                            type="button"
                            aria-label={__('Remove file')}
                            title={__('Remove file')}
                            className="ml-4 shrink-0 text-red-600 hover:text-red-500"
                            onClick={() => onRemove?.(upload.reference)}
                        >
                            <XIcon className="h-5 w-5" />
                        </button>
                    )}
                </li>
            ))}
        </ul>
    )
}
