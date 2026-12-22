import { Form, Head } from '@inertiajs/react'
import AuthInput from '../../../components/auth/AuthInput'
import AuthShell from '../../../components/auth/AuthShell'
import Button from '../../../components/ui/Button'
import { __ } from '../../../runtime/i18n'

export default function ResetPassword({ title, description, token, email, updateUrl }: { title: string; description: string | null; token: string; email: string; updateUrl: string }) {
    return (
        <>
            <Head title={title} />

            <AuthShell title={title} description={description}>
                <Form action={updateUrl} method="post" className="space-y-6" resetOnError={['password', 'password_confirmation']}>
                    {({ errors, processing }) => (
                        <>
                            <input type="hidden" name="token" value={token} />
                            <AuthInput name="email" type="email" label={__('Email address')} value={email} error={errors.email} autocomplete="username" />
                            <AuthInput name="password" type="password" label={__('Password')} error={errors.password} autocomplete="new-password" />
                            <AuthInput name="password_confirmation" type="password" label={__('Confirm password')} error={errors.password_confirmation} autocomplete="new-password" />

                            <div>
                                <Button type="submit" className="w-full justify-center" busy={processing}>
                                    {__('Reset password')}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </AuthShell>
        </>
    )
}
