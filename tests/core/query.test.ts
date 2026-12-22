import { describe, expect, it } from 'vitest'
import { withQuery, withoutGroup } from '../../core/query'

describe('withQuery', () => {
    it('changes a parameter and keeps the others', () => {
        expect(withQuery('/customers?search=acme&page=3', { page: null, sort: 'name' })).toBe('/customers?search=acme&sort=name')
    })

    it('removes an emptied parameter', () => {
        expect(withQuery('/customers?search=acme', { search: '' })).toBe('/customers')
    })

    it('writes column filters as a group', () => {
        const url = withQuery('/customers?cf%5Bname%5D=a', { cf: { name: null, city: 'Berlin' } })

        expect(new URL(url, 'http://x').searchParams.get('cf[city]')).toBe('Berlin')
        expect(new URL(url, 'http://x').searchParams.has('cf[name]')).toBe(false)
    })

    it('keeps a group entry chosen empty, so a dropdown does not fall back to its default', () => {
        const url = withQuery('/invoices?filter%5Bstatus%5D=open', { filter: { status: '' } })

        expect(new URL(url, 'http://x').searchParams.has('filter[status]')).toBe(true)
        expect(new URL(url, 'http://x').searchParams.get('filter[status]')).toBe('')
    })

    it('keeps the scope of an embedded list', () => {
        expect(withQuery('/customer/addresses?customer_id=4', { page: 2 })).toBe('/customer/addresses?customer_id=4&page=2')
    })
})

describe('withoutGroup', () => {
    it('drops every column filter', () => {
        expect(withoutGroup('/customers?cf%5Bname%5D=a&cf%5Bcity%5D=b&search=x', 'cf')).toBe('/customers?search=x')
    })
})
