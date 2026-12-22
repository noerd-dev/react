import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import ProfileField from '../../../components/profile/ProfileField'
import ProfilePage from '../../../components/profile/ProfilePage'
import ProfileSection from '../../../components/profile/ProfileSection'
import Button from '../../../components/ui/Button'
import InputLabel from '../../../components/ui/InputLabel'
import TextInput from '../../../components/ui/TextInput'
import { useUnsaved } from '../../../hooks/useUnsaved'
import { __ } from '../../../runtime/i18n'
import { saving } from '../../../runtime/leaving'

export default function Account({
    profile,
    passwordLogin,
    emailLocked = null,
    pendingAddress = null,
    urls,
}: {
    profile: { name: string; email: string; username: string | null; emailRequired: boolean }
    passwordLogin: boolean
    /** Why the address cannot be changed here; null while it can. */
    emailLocked?: string | null
    /** The new address a confirmation link was sent to. */
    pendingAddress?: string | null
    urls: { update: string; password: string }
}) {
    const account = useForm({ name: profile.name, email: profile.email, current_password: '' })

    /** A new sign-in address is confirmed with the current password while the account has one. */
    const confirmsAddress = passwordLogin && account.data.email.trim().toLowerCase() !== profile.email.trim().toLowerCase()
    const password = useForm({ current_password: '', password: '', password_confirmation: '' })

    useUnsaved(account.isDirty || password.isDirty)

    function saveAccount(event: FormEvent): void {
        event.preventDefault()
        saving(() =>
            account.put(urls.update, {
                preserveScroll: true,
                // A new address counts only once its link was opened: the form goes back to the one in use.
                onSuccess: (page) => {
                    const saved = (page.props as unknown as { profile: { name: string; email: string } }).profile
                    const values = { name: saved.name, email: saved.email, current_password: '' }
                    account.setDefaults(values)
                    account.setData(values)
                },
                onFinish: () => account.reset('current_password'),
            }),
        )
    }

    function savePassword(event: FormEvent): void {
        event.preventDefault()
        // A password never stays in the form: neither after it was set nor after it was refused.
        saving(() => password.put(urls.password, { preserveScroll: true, onFinish: () => password.reset() }))
    }

    return (
        <ProfilePage title={__('Profile and Password')}>
            <ProfileSection title={__('Profile Information')} description={__("Update your account's profile information and email address.")}>
                <form className="mt-6 space-y-6" onSubmit={saveAccount}>
                    <ProfileField
                        value={account.data.name}
                        onChange={(value) => account.setData('name', value)}
                        name="name"
                        label={__('Name')}
                        error={account.errors.name}
                        required
                        autoComplete="name"
                    />

                    {profile.username !== null && (
                        <div>
                            <InputLabel htmlFor="username" value={__('Username')} />
                            <TextInput id="username" name="username" type="text" className="mt-1 block w-full" readOnly disabled value={profile.username} />
                        </div>
                    )}

                    <div>
                        <ProfileField
                            value={account.data.email}
                            onChange={(value) => account.setData('email', value)}
                            name="email"
                            type="email"
                            label={__('Email')}
                            error={account.errors.email}
                            required={profile.emailRequired}
                            autoComplete="email"
                            readOnly={emailLocked !== null}
                            disabled={emailLocked !== null}
                            aria-describedby={emailLocked !== null ? 'email_locked' : undefined}
                        />

                        {emailLocked !== null && (
                            <p id="email_locked" className="mt-2 text-sm text-gray-600">
                                {emailLocked}
                            </p>
                        )}

                        {pendingAddress && (
                            <p role="status" className="mt-2 text-sm font-medium text-green-600">
                                {__('We sent a link to :address. Your email address changes once you open it.', { address: pendingAddress })}
                            </p>
                        )}
                    </div>

                    {confirmsAddress && (
                        <ProfileField
                            id="update_account_current_password"
                            value={account.data.current_password}
                            onChange={(value) => account.setData('current_password', value)}
                            name="current_password"
                            type="password"
                            label={__('Current Password')}
                            error={account.errors.current_password}
                            autoComplete="current-password"
                        />
                    )}

                    <Button type="submit" loading={account.processing}>
                        {__('Save')}
                    </Button>
                </form>
            </ProfileSection>

            {passwordLogin && (
                <ProfileSection title={__('Update Password')} description={__('Ensure your account is using a long, random password to stay secure.')}>
                    <form className="mt-6 space-y-6" onSubmit={savePassword}>
                        <ProfileField
                            id="update_password_current_password"
                            value={password.data.current_password}
                            onChange={(value) => password.setData('current_password', value)}
                            name="current_password"
                            type="password"
                            label={__('Current Password')}
                            error={password.errors.current_password}
                            autoComplete="current-password"
                        />
                        <ProfileField
                            id="update_password_password"
                            value={password.data.password}
                            onChange={(value) => password.setData('password', value)}
                            name="password"
                            type="password"
                            label={__('New Password')}
                            error={password.errors.password}
                            autoComplete="new-password"
                        />
                        <ProfileField
                            id="update_password_password_confirmation"
                            value={password.data.password_confirmation}
                            onChange={(value) => password.setData('password_confirmation', value)}
                            name="password_confirmation"
                            type="password"
                            label={__('Confirm password')}
                            error={password.errors.password_confirmation}
                            autoComplete="new-password"
                        />

                        <Button type="submit" loading={password.processing}>
                            {__('Save')}
                        </Button>
                    </form>
                </ProfileSection>
            )}
        </ProfilePage>
    )
}
