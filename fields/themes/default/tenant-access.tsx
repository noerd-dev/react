import { useField } from '../../../hooks/useDetailForm'
import { cx } from '../../../runtime/cx'
import Checkbox from '../../../components/ui/Checkbox'
import InputError from '../../../components/ui/InputError'
import SelectInput from '../../../components/ui/SelectInput'
import type { FieldConfig } from '../../../components/detail/types'

interface Membership {
    has_access: boolean
    profile: string
}

/** The tenants an account belongs to, as `{ tenantId: { has_access, profile } }`; with one tenant only the profile shows. */
export default function TenantAccess(props: {
    field: FieldConfig & { tenants?: Array<{ id: number; name: string }>; profileOptions?: Array<{ value: string; label: string }>; single?: boolean }
    extra?: Record<string, unknown>
}) {
    const { form, model, setModel, name, label, readonly, errors } = useField(props)
    const memberships = (model ?? {}) as Record<number, Membership | undefined>
    const tenants = props.field.tenants ?? []
    const profiles = props.field.profileOptions ?? []
    const single = props.field.single === true

    function membership(id: number): Membership {
        return memberships[id] ?? { has_access: false, profile: profiles[0]?.value ?? '' }
    }

    function change(id: number, patch: Partial<Membership>): void {
        setModel({ ...memberships, [id]: { ...membership(id), ...patch } })
    }

    // The server names the tenant a message belongs to (`memberships.3.profile`) or none of them (`access`).
    const rowErrors = (id: number): string[] => [...(form.errors[`${name}.${id}.profile`] ?? []), ...(form.errors[`${name}.${id}.has_access`] ?? [])]
    const allErrors = [...errors, ...(form.errors.access ?? [])]

    if (single) {
        return (
            <div data-noerd-tenant-access className="pt-4">
                <fieldset className="max-w-xs" disabled={readonly}>
                    {tenants.map((tenant) => (
                        <div key={tenant.id}>
                            <div className="pb-2 text-sm">{label}</div>
                            <SelectInput
                                value={membership(tenant.id).profile}
                                aria-label={label}
                                className="mt-0 w-48!"
                                onChange={(value: unknown) => change(tenant.id, { has_access: String(value) !== '', profile: String(value) })}
                            >
                                {profiles.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </SelectInput>
                            <InputError messages={rowErrors(tenant.id)} className="mt-1" />
                        </div>
                    ))}
                </fieldset>

                <InputError messages={allErrors} className="mt-2" />
            </div>
        )
    }

    return (
        <div data-noerd-tenant-access className="pt-4">
            <div className="pb-4 text-sm">{label}</div>

            <fieldset className="max-w-2xl pl-2" disabled={readonly}>
                {tenants.map((tenant) => (
                    <div key={tenant.id} className="py-1">
                        <div className="relative flex items-start">
                            <div className="my-auto flex h-6 items-center">
                                <Checkbox value={membership(tenant.id).has_access} name={`tenant-${tenant.id}`} onChange={(value: unknown) => change(tenant.id, { has_access: !!value })}>
                                    {tenant.name}
                                </Checkbox>
                            </div>

                            <div className="ml-auto">
                                <SelectInput
                                    value={membership(tenant.id).profile}
                                    aria-label={tenant.name}
                                    className={cx('mt-0 w-48!', { 'opacity-50': !membership(tenant.id).has_access })}
                                    onChange={(value: unknown) => change(tenant.id, { profile: String(value) })}
                                >
                                    {profiles.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </SelectInput>
                            </div>
                        </div>
                        <InputError messages={rowErrors(tenant.id)} className="mt-1" />
                    </div>
                ))}
            </fieldset>

            <InputError messages={allErrors} className="mt-2" />
        </div>
    )
}
