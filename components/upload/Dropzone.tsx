import { useId, useState, type ChangeEvent, type DragEvent } from 'react'
import { UploadIcon } from 'lucide-react'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { useLatest } from '../../runtime/host'
import UploadList from './UploadList'
import type { UploadConfig } from './uploads'
import { useHoldWhileUploading, useModelCell, useUploads } from './useUploads'

/** A drop area that uploads files in batches and hands the form their references. */
export default function Dropzone({
    upload,
    id,
    name,
    disabled = false,
    value,
    onChange,
    ...aria
}: {
    upload: UploadConfig
    id?: string
    name?: string
    'aria-invalid'?: 'true'
    'aria-describedby'?: string
    'aria-required'?: 'true'
    disabled?: boolean
    value?: string[] | string | null
    onChange?: (value: string[] | string | null | undefined) => void
}) {
    const config = useLatest(upload)
    const model = useModelCell<unknown>(value, onChange as ((value: unknown) => void) | undefined)
    const { uploads, uploading, uploaded, total, error, multiple, add, remove, clear } = useUploads(model, () => config.current, { running: useHoldWhileUploading(name ?? id) })

    const generated = useId()
    const inputId = id ?? `dropzone-${generated}`
    const [dragging, setDragging] = useState(false)
    const batched = upload.chunk.files > 0 && total.value > upload.chunk.files

    function onDrop(event: DragEvent): void {
        event.preventDefault()
        setDragging(false)

        if (!disabled) {
            void add(Array.from(event.dataTransfer?.files ?? []))
        }
    }

    function onSelect(event: ChangeEvent<HTMLInputElement>): void {
        const input = event.target

        void add(Array.from(input.files ?? []))
        input.value = ''
    }

    return (
        <div data-noerd-dropzone className="w-full">
            <div
                className={cx(
                    'has-[input:focus-visible]:outline-brand-border relative rounded-lg border-2 border-dashed p-6 transition-all duration-200 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2',
                    dragging ? 'border-brand-primary bg-brand-primary/5' : 'border-gray-300 hover:border-gray-400',
                )}
                onDragOver={(event) => {
                    event.preventDefault()
                    setDragging(!disabled)
                }}
                onDragLeave={(event) => {
                    event.preventDefault()
                    setDragging(false)
                }}
                onDrop={onDrop}
            >
                <div className="text-center">
                    <UploadIcon className="mx-auto h-10 w-10 text-gray-400" />

                    <p className="mt-2 text-sm text-gray-600">
                        <label htmlFor={inputId} className="text-brand-primary hover:text-brand-primary/80 relative cursor-pointer rounded-md font-medium">
                            <span>{__('Select file')}</span>
                            <input {...aria} id={inputId} type="file" className="sr-only" accept={upload.accept ?? undefined} multiple={multiple.value} disabled={disabled} onChange={onSelect} />
                        </label>
                        <span className="text-gray-500"> {__('or drag & drop')}</span>
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                        {upload.extensions.length > 0 && (
                            <>
                                {__('Allowed file types:')} {upload.extensions.join(', ')}
                                <br />
                            </>
                        )}
                        {upload.maxFileSizeLabel && (
                            <>
                                {__('Max. file size:')} {upload.maxFileSizeLabel}
                            </>
                        )}
                    </p>
                </div>

                {uploading.value && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/90" role="status">
                        <p className="text-sm text-gray-600">{batched ? __('Uploading :done of :total...', { done: uploaded.value, total: total.value }) : __('Uploading...')}</p>
                    </div>
                )}
            </div>

            {error.value && (
                <div data-noerd-upload-error className="mt-2 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error.value}
                </div>
            )}

            {uploads.value.length > 0 && (
                <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="text-sm font-medium text-gray-700">
                            {__('Uploaded files')} ({uploads.value.length})
                        </div>
                        {uploads.value.length > 1 && !disabled && (
                            <button type="button" className="text-xs text-red-600 hover:text-red-500" onClick={clear}>
                                {__('Remove all')}
                            </button>
                        )}
                    </div>

                    <UploadList uploads={uploads.value} disabled={disabled} onRemove={remove} />
                </div>
            )}
        </div>
    )
}
