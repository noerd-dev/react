import { chunkUploads } from '../../core/upload-chunks'
import { createUploader, refusalOfFile, type UploadConfig } from '../../core/uploads'
import { host } from '../../runtime/host'
import { flash } from '../../runtime/flash'
import { __ } from '../../runtime/i18n'

export { firstMessage, formatBytes, isUploadReference } from '../../core/uploads'
export type { Upload, UploadConfig } from '../../core/uploads'

const uploader = createUploader({ host, translate: (...text) => __(...text) })

export const { sendUploads, discardUpload } = uploader

/** Why a file cannot be uploaded, told before it is sent; the server checks again. */
export function refusalOf(file: { name: string; size: number }, config: Pick<UploadConfig, 'extensions' | 'maxFileSize'>): string | null {
    return refusalOfFile(file, config, __)
}

/** Uploads files batch by batch; a file the server would refuse stops them all: the person is told and the answer is null. */
export async function uploadAll(files: File[], config: UploadConfig): Promise<string[] | null> {
    for (const file of files) {
        const refusal = refusalOf(file, config)

        if (refusal) {
            flash(`${file.name}: ${refusal}`, 'error')

            return null
        }
    }

    const references: string[] = []

    for (const batch of chunkUploads(files, config.chunk.files, config.chunk.bytes)) {
        references.push(...(await sendUploads(batch, config)).map((uploaded) => uploaded.reference))
    }

    return references
}
