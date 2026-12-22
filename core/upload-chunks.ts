/** Split a selection into the batches one request may carry: PHP drops a request over its limits without an error the page can show. */
export function chunkUploads<T extends { size: number }>(files: T[], maxFiles: number, maxBytes: number): T[][] {
    const limit = maxFiles > 0 ? maxFiles : files.length
    const chunks: T[][] = []

    let chunk: T[] = []
    let bytes = 0

    for (const file of files) {
        const full = chunk.length >= limit
        const tooLarge = maxBytes > 0 && chunk.length > 0 && bytes + file.size > maxBytes

        if (full || tooLarge) {
            chunks.push(chunk)
            chunk = []
            bytes = 0
        }

        chunk.push(file)
        bytes += file.size
    }

    if (chunk.length > 0) {
        chunks.push(chunk)
    }

    return chunks
}

export interface UploadQueueState {
    uploading: boolean
    uploadedCount: number
    totalCount: number
    error: string
}

export interface UploadQueueOptions<T extends { size: number }> {
    maxFiles: number
    maxBytes: number
    /** Resolves when the batch arrived, rejects with the message to show (or '') otherwise. */
    send: (batch: T[]) => Promise<void>
    onChange?: (state: UploadQueueState) => void
}

/** The upload queue of one dropzone; a failing batch ends the run and discards the rest. */
export function createUploadQueue<T extends { size: number }>({ maxFiles, maxBytes, send, onChange = () => {} }: UploadQueueOptions<T>) {
    const pending: T[] = []
    const state: UploadQueueState = { uploading: false, uploadedCount: 0, totalCount: 0, error: '' }
    let running: Promise<void> = Promise.resolve()

    const emit = (): void => onChange({ ...state })

    async function run(): Promise<void> {
        state.uploading = true
        emit()

        try {
            while (pending.length > 0) {
                const selection = pending.splice(0, pending.length)

                for (const batch of chunkUploads(selection, maxFiles, maxBytes)) {
                    await send(batch)
                    state.uploadedCount += batch.length
                    emit()
                }
            }
        } catch (reason) {
            pending.length = 0
            state.error = typeof reason === 'string' ? reason : ''
        } finally {
            state.uploading = false
            state.uploadedCount = 0
            state.totalCount = 0
            emit()
        }
    }

    return {
        /** Settles once everything queued so far is done. */
        add(files: Iterable<T> | ArrayLike<T> | null | undefined): Promise<void> {
            const selection = Array.from(files ?? [])

            if (selection.length === 0) {
                return running
            }

            if (!state.uploading) {
                state.error = ''
                state.uploadedCount = 0
                state.totalCount = 0
            }

            pending.push(...selection)
            state.totalCount += selection.length

            if (state.uploading) {
                emit()

                return running
            }

            running = run()

            return running
        },
        state: (): UploadQueueState => ({ ...state }),
    }
}
