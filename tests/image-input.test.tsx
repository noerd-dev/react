import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import ImageInput from '../components/upload/ImageInput'
import type { UploadConfig } from '../components/upload/uploads'
import { SurfaceProvider, type Surface } from '../hooks/useSurface'

/*
 | An image field with a media library offers to choose a stored image: the
 | library opens above the form, and what it answers becomes the value (the
 | media id) and the preview. Without a library, or read-only, there is no
 | such button.
 */

const config = (picker: string | null): UploadConfig => ({
    url: '/noerd/uploads',
    kind: 'image',
    multiple: false,
    accept: '.jpg,.png',
    extensions: ['jpg', 'png'],
    maxFileSize: 1024,
    maxFileSizeLabel: '1 KB',
    chunk: { files: 20, bytes: 0 },
    picker,
})

afterEach(cleanup)

function renderInput(picker: string | null, props: { disabled?: boolean } = {}) {
    const follow = vi.fn()
    const changes: unknown[] = []

    function Host() {
        const [value, setValue] = useState<string | number | null | undefined>(3)

        return (
            <ImageInput
                upload={config(picker)}
                value={value}
                preview="/storage/old.jpg"
                onChange={(next) => {
                    changes.push(next)
                    setValue(next)
                }}
                {...props}
            />
        )
    }

    const { container } = render(
        <SurfaceProvider surface={{ kind: 'page', follow } as unknown as Surface}>
            <Host />
        </SurfaceProvider>,
    )

    return { container, follow, changes }
}

describe('ImageInput with a media library', () => {
    it('opens the library and takes the chosen image as id and preview', async () => {
        const { container, follow, changes } = renderInput('/media/picker?kind=image')

        fireEvent.click(container.querySelector('[data-noerd-image-picker]')!)

        expect(follow).toHaveBeenCalledTimes(1)
        const [link, options] = follow.mock.calls[0]
        expect(link).toEqual({ url: '/media/picker?kind=image', modal: true })

        await act(async () => {
            options.onSelect({ id: '42', values: { name: 'logo.png', preview: '/storage/logo.png', url: '/storage/logo.png' } })
        })

        expect(changes.at(-1)).toBe(42)
        expect(container.querySelector('img')!.getAttribute('src')).toBe('/storage/logo.png')
    })

    it('offers no library without one and none while read-only', () => {
        expect(renderInput(null).container.querySelector('[data-noerd-image-picker]')).toBeNull()
        cleanup()
        expect(renderInput('/media/picker', { disabled: true }).container.querySelector('[data-noerd-image-picker]')).toBeNull()
    })
})

describe('ImageInput with a stored image whose file is gone', () => {
    function renderStored(preview: string | null) {
        const changes: unknown[] = []

        function Host() {
            const [value, setValue] = useState<string | number | null | undefined>(4)

            return (
                <ImageInput
                    upload={config(null)}
                    value={value}
                    preview={preview}
                    onChange={(next) => {
                        changes.push(next)
                        setValue(next)
                    }}
                />
            )
        }

        const { container } = render(
            <SurfaceProvider surface={{ kind: 'page', follow: vi.fn() } as unknown as Surface}>
                <Host />
            </SurfaceProvider>,
        )

        return { container, changes }
    }

    it('names the missing image instead of a broken one and lets it be removed', () => {
        const { container, changes } = renderStored(null)

        expect(container.querySelector('[data-noerd-image-missing]')).not.toBeNull()
        expect(container.querySelector('img')).toBeNull()

        fireEvent.click(container.querySelector('button[aria-label="Remove this image"]')!)

        expect(changes).toEqual([null])
        expect(container.querySelector('[data-noerd-image-missing]')).toBeNull()
    })

    it('names the image once its preview does not load', () => {
        const { container } = renderStored('/storage/gone.jpg')

        fireEvent.error(container.querySelector('img')!)

        expect(container.querySelector('[data-noerd-image-missing]')).not.toBeNull()
    })
})
