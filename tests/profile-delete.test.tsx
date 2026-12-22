import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import Delete from '../pages/noerd/profile/Delete'
import { hasUnsaved } from '../runtime/leaving'

vi.mock('../components/profile/ProfilePage', () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }))

/*
 | Deleting one's own account asks for the password, or for the sign-in name
 | where the account has no password to ask for.
 */

afterEach(() => cleanup())

function confirmation(loginName?: string | null): HTMLElement {
    render(<Delete loginName={loginName} urls={{ destroy: '/zz' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }))

    return document.getElementById('delete_account_confirmation') as HTMLElement
}

describe('the confirmation', () => {
    it.each([null, undefined])('asks for the password (%s)', (loginName) => {
        const input = confirmation(loginName)

        expect(input).toHaveProperty('type', 'password')
        expect(input).toHaveProperty('name', 'password')
        expect(document.activeElement).toBe(input)
    })

    it('asks for the sign-in name and shows which one', () => {
        const input = confirmation('ada@example.com')

        expect(input).toHaveProperty('name', 'login_name')
        expect(input).toHaveProperty('type', 'text')
        expect(screen.getByText(/Type ada@example\.com to confirm/)).toBeTruthy()
        expect(document.querySelector('input[type="password"]')).toBeNull()
    })
})

describe('the typed confirmation', () => {
    it('is input that is not saved: leaving the page asks first', () => {
        const input = confirmation()
        expect(hasUnsaved()).toBe(false)

        fireEvent.input(input, { target: { value: 'secret' } })

        expect(hasUnsaved()).toBe(true)
    })
})
