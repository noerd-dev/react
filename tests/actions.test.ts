import { describe, expect, it } from 'vitest'
import { refusalText } from '../runtime/actions'

describe('what a refused action says', () => {
    it('prefers the first validation error', () => {
        expect(refusalText({ message: 'The given data was invalid.', errors: { ids: ['Pick at least one row.'] } }, 422)).toBe('Pick at least one row.')
    })

    it('falls back to the message of the answer', () => {
        expect(refusalText({ message: '1/2 — The default language cannot be deleted.' }, 422)).toBe('1/2 — The default language cannot be deleted.')
    })

    it('names a missing permission when the answer says nothing', () => {
        expect(refusalText({}, 403)).toBe('This action is unauthorized.')
        expect(refusalText({}, 500)).toBe('The action could not be completed.')
    })
})
