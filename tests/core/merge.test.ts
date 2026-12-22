import { describe, expect, it } from 'vitest'
import { getPath, mergeRecord, pickFields, sameInput, sameValue, setPath, withPath } from '../../core/merge'

describe('mergeRecord', () => {
    it('keeps what the person typed and adopts what the server stored elsewhere', () => {
        const baseline = { name: 'Acme', email: '', billing_address_id: null }
        const current = { name: 'Acme GmbH', email: '', billing_address_id: null }
        const stored = { name: 'Acme', email: '', billing_address_id: 7 }

        expect(mergeRecord(current, baseline, stored)).toEqual({ name: 'Acme GmbH', email: '', billing_address_id: 7 })
    })

    it('treats an emptied input and a missing value as untouched', () => {
        expect(mergeRecord({ phone: '' }, { phone: null }, { phone: '0911 123456' })).toEqual({ phone: '0911 123456' })
    })

    it('merges translatable values per language', () => {
        const merged = mergeRecord({ title: { de: 'Neu', en: 'Old' } }, { title: { de: 'Alt', en: 'Old' } }, { title: { de: 'Alt', en: 'Stored' } })

        expect(merged).toEqual({ title: { de: 'Neu', en: 'Stored' } })
    })

    it('adopts fields the form did not hold yet', () => {
        expect(mergeRecord({}, {}, { id: 3, name: 'A' })).toEqual({ id: 3, name: 'A' })
    })
})

describe('values', () => {
    it('compares arrays by content', () => {
        expect(sameValue([1, 2], [1, 2])).toBe(true)
        expect(sameValue([1, 2], [2, 1])).toBe(false)
        expect(sameValue(0, '')).toBe(false)
    })

    it('reads and writes dot paths', () => {
        const values: Record<string, any> = {}
        setPath(values, 'title.de', 'Hallo')

        expect(getPath(values, 'title.de')).toBe('Hallo')
        expect(getPath(values, 'title.en.x')).toBeUndefined()
    })

    it('writes into a row of a list and keeps the others', () => {
        const values: Record<string, any> = { positions: [{ id: 1, name: 'A' }, { id: 2 }] }
        setPath(values, 'positions.0.description', 'x')

        expect(values).toEqual({ positions: [{ id: 1, name: 'A', description: 'x' }, { id: 2 }] })
    })

    it('copies only what lies on the path of a written value', () => {
        const values = { rows: [{ id: 1 }, { id: 2 }], address: { city: 'Berlin' } }
        const written = withPath(values, 'rows.1.name', 'x') as typeof values

        expect(written).toEqual({ rows: [{ id: 1 }, { id: 2, name: 'x' }], address: { city: 'Berlin' } })
        expect(values.rows[1]).toEqual({ id: 2 })
        expect(written.rows).not.toBe(values.rows)
        expect(written.rows[0]).toBe(values.rows[0])
        expect(written.address).toBe(values.address)
        expect(withPath({}, 'title.de', 'Hallo')).toEqual({ title: { de: 'Hallo' } })
    })

    it('tells a code with a leading zero from the number', () => {
        expect(sameInput('01067', '1067')).toBe(false)
        expect(sameInput('0.50', 0.5)).toBe(true)
    })

    it('sends only the fields of the form', () => {
        expect(pickFields({ id: 1, name: 'A', title: { de: 'x', en: 'y' }, secret: 's' }, ['name', 'title.de', 'missing'])).toEqual({ name: 'A', title: { de: 'x' } })
    })
})
