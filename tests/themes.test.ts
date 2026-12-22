import { describe, expect, it } from 'vitest'
import { fieldCandidates } from '../components/detail/fieldResolver'
import { conditionsHold } from '../hooks/useConditions'
import { parseThemeConfig, theme } from '../runtime/themes'

describe('themes', () => {
    it('reads the flat theme.yml', () => {
        expect(parseThemeConfig("gridClasses: 'pt-2 gap-2'\nnumbersRows: true\n# a comment\ncontrolSize: sm\n")).toEqual({ gridClasses: 'pt-2 gap-2', numbersRows: true, controlSize: 'sm' })
    })

    it('knows the shipped themes and falls back to the default one', () => {
        expect(theme('compact').name).toBe('compact')
        expect(theme('no-such-theme').name).toBe('default')
        expect(theme(null).name).toBe('default')
        expect(theme('numbered').buttonClasses).toContain('rounded-none')
    })
})

describe('field elements', () => {
    const entry = { module: 'noerd', theme: 'compact', element: 'input-select', type: 'select' }

    it('looks in the theme, the default theme, the module, then the YAML type', () => {
        expect(fieldCandidates(entry)).toEqual(['noerd::themes.compact.input-select', 'noerd::themes.default.input-select', 'noerd::input-select', 'select'])
        expect(fieldCandidates({ ...entry, module: 'sales', element: 'address-card' })[2]).toBe('sales::address-card')
    })
})

describe('conditions', () => {
    const values = { type: 'company', vat: '', address: { country: 'DE' } }

    it('holds without conditions', () => {
        expect(conditionsHold(null, values)).toBe(true)
        expect(conditionsHold([], values)).toBe(true)
    })

    it('compares a value, a truthy field and their negation', () => {
        expect(conditionsHold([{ path: 'type', value: 'company', negate: false }], values)).toBe(true)
        expect(conditionsHold([{ path: 'type', value: 'person', negate: false }], values)).toBe(false)
        expect(conditionsHold([{ path: 'vat', value: null, negate: false }], values)).toBe(false)
        expect(conditionsHold([{ path: 'vat', value: null, negate: true }], values)).toBe(true)
        expect(
            conditionsHold(
                [
                    { path: 'address.country', value: 'DE', negate: false },
                    { path: 'type', value: 'person', negate: true },
                ],
                values,
            ),
        ).toBe(true)
    })
})
