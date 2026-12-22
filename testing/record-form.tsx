import type { ReactNode } from 'react'
import { getPath, withPath } from '../core/merge'
import type { CurrencyConfig } from '../core/types/detail'
import { DEFAULT_CURRENCY, RecordFormProvider, type RecordForm } from '../hooks/useDetailForm'
import { reactivity } from '../core/reactivity'

export { default as registerCore } from '../noerd-module'

/** A record form for a test that renders a single field element without a page around it; `save()` sends nothing. */
export interface TestRecordFormOptions {
    /** Validation messages per field name, as the server would answer them. */
    errors?: Record<string, string[]>
    currency?: CurrencyConfig
    /** The language translatable fields are edited in. */
    language?: string | null
    /** Why the server refused the last write. */
    refusal?: string | null
    /** Somebody else changed the record meanwhile. */
    conflict?: boolean
}

export function testRecordForm(values: Record<string, any> = {}, options: TestRecordFormOptions = {}): { form: RecordForm; wrapper: (props: { children?: ReactNode }) => ReactNode } {
    const record = reactivity.cell({ ...values })
    const relations = reactivity.cell<RecordForm['relations']>({})
    const set: RecordForm['set'] = (path, value) => {
        record.value = withPath(record.value, path, value)
    }

    const form: RecordForm = {
        get values() {
            return record.value
        },
        errors: options.errors ?? {},
        processing: false,
        failed: false,
        refusal: options.refusal ?? null,
        conflict: options.conflict ?? false,
        currency: options.currency ?? DEFAULT_CURRENCY,
        language: options.language ?? null,
        get: <T,>(path: string) => getPath(record.value, path) as T,
        set,
        dirty: () => false,
        hold: () => undefined,
        save: async () => true,
        overwrite: async () => true,
        destroy: async () => true,
        get relations() {
            return relations.value
        },
        nameRelations: (named) => void (relations.value = { ...relations.value, ...named }),
        fillFrom: async (ask) => Object.entries((await ask({ ...record.value })) ?? {}).forEach(([path, value]) => set(path, value)),
    }

    return { form, wrapper: ({ children }) => <RecordFormProvider form={form}>{children}</RecordFormProvider> }
}
