import { Suspense, type ReactNode } from 'react'
import { __ } from '../../runtime/i18n'
import PartErrorBoundary from '../PartErrorBoundary'
import PartLoading from '../PartLoading'
import { FieldContext } from '../ui/context'
import { useFieldId } from '../../hooks/useDetailForm'
import type { FieldRowProps } from './rows'
import { resolveFieldComponent, resolveFieldRow } from './fieldResolver'
import type { FieldEntry } from './types'

/** What is drawn from a file of its own: nothing while it loads, a message when it fails. */
function Part({ children }: { children: ReactNode }) {
    return (
        <PartErrorBoundary
            fallback={
                <p role="alert" data-noerd-field-failed="" className="py-2 text-sm text-red-700">
                    {__('This field could not be shown. Reload the page or try again later.')}
                </p>
            }
        >
            <Suspense fallback={<PartLoading />}>{children}</Suspense>
        </PartErrorBoundary>
    )
}

/** One field cell; an element its theme does not draw renders inside the row of the theme. */
export default function DetailField({ entry }: { entry: FieldEntry }) {
    const Component = resolveFieldComponent(entry)
    const Row = resolveFieldRow(entry)
    const row: FieldRowProps = {
        id: useFieldId(entry.name ?? ''),
        label: __(entry.field.label ?? ''),
        required: !!entry.field.required,
        helpText: entry.field.helpText ?? null,
        number: entry.field.number,
        labelTop: true,
    }
    const unlabelledField = { ...entry.field, label: '', helpText: null }

    const element = (field: FieldEntry['field']) =>
        Component ? (
            <Part>
                <Component field={field} extra={entry.extra} />
            </Part>
        ) : (
            <p role="alert" data-noerd-field-unknown={`${entry.module}::${entry.element}`} className="py-2 text-sm text-red-700">
                {__('The field ":name" cannot be shown: the element ":element" is unknown.', {
                    name: __(entry.field.label ?? '') || (entry.name ?? entry.type),
                    element: `${entry.module}::${entry.element}`,
                })}
            </p>
        )

    return (
        <FieldContext.Provider value={entry.context}>
            {Row ? (
                <Part>
                    <Row row={row}>{(labelled: boolean) => element(labelled ? entry.field : unlabelledField)}</Row>
                </Part>
            ) : (
                element(entry.field)
            )}
        </FieldContext.Provider>
    )
}
