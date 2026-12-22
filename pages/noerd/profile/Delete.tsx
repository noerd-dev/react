import { useEffect, useState, type FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import ProfileField from '../../../components/profile/ProfileField'
import ProfilePage from '../../../components/profile/ProfilePage'
import ProfileSection from '../../../components/profile/ProfileSection'
import Button from '../../../components/ui/Button'
import { useUnsaved } from '../../../hooks/useUnsaved'
import { __ } from '../../../runtime/i18n'
import { saving } from '../../../runtime/leaving'

/**
 * `loginName` is the name to type where the account has no password to ask for.
 */
export default function Delete({ loginName = null, urls }: { loginName?: string | null; urls: { destroy: string } }) {
    const [confirming, setConfirming] = useState(false)
    const form = useForm({ password: '', login_name: '' })

    useUnsaved(form.isDirty)

    useEffect(() => {
        if (confirming) {
            document.getElementById('delete_account_confirmation')?.focus()
        }
    }, [confirming])

    function cancel(): void {
        setConfirming(false)
        form.reset()
        form.clearErrors()
    }

    function destroy(event: FormEvent): void {
        event.preventDefault()
        saving(() => form.delete(urls.destroy, { preserveScroll: true, onFinish: () => form.reset() }))
    }

    return (
        <ProfilePage title={__('Delete Account')}>
            <ProfileSection
                title={__('Delete Account')}
                description={__(
                    'Once your account is deleted, all of its resources and data will be permanently deleted. Before deleting your account, please download any data or information that you wish to retain.',
                )}
            >
                {!confirming ? (
                    <div className="mt-6">
                        <Button variant="danger" icon="" type="button" onClick={() => setConfirming(true)}>
                            {__('Delete Account')}
                        </Button>
                    </div>
                ) : (
                    <form className="mt-6 space-y-6" onSubmit={destroy}>
                        <div className="text-sm font-medium text-gray-900">{__('Are you sure you want to delete your account?')}</div>

                        <p className="text-sm text-gray-600">
                            {loginName === null
                                ? __(
                                      'Once your account is deleted, all of its resources and data will be permanently deleted. Please enter your password to confirm you would like to permanently delete your account.',
                                  )
                                : __(
                                      'Once your account is deleted, all of its resources and data will be permanently deleted. Type :name to confirm you would like to permanently delete your account.',
                                      { name: loginName },
                                  )}
                        </p>

                        {loginName === null ? (
                            <ProfileField
                                id="delete_account_confirmation"
                                value={form.data.password}
                                onChange={(value) => form.setData('password', value)}
                                name="password"
                                type="password"
                                label={__('Password')}
                                error={form.errors.password}
                                autoComplete="current-password"
                            />
                        ) : (
                            <ProfileField
                                id="delete_account_confirmation"
                                value={form.data.login_name}
                                onChange={(value) => form.setData('login_name', value)}
                                name="login_name"
                                label={__('Sign-in name')}
                                error={form.errors.login_name}
                                autoComplete="off"
                            />
                        )}

                        <div className="flex items-center gap-2">
                            <Button variant="secondary" type="button" onClick={cancel}>
                                {__('Cancel')}
                            </Button>
                            <Button variant="danger" icon="" type="submit" loading={form.processing}>
                                {__('Delete Account')}
                            </Button>
                        </div>
                    </form>
                )}
            </ProfileSection>
        </ProfilePage>
    )
}
