import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render as renderElement, screen, waitFor } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'
import DeleteSaveBar from '../components/detail/DeleteSaveBar'
import ConfirmDialog from '../modal/components/ConfirmDialog'
import type { PageChrome } from '../components/detail/types'

/*
 | The save button of a form is named "Save" unless the YAML names it
 | (`saveLabel:`, e.g. "Send" in a dialog that sends a mail).
 */

afterEach(() => cleanup())

function render(page: Partial<PageChrome>) {
    const { wrapper } = testRecordForm({})
    const { container } = renderElement(<DeleteSaveBar page={{ shortcuts: {}, canSave: true, canDelete: false, deleteLabel: null, deleteMessage: '', ...page } as PageChrome} />, {
        wrapper,
    })

    return Array.from(container.querySelectorAll('button'))
}

describe('the save button', () => {
    it('is named Save by default', () => {
        expect(render({}).at(-1)?.textContent?.trim()).toBe('Save')
    })

    it('takes the label the YAML names', () => {
        expect(render({ saveLabel: 'Send' }).at(-1)?.textContent?.trim()).toBe('Send')
    })

    it('takes the first variant whose condition holds, else the fallback', () => {
        const variants = {
            saveLabel: 'Publish',
            saveLabels: [
                { label: 'Save', show: [{ path: 'is_published', value: null, negate: false }] },
                { label: 'Publish', show: null },
            ],
        }
        const label = (values: Record<string, unknown>) => {
            const { wrapper } = testRecordForm(values)
            const { container } = renderElement(<DeleteSaveBar page={{ shortcuts: {}, canSave: true, canDelete: false, deleteLabel: null, deleteMessage: '', ...variants } as PageChrome} />, {
                wrapper,
            })
            const text = Array.from(container.querySelectorAll('button')).at(-1)?.textContent?.trim()
            cleanup()

            return text
        }

        expect(label({ is_published: true })).toBe('Save')
        expect(label({ is_published: false })).toBe('Publish')
    })
})

describe('a record somebody else changed', () => {
    it('is saved anyway only after the question', async () => {
        const { form, wrapper } = testRecordForm({}, { refusal: 'Changed in the meantime.', conflict: true })
        const overwrite = vi.spyOn(form, 'overwrite')
        renderElement(
            <>
                <DeleteSaveBar page={{ shortcuts: {}, canSave: true, canDelete: false, deleteLabel: null, deleteMessage: '' } as PageChrome} />
                <ConfirmDialog />
            </>,
            { wrapper },
        )

        fireEvent.click(screen.getByRole('button', { name: 'Save anyway' }))
        await screen.findByRole('alertdialog')
        expect(overwrite).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))
        await waitFor(() => expect(overwrite).toHaveBeenCalledTimes(1))
    })

    it('is not offered without a conflict', () => {
        expect(render({}).map((button) => button.textContent?.trim())).not.toContain('Save anyway')
    })
})

describe('the delete button', () => {
    it('asks the question of the form before it deletes', async () => {
        const { form, wrapper } = testRecordForm({})
        const destroy = vi.spyOn(form, 'destroy')
        renderElement(
            <>
                <DeleteSaveBar page={{ shortcuts: {}, canSave: false, canDelete: true, deleteLabel: null, deleteMessage: 'Also gone on every device?' } as PageChrome} />
                <ConfirmDialog />
            </>,
            { wrapper },
        )

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
        const question = await screen.findByRole('alertdialog')
        expect(question.textContent).toContain('Also gone on every device?')
        expect(document.activeElement?.textContent).toBe('Cancel')
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(destroy).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }))
        await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1))
    })
})
