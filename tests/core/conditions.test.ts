import { describe, expect, it } from 'vitest'
import { conditionsHold } from '../../core/conditions'

/*
 | The same table is proven on the server (noerd/framework, FieldVisibilityTest):
 | both sides hide and require the same fields.
 */

const holds = (value: string | boolean | null, actual: unknown, negate = false): boolean => conditionsHold([{ path: 'field', value, negate }], { field: actual })

describe('a boolean condition', () => {
    it.each([true, 1, '1', 'true', 'yes', 2, ['a']])('holds for true while the field is filled (%j)', (actual) => {
        expect(holds(true, actual)).toBe(true)
        expect(holds(false, actual)).toBe(false)
    })

    it.each([false, 0, '0', 'false', '', null, undefined, []])('holds for false while the field is empty (%j)', (actual) => {
        expect(holds(false, actual)).toBe(true)
        expect(holds(true, actual)).toBe(false)
    })

    it('is negated by showIfNot', () => {
        expect(holds(true, '1', true)).toBe(false)
        expect(holds(true, '0', true)).toBe(true)
    })
})

describe('a text condition', () => {
    it.each([
        ['1', 1, true],
        ['1', '1', true],
        ['true', true, true],
        ['false', false, true],
        ['', null, true],
        ['2', 2.0, true],
        ['1.5', 1.5, true],
        ['1', true, false],
        ['company', 'person', false],
    ] as const)('compares %j with the field read as text (%j)', (expected, actual, result) => {
        expect(holds(expected, actual)).toBe(result)
    })
})
