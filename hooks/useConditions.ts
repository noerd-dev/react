import { conditionsHold } from '../core/conditions'
import type { Condition } from '../core/types/detail'
import { useOptionalRecordForm } from './useDetailForm'

export { conditionsHold }

export function useConditions(): (conditions: Condition[] | null | undefined) => boolean {
    const form = useOptionalRecordForm()

    return (conditions) => conditionsHold(conditions, form?.values ?? {})
}
