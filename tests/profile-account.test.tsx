import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import Account from '../pages/noerd/profile/Account'

vi.mock('../components/profile/ProfilePage', () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }))

/*
 | The address belongs to the sign-in: locked where another service signs the
 | person in, else changed by a link sent to the new one.
 */

afterEach(() => cleanup())

function address(props: { emailLocked?: string | null; pendingAddress?: string | null }): HTMLInputElement {
    render(<Account profile={{ name: 'Ada', email: 'ada@example.com', username: null, emailRequired: true }} passwordLogin={!props.emailLocked} urls={{ update: '/zz', password: '/zz' }} {...props} />)

    return document.getElementById('email') as HTMLInputElement
}

describe('the e-mail address', () => {
    it('can be changed', () => {
        expect(address({}).disabled).toBe(false)
        expect(screen.queryByRole('status')).toBeNull()
    })

    it('is locked with the reason', () => {
        const input = address({ emailLocked: 'Only a super admin can change it.' })

        expect(input.disabled).toBe(true)
        expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Only a super admin can change it.')
    })

    it('says where the link to a new one went', () => {
        expect(address({ pendingAddress: 'ada.king@example.com' }).value).toBe('ada@example.com')
        expect(screen.getByRole('status').textContent).toContain('ada.king@example.com')
    })
})
