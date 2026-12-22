import type { ChangeEvent } from 'react'
import { __ } from '../../runtime/i18n'
import InputError from '../ui/InputError'
import FileChooser from './FileChooser'
import UploadList from './UploadList'
import type { UploadConfig } from './uploads'
import { useHoldWhileUploading, useModelCell, useUploads } from './useUploads'
import { useLatest } from '../../runtime/host'

/** A file input that uploads what is chosen and hands the form the reference. */
export default function FileInput({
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
    value?: string | string[] | null
    onChange?: (value: string | string[] | null | undefined) => void
}) {
    const config = useLatest(upload)
    const model = useModelCell<unknown>(value, onChange as ((value: unknown) => void) | undefined)
    const { uploads, uploading, error, multiple, add, remove } = useUploads(model, () => config.current, { running: useHoldWhileUploading(name ?? id) })

    function change(event: ChangeEvent<HTMLInputElement>): void {
        const input = event.target

        void add(Array.from(input.files ?? []))
        // The list below names the files; the input is free for the next choice.
        input.value = ''
    }

    return (
        <div data-noerd-file-input>
            <FileChooser
                {...aria}
                id={id}
                multiple={multiple.value}
                accept={upload.accept ?? undefined}
                disabled={disabled}
                busy={uploading.value}
                empty={uploads.value.length === 0 && !uploading.value}
                onChange={change}
            />

            {uploading.value && <p className="mt-2 text-sm text-gray-500">{__('Uploading...')}</p>}

            <UploadList uploads={uploads.value} disabled={disabled} className="mt-2" onRemove={remove} />
            <InputError messages={error.value} className="mt-2" />
        </div>
    )
}
