import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ImageOffIcon, XIcon } from 'lucide-react'
import { useSurface } from '../../hooks/useSurface'
import { useLatest } from '../../runtime/host'
import { __ } from '../../runtime/i18n'
import Button from '../ui/Button'
import InputError from '../ui/InputError'
import FileChooser from './FileChooser'
import { isUploadReference, type UploadConfig } from './uploads'
import { useHoldWhileUploading, useModelCell, useUploads } from './useUploads'

export type ImageValue = string | number | null | undefined

/** An image of a form; `value` is the stored value, or the upload reference once another image was chosen. */
export default function ImageInput({
    upload,
    preview = null,
    id,
    name,
    disabled = false,
    value,
    onChange,
    ...aria
}: {
    upload: UploadConfig
    preview?: string | null
    id?: string
    name?: string
    'aria-invalid'?: 'true'
    'aria-describedby'?: string
    'aria-required'?: 'true'
    disabled?: boolean
    value?: ImageValue
    onChange?: (value: ImageValue) => void
}) {
    const config = useLatest(upload)
    const model = useModelCell<ImageValue>(value, onChange)
    const { uploading, error, add } = useUploads(model as { value: unknown }, () => config.current, { multiple: () => false, running: useHoldWhileUploading(name ?? id) })

    // The image that was just chosen is shown from the browser: it is not stored yet.
    const [local, setLocal] = useState<string | null>(null)
    const localRef = useRef<string | null>(null)

    // An image picked from the library is shown by the address the library named.
    const [picked, setPicked] = useState<{ id: string; preview: string | null } | null>(null)
    const surface = useSurface()

    function forget(): void {
        if (localRef.current) {
            URL.revokeObjectURL(localRef.current)
            localRef.current = null
            setLocal(null)
        }
    }

    function choose(): void {
        if (!upload.picker) {
            return
        }

        surface.follow(
            { url: upload.picker, modal: true },
            {
                onSelect: (row) => {
                    forget()
                    setPicked({ id: row.id, preview: (row.values.preview ?? row.values.url ?? null) as string | null })
                    model.value = /^\d+$/.test(row.id) ? Number(row.id) : row.id
                },
            },
        )
    }

    const current = model.value
    let shown: string | null = null

    if (current !== null && current !== undefined && current !== '') {
        shown = isUploadReference(current) ? local : picked && picked.id === String(current) ? picked.preview : preview
    }

    // A stored image whose file is gone (no preview, or one that does not load) is named instead of shown broken, so it can still be removed.
    const [broken, setBroken] = useState<string | null>(null)
    const hasValue = current !== null && current !== undefined && current !== ''
    const missing = hasValue && !isUploadReference(current) && (shown === null || broken === shown)

    useEffect(() => {
        if (!isUploadReference(current)) {
            forget()
        }
    }, [current])

    useEffect(() => () => forget(), [])

    async function change(event: ChangeEvent<HTMLInputElement>): Promise<void> {
        const input = event.target
        const file = input.files?.[0]
        input.value = ''

        if (!file) {
            return
        }

        const before = model.value
        await add([file])

        if (model.value !== before && isUploadReference(model.value)) {
            forget()
            localRef.current = URL.createObjectURL(file)
            setLocal(localRef.current)
        }
    }

    return (
        <div data-noerd-image-input>
            {(shown || missing) && (
                <div className="group relative mb-2 size-[9.375rem] overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
                    {missing ? (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-xs text-zinc-500" data-noerd-image-missing>
                            <ImageOffIcon className="h-6 w-6" aria-hidden="true" />
                            {__('Image not found')}
                        </div>
                    ) : (
                        <img src={shown ?? undefined} alt="" className="h-full w-full object-cover" onError={() => setBroken(shown)} />
                    )}

                    {!disabled && (
                        <button
                            type="button"
                            title={__('Remove this image')}
                            aria-label={__('Remove this image')}
                            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-red-600 shadow transition-opacity group-hover:opacity-100 hover:bg-white focus:opacity-100 [@media(hover:hover)]:opacity-0"
                            onClick={() => (model.value = null)}
                        >
                            <XIcon className="h-4 w-4" />
                        </button>
                    )}
                </div>
            )}

            {!disabled && (
                <FileChooser {...aria} id={id} accept={upload.accept ?? 'image/*'} busy={uploading.value} empty={!shown && !missing && !uploading.value} onChange={(event) => void change(event)} />
            )}

            {upload.picker && !disabled && (
                <Button variant="secondary" size="sm" type="button" icon="image" className="mt-2" data-noerd-image-picker onClick={choose}>
                    {__('Choose image from media')}
                </Button>
            )}

            {uploading.value && <p className="mt-2 text-sm text-gray-500">{__('Uploading...')}</p>}
            <InputError messages={error.value} className="mt-2" />
        </div>
    )
}
