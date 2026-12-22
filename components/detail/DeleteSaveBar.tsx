import { useState } from 'react'
import { useConditions } from '../../hooks/useConditions'
import { useRecordForm } from '../../hooks/useDetailForm'
import { ask } from '../../runtime/confirm'
import { __ } from '../../runtime/i18n'
import Button from '../ui/Button'
import ErrorIndicator from '../ui/ErrorIndicator'
import type { PageChrome } from './types'

const shown = (show: boolean) => (show ? undefined : { display: 'none' })

/** The footer buttons of a record's form, no Tab stop while a shortcut does the same; delete asks the question of the form, without one in place. */
export default function DeleteSaveBar({ page }: { page: PageChrome }) {
    const form = useRecordForm()
    const visible = useConditions()
    const [confirming, setConfirming] = useState(false)

    const saveVisible = page.canSave
    const deleteVisible = page.canDelete
    const label = page.deleteLabel ?? __('Delete')
    const saveLabel = page.saveLabels?.find((variant) => variant.show !== null && visible(variant.show))?.label ?? page.saveLabel ?? __('Save')

    const overwriteQuestion = __('Save your changes anyway? In the fields you changed, your values replace those of the other person.')

    async function overwrite(): Promise<void> {
        if (await ask(overwriteQuestion, { destructive: true })) {
            await form.overwrite()
        }
    }

    async function remove(): Promise<void> {
        if (!page.deleteMessage) {
            setConfirming(true)
        } else if (await ask(page.deleteMessage, { destructive: true })) {
            await form.destroy()
        }
    }

    return (
        <div className="ml-auto">
            <div className="ml-auto flex gap-2">
                <ErrorIndicator className="mt-2 mr-2" />

                {form.refusal && (
                    <p className="mt-2 mr-2 text-sm font-medium text-red-700" role="alert" data-noerd-refused>
                        {form.refusal}
                    </p>
                )}

                <Button key="delete-confirm" style={shown(confirming)} variant="danger" loading={form.processing} onClick={() => void form.destroy()}>
                    {label}
                </Button>

                <Button style={shown(confirming)} variant="ghost" onClick={() => setConfirming(false)}>
                    {__('Cancel')}
                </Button>

                {deleteVisible && (
                    <Button
                        key="delete-open"
                        style={shown(!confirming)}
                        variant="danger"
                        loading={!!page.deleteMessage && form.processing}
                        tabIndex={page.shortcuts.delete ? -1 : undefined}
                        onClick={() => void remove()}
                    >
                        {label}
                    </Button>
                )}

                {saveVisible && form.conflict && (
                    <Button key="save-anyway" type="button" variant="secondary" loading={form.processing} onClick={() => void overwrite()}>
                        {__('Save anyway')}
                    </Button>
                )}

                {saveVisible && (
                    <Button type="button" icon="circle-check" loading={form.processing} tabIndex={page.shortcuts.save ? -1 : undefined} onClick={() => void form.save()}>
                        {saveLabel}
                    </Button>
                )}
            </div>
        </div>
    )
}
