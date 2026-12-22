import type { Host, Translate } from './host'
import { reactivity, type Cell } from './reactivity'
import { createUploadQueue } from './upload-chunks'

/** What the server tells an upload field (`UploadField` of noerd/framework). */
export interface UploadConfig {
    /** Where the files go. */
    url: string
    kind: 'image' | 'file'
    multiple: boolean
    /** The `accept` of the file dialog, null = any. */
    accept: string | null
    extensions: string[]
    /** Bytes one file may have (0 = the server sets none), and the same as a text. */
    maxFileSize: number
    maxFileSizeLabel: string | null
    /** What one request may carry. */
    chunk: { files: number; bytes: number }
    /** An image field: the media library to choose a stored image from, null without one. */
    picker?: string | null
}

/** A file the server keeps until the form is saved. */
export interface Upload {
    reference: string
    name: string
    size: number
    mime: string | null
}

const PREFIX = 'noerd-upload:'

export function isUploadReference(value: unknown): value is string {
    return typeof value === 'string' && value.startsWith(PREFIX)
}

/** `1536` → `1.5 KB`. */
export function formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB']
    let value = Math.max(0, bytes)
    let unit = 0

    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024
        unit++
    }

    return `${unit === 0 ? value : Math.round(value * 10) / 10} ${units[unit]}`
}

/** The first validation message of a refused request (`{errors: {'files.0': ['…']}}`), if any. */
export function firstMessage(body: unknown): string | null {
    let parsed = body

    if (typeof body === 'string') {
        try {
            parsed = JSON.parse(body)
        } catch {
            return null
        }
    }

    const errors = (parsed as { errors?: Record<string, unknown> } | null)?.errors

    for (const messages of Object.values(errors ?? {})) {
        if (Array.isArray(messages) && typeof messages[0] === 'string') {
            return messages[0]
        }
    }

    return null
}

/** Why a file cannot be uploaded, told before it is sent; the server checks again. */
export function refusalOfFile(file: { name: string; size: number }, config: Pick<UploadConfig, 'extensions' | 'maxFileSize'>, translate: Translate): string | null {
    const extension = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : ''

    if (config.extensions.length > 0 && !config.extensions.includes(extension)) {
        return translate('The file must be one of the following formats: :values', { values: config.extensions.join(', ') })
    }

    if (config.maxFileSize > 0 && file.size > config.maxFileSize) {
        return translate('The file may not be larger than :max KB', { max: Math.floor(config.maxFileSize / 1024) })
    }

    return null
}

function referencesOf(value: unknown): string[] {
    return (Array.isArray(value) ? value : [value]).filter((entry): entry is string => typeof entry === 'string' && entry !== '')
}

export interface UploadServices {
    host: Host
    translate: Translate
}

export function createUploader({ host, translate }: UploadServices) {
    /** Send one batch (multipart `files[]`) and answer what the server kept. */
    async function sendUploads(files: File[], config: Pick<UploadConfig, 'url' | 'kind'>): Promise<Upload[]> {
        const body = new FormData()
        body.append('kind', config.kind)
        files.forEach((file) => body.append('files[]', file))

        // Inertia's client: the same XSRF handling as every visit.
        const response = await host.request({ method: 'post', url: config.url, data: body, headers: { Accept: 'application/json' } })

        return ((JSON.parse(String(response.data)) as { uploads?: Upload[] }).uploads ?? []) as Upload[]
    }

    /** Tell the server a file was taken out of the form again. Its answer does not matter: what stays behind expires. */
    function discardUpload(reference: string, config: Pick<UploadConfig, 'url'>): void {
        if (!isUploadReference(reference)) {
            return
        }

        void host.request({ method: 'delete', url: `${config.url}/${reference.slice(PREFIX.length)}`, headers: { Accept: 'application/json' } }).catch(() => undefined)
    }

    /** The uploads of one field; `model` is a reference, or a list of them when the field takes several files. */
    function createUploads(model: Cell<unknown>, config: () => UploadConfig | null | undefined, options: { multiple?: () => boolean; running?: (running: boolean) => void } = {}) {
        const uploads = reactivity.cell<Upload[]>([])
        const uploading = reactivity.cell(false)
        const uploaded = reactivity.cell(0)
        const total = reactivity.cell(0)
        const error = reactivity.cell('')
        const multiple = reactivity.derived(() => options.multiple?.() ?? !!config()?.multiple)

        function write(): void {
            const references = uploads.value.map((upload) => upload.reference)
            model.value = multiple.value ? references : (references[references.length - 1] ?? null)
        }

        // The form was saved or reset: what it no longer names is not shown either.
        reactivity.watch(
            () => model.value,
            (value) => {
                const references = referencesOf(value)
                uploads.value = uploads.value.filter((upload) => references.includes(upload.reference))
            },
        )

        const queue = createUploadQueue<File>({
            maxFiles: config()?.chunk.files ?? 0,
            maxBytes: config()?.chunk.bytes ?? 0,
            send: async (batch) => {
                const current = config()

                if (!current) {
                    throw translate('The upload failed. Please try again, or select fewer or smaller files.')
                }

                try {
                    const kept = await sendUploads(batch, current)

                    if (!multiple.value) {
                        uploads.value.forEach((upload) => discardUpload(upload.reference, current))
                        uploads.value = []
                    }

                    uploads.value = [...uploads.value, ...kept]
                    write()
                } catch (failure) {
                    throw firstMessage((failure as { response?: { data?: unknown } }).response?.data) ?? translate('The upload failed. Please try again, or select fewer or smaller files.')
                }
            },
            onChange: (state) => {
                if (uploading.value !== state.uploading) {
                    options.running?.(state.uploading)
                }
                uploading.value = state.uploading
                uploaded.value = state.uploadedCount
                total.value = state.totalCount
                if (state.error !== '' || state.uploading) {
                    error.value = state.error
                }
            },
        })

        /** Upload a selection; a field for one file takes the first. */
        function add(files: Iterable<File> | ArrayLike<File> | null | undefined): Promise<void> {
            const current = config()
            const selection = Array.from(files ?? []).slice(0, multiple.value ? undefined : 1)

            if (!current || selection.length === 0) {
                return Promise.resolve()
            }

            const refusal = selection.map((file) => refusalOfFile(file, current, translate)).find((message) => message !== null)

            if (refusal) {
                error.value = refusal

                return Promise.resolve()
            }

            error.value = ''

            return queue.add(selection)
        }

        function remove(reference: string): void {
            const current = config()

            uploads.value = uploads.value.filter((upload) => upload.reference !== reference)
            write()

            if (current) {
                discardUpload(reference, current)
            }
        }

        function clear(): void {
            const current = config()

            if (current) {
                uploads.value.forEach((upload) => discardUpload(upload.reference, current))
            }

            uploads.value = []
            write()
        }

        return { uploads, uploading, uploaded, total, error, multiple, add, remove, clear }
    }

    return { sendUploads, discardUpload, createUploads }
}
