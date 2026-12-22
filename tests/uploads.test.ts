import { describe, expect, it, vi } from 'vitest'
import { chunkUploads, createUploadQueue } from '../core/upload-chunks'
import { firstMessage, formatBytes, isUploadReference, refusalOf, uploadAll, type UploadConfig } from '../components/upload/uploads'
import { host } from '../runtime/host'

/**
 * An upload must never hand PHP a request it refuses — more files than
 * `max_file_uploads` or more bytes than `post_max_size` — because such a
 * request fails without an error the page can show.
 */
const files = (count: number, size = 1) => Array.from({ length: count }, (_, i) => ({ name: `file-${i}.txt`, size }))
const sizes = (chunks: unknown[][]) => chunks.map((chunk) => chunk.length)

describe('chunkUploads', () => {
    it('splits by the file limit and keeps the remainder', () => {
        expect(sizes(chunkUploads(files(40), 20, 0))).toEqual([20, 20])
        expect(sizes(chunkUploads(files(41), 20, 0))).toEqual([20, 20, 1])
        expect(sizes(chunkUploads(files(15), 20, 0))).toEqual([15])
        expect(chunkUploads([], 20, 0)).toEqual([])
    })

    it('splits by the byte limit and isolates an oversized file', () => {
        expect(sizes(chunkUploads(files(10, 30), 20, 100))).toEqual([3, 3, 3, 1])
        expect(sizes(chunkUploads([{ size: 500 }, { size: 1 }], 20, 100))).toEqual([1, 1])
    })

    it('produces no empty chunks for an unknown limit and keeps the order', () => {
        expect(sizes(chunkUploads(files(5), 0, 0))).toEqual([5])
        expect(
            chunkUploads(files(25), 20, 0)
                .flat()
                .map((file) => file.name),
        ).toEqual(files(25).map((file) => file.name))
    })
})

describe('createUploadQueue', () => {
    it('queues a selection added during an upload', async () => {
        const sent: string[][] = []
        let release: () => void = () => {}
        const queue = createUploadQueue<{ name: string; size: number }>({
            maxFiles: 2,
            maxBytes: 0,
            send: (batch) => {
                sent.push(batch.map((file) => file.name))
                return sent.length === 1 ? new Promise<void>((resolve) => (release = resolve)) : Promise.resolve()
            },
        })

        const first = queue.add(files(2))
        expect(queue.state().uploading).toBe(true)

        const second = queue.add([{ name: 'late.txt', size: 1 }])
        expect(queue.state().totalCount).toBe(3)

        release()
        await Promise.all([first, second])

        expect(sent).toEqual([['file-0.txt', 'file-1.txt'], ['late.txt']])
        expect(queue.state().uploading).toBe(false)
    })

    it('unlocks after a failure and reports its message', async () => {
        const queue = createUploadQueue({ maxFiles: 1, maxBytes: 0, send: () => Promise.reject('Upload failed') })
        await queue.add(files(3))

        expect(queue.state().uploading).toBe(false)
        expect(queue.state().error).toBe('Upload failed')
    })
})

describe('upload helpers', () => {
    it('knows the reference of an upload from a stored value', () => {
        expect(isUploadReference('noerd-upload:abc')).toBe(true)
        expect(isUploadReference('/storage/uploads/a.png')).toBe(false)
        expect(isUploadReference(12)).toBe(false)
    })

    it('refuses a file by extension and by size before it is sent', () => {
        const config = { extensions: ['pdf', 'csv'], maxFileSize: 2048 }

        expect(refusalOf({ name: 'a.PDF', size: 10 }, config)).toBeNull()
        expect(refusalOf({ name: 'a.exe', size: 10 }, config)).toContain('pdf, csv')
        expect(refusalOf({ name: 'a.csv', size: 4096 }, config)).toContain('2')
        expect(refusalOf({ name: 'anything', size: 10 }, { extensions: [], maxFileSize: 0 })).toBeNull()
    })

    it('reads the first validation message of a refused request', () => {
        expect(firstMessage('{"errors":{"files.0":["Too large"]}}')).toBe('Too large')
        expect(firstMessage({ errors: { files: ['Required'] } })).toBe('Required')
        expect(firstMessage('<html>')).toBeNull()
        expect(firstMessage(null)).toBeNull()
    })

    it('formats a size', () => {
        expect(formatBytes(512)).toBe('512 B')
        expect(formatBytes(1536)).toBe('1.5 KB')
        expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB')
    })
})

describe('uploadAll', () => {
    it('keeps every request within the size and the number of files the server takes', async () => {
        const sent: string[][] = []
        const request = vi.spyOn(host, 'request').mockImplementation(async ({ data }) => {
            const names = (data as FormData).getAll('files[]').map((file) => (file as File).name)
            sent.push(names)

            return { status: 200, data: JSON.stringify({ uploads: names.map((name) => ({ reference: `noerd-upload:${name}` })) }) }
        })
        const file = (name: string, size: number) => new File([new Uint8Array(size)], name)
        const config = { url: '/uploads', kind: 'file', extensions: [], maxFileSize: 0, chunk: { files: 2, bytes: 100 } } as unknown as UploadConfig

        const references = await uploadAll([file('a', 60), file('b', 60), file('c', 10), file('d', 10)], config)

        expect(sent).toEqual([['a'], ['b', 'c'], ['d']])
        expect(references).toEqual(['a', 'b', 'c', 'd'].map((name) => `noerd-upload:${name}`))
        request.mockRestore()
    })
})
