import { useState } from 'react'
import type { Cell } from '../../core/reactivity'
import { createUploader } from '../../core/uploads'
import { useOptionalRecordForm } from '../../hooks/useDetailForm'
import { host, useCore, useLatest, usePropCell } from '../../runtime/host'
import { __ } from '../../runtime/i18n'

const { createUploads } = createUploader({ host, translate: (...text) => __(...text) })

/** `value` + `onChange` of a component as the cell the core writes: it follows the prop, a write is handed on. */
export function useModelCell<T>(value: T, onChange: ((value: T) => void) | undefined): Cell<T> {
    const cell = usePropCell(value)
    const change = useLatest(onChange)
    const [model] = useState<Cell<T>>(() => ({
        get value(): T {
            return cell.value
        },
        set value(next: T) {
            cell.value = next
            change.current?.(next)
        },
    }))

    return model
}

/** The uploads of one field; `model` is a reference, or a list of them when the field takes several files. */
export function useUploads(...field: Parameters<typeof createUploads>): ReturnType<typeof createUploads> {
    return useCore(() => createUploads(...field))
}

/** The form around the field `name` waits for a file that is on its way. */
export function useHoldWhileUploading(name?: string): (running: boolean) => void {
    const form = useOptionalRecordForm()

    return (running) => form?.hold(name ?? '', running ? __('A file is still being uploaded.') : null)
}
