import { afterEach, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import FileInput from '../components/upload/FileInput'
import ImageInput from '../components/upload/ImageInput'
import type { UploadConfig } from '../components/upload/uploads'
import { setTranslations } from '../runtime/i18n'

/* The browser words the button of a file input in its own language: both inputs draw a button of theirs over it. */

const upload: UploadConfig = {
    url: '/noerd/uploads',
    kind: 'file',
    multiple: false,
    accept: '.pdf',
    extensions: ['pdf'],
    maxFileSize: 1024,
    maxFileSizeLabel: '1 KB',
    chunk: { files: 20, bytes: 0 },
    picker: null,
}

afterEach(() => {
    cleanup()
    setTranslations({})
})

it.each([
    ['file', FileInput],
    ['image', ImageInput],
] as const)('words the button of a %s input in the language of the application', (_, Input) => {
    setTranslations({ 'Choose file': 'Datei wählen', 'No file chosen': 'Keine Datei gewählt' })
    const { container } = render(<Input upload={upload} id="contract" value={null} />)
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!

    expect(container.textContent).toBe('Datei wählenKeine Datei gewählt')
    expect(input.id).toBe('contract')
    expect(input.accept).toBe('.pdf')
    expect(input.classList).toContain('opacity-0')
})

it('asks for several files and says nothing of a missing one beside a stored image', () => {
    const several = render(<FileInput upload={{ ...upload, multiple: true }} value={[]} />)
    expect(several.container.textContent).toContain('Choose files')
    cleanup()

    const image = render(<ImageInput upload={upload} value={3} preview="/storage/old.jpg" />)
    expect(image.container.textContent).toBe('Choose file')
})
