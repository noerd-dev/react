import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render as renderElement } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'
import TenantAccess from '../fields/themes/default/tenant-access'

/*
 | themes/default/tenant-access: the memberships of an account. With several
 | tenants a row per tenant — a checkbox for the access and its profile. A
 | project with one tenant (`single`) shows no tenant at all: the account
 | belongs to it, the field sets the profile.
 */

const profileOptions = [
    { value: 'USER', label: 'User' },
    { value: 'ADMIN', label: 'Admin' },
]

afterEach(() => cleanup())

async function render(single: boolean, memberships: Record<number, { has_access: boolean; profile: string }>, options = profileOptions) {
    const { form, wrapper } = testRecordForm({ memberships })
    const field = { name: 'memberships', label: single ? 'Profile' : 'Access to the following tenants:', tenants: [{ id: 7, name: 'Acme' }], profileOptions: options, single }
    let view!: ReturnType<typeof renderElement>
    await act(async () => {
        view = renderElement(<TenantAccess field={field} />, { wrapper })
    })

    return { form, view }
}

describe('tenant-access', () => {
    it('offers a checkbox and the profile per tenant while there are several', async () => {
        const { view } = await render(false, { 7: { has_access: false, profile: 'USER' } })

        expect(view.container.textContent).toContain('Acme')
        expect(view.container.querySelector('[role="checkbox"]')).not.toBeNull()
        expect(view.container.querySelectorAll('select')).toHaveLength(1)
    })

    it('shows only the profile in a project with one tenant and keeps the access', async () => {
        const { form, view } = await render(true, { 7: { has_access: true, profile: 'USER' } })

        expect(view.container.textContent).not.toContain('Acme')
        expect(view.container.textContent).toContain('Profile')
        expect(view.container.querySelector('[role="checkbox"]')).toBeNull()

        await act(async () => {
            fireEvent.change(view.container.querySelector('select')!, { target: { value: 'ADMIN' } })
        })

        expect(form.get('memberships.7')).toEqual({ has_access: true, profile: 'ADMIN' })
    })

    it('gives an account without access one only by choosing a profile', async () => {
        const { form, view } = await render(true, { 7: { has_access: false, profile: '' } }, [{ value: '', label: 'No access' }, ...profileOptions])
        const select = view.container.querySelector('select')!

        expect(select.value).toBe('')
        expect(form.get('memberships.7')).toEqual({ has_access: false, profile: '' })

        await act(async () => {
            fireEvent.change(select, { target: { value: 'USER' } })
        })
        expect(form.get('memberships.7')).toEqual({ has_access: true, profile: 'USER' })

        await act(async () => {
            fireEvent.change(select, { target: { value: '' } })
        })
        expect(form.get('memberships.7')).toEqual({ has_access: false, profile: '' })
    })
})
