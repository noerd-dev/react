import { useRef, useState } from 'react'
import { useListContext } from '../list/context'
import { useDraft } from '../../hooks/useDraft'
import type { ListCell, ListColumn, ListRow } from '../list/types'
import { isUnreadableNumber } from '../ui/text-model'
import { cx } from '../../runtime/cx'

const inputClass = 'w-full rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm hover:border-gray-300 focus:border-brand-border focus:bg-white focus:ring-0 aria-disabled:opacity-50'

/** The input of an `editable: true` cell; it is saved when it is left, Escape brings the stored value back. */
export default function CellEditor({ cell, column, row, cellId }: { cell: ListCell; column: ListColumn; row: ListRow; cellId: string }) {
    const { saveCell } = useListContext()

    const editor = column.edit!
    const stored = cell.value === null || cell.value === undefined ? '' : String(cell.value)
    const [draft, setDraft] = useDraft(stored)
    const [saving, setSaving] = useState(false)
    const savingNow = useRef(false)

    async function save(value: string | boolean): Promise<void> {
        if (savingNow.current || (typeof value === 'string' && value === stored)) {
            return
        }

        savingNow.current = true
        setSaving(true)
        const saved = await saveCell(row, column.field, value === '' ? null : value)
        savingNow.current = false
        setSaving(false)

        if (!saved) {
            setDraft(stored)
        }
    }

    const stop = (event: { stopPropagation(): void }): void => event.stopPropagation()

    return (
        <div data-noerd-cell-editor onClick={stop} onKeyDown={stop}>
            {editor.kind === 'checkbox' ? (
                <div className="flex justify-center">
                    <input
                        id={`cell-${cellId}`}
                        type="checkbox"
                        checked={!!cell.value && cell.value !== '0'}
                        aria-disabled={saving || undefined}
                        aria-label={column.label}
                        className="text-brand-primary focus:ring-brand-border h-4 w-4 cursor-pointer rounded border-gray-300"
                        onChange={(event) => void save(event.target.checked)}
                    />
                </div>
            ) : editor.kind === 'select' ? (
                <select
                    id={`cell-${cellId}`}
                    value={draft}
                    aria-disabled={saving || undefined}
                    aria-label={column.label}
                    className={inputClass}
                    onChange={(event) => {
                        if (savingNow.current) {
                            return
                        }
                        setDraft(event.target.value)
                        void save(event.target.value)
                    }}
                >
                    {!editor.required && <option value=""></option>}
                    {editor.options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    id={`cell-${cellId}`}
                    value={draft}
                    type={editor.kind}
                    step={editor.step ?? undefined}
                    readOnly={saving}
                    aria-disabled={saving || undefined}
                    aria-label={column.label}
                    className={cx(inputClass, { 'text-right': editor.kind === 'number' })}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={(event) => {
                        // "1e" reads as empty: never store that, show the stored number again.
                        if (isUnreadableNumber(event.target)) {
                            event.target.value = stored
                            setDraft(stored)
                        } else {
                            void save(String(draft))
                        }
                    }}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.currentTarget.blur()
                        } else if (event.key === 'Escape') {
                            setDraft(stored)
                        }
                    }}
                />
            )}
        </div>
    )
}
