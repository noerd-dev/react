import { getPath } from './merge'
import type { Condition } from './types/detail'

/** The `showIf` / `showIfNot` conditions against the form values, combined with AND. */
export function conditionsHold(conditions: Condition[] | null | undefined, values: Record<string, unknown>): boolean {
    if (!conditions || conditions.length === 0) {
        return true
    }

    return conditions.every((condition) => {
        const holds = conditionHolds(condition.value, getPath(values, condition.path))

        return condition.negate ? !holds : holds
    })
}

function conditionHolds(expected: Condition['value'], actual: unknown): boolean {
    if (expected === null) {
        return !!actual
    }

    if (typeof expected === 'boolean') {
        return isFilled(actual) === expected
    }

    return String(actual ?? '') === expected
}

/** A checkbox arrives as true, 1, "1" or "true" and as false, 0, "0" or "false": the same rule as the server's. */
function isFilled(value: unknown): boolean {
    if (Array.isArray(value)) {
        return value.length > 0
    }

    return !(value === null || value === undefined || value === false || value === 0 || value === '' || value === '0' || value === 'false')
}
