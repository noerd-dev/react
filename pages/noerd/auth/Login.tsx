import { Form, Head, Link, usePage } from '@inertiajs/react'
import AuthInput from '../../../components/auth/AuthInput'
import AuthShell from '../../../components/auth/AuthShell'
import PartErrorBoundary from '../../../components/PartErrorBoundary'
import Button from '../../../components/ui/Button'
import InputLabel from '../../../components/ui/InputLabel'
import { __ } from '../../../runtime/i18n'
import { knownShellEntries, shell as shellEntries } from '../../../runtime/registry'

/** The login: the sign-in buttons of modules, then the sign-in name and password. */
export default function Login(props: {
    title: string
    description: string | null
    loginLabel: string
    passwordLogin: boolean
    usernameLogin: boolean
    forgotPasswordUrl: string | null
    status: string | null
    entries?: Array<{ key: string; props: Record<string, unknown> }>
}) {
    const { title, description, loginLabel, passwordLogin, usernameLogin, forgotPasswordUrl, status } = props
    const page = usePage()
    const entries = knownShellEntries(props.entries)

    return (
        <>
            <Head title={title} />

            <AuthShell title={title} description={description} status={status}>
                {entries.length > 0 && (
                    <div className="space-y-3" data-noerd-login-entries>
                        {entries.map((entry) => {
                            const Entry = shellEntries.get(entry.key)!

                            return (
                                <PartErrorBoundary key={`login-${entry.key}`}>
                                    <Entry {...entry.props} />
                                </PartErrorBoundary>
                            )
                        })}
                    </div>
                )}

                {entries.length > 0 && passwordLogin && (
                    <div className="relative my-6 flex items-center" aria-hidden="true">
                        <div className="grow border-t border-gray-200"></div>
                        <span className="mx-3 text-xs text-gray-500">{__('or')}</span>
                        <div className="grow border-t border-gray-200"></div>
                    </div>
                )}

                {passwordLogin && (
                    <Form action={page.url} method="post" className="space-y-6" resetOnError={['password']}>
                        {({ errors, processing }) => (
                            <>
                                <AuthInput name="login" type={usernameLogin ? 'text' : 'email'} label={loginLabel} error={errors.login} autocomplete="username" required autofocus />

                                <div>
                                    {/* Baseline, not centre: the label carries its spacing to the input below. */}
                                    <div className="flex items-baseline justify-between">
                                        <InputLabel htmlFor="password" value={__('Password')} />
                                        {forgotPasswordUrl && (
                                            <Link href={forgotPasswordUrl} className="text-sm/6 font-semibold">
                                                {__('Forgot password?')}
                                            </Link>
                                        )}
                                    </div>
                                    <AuthInput name="password" type="password" error={errors.password} autocomplete="current-password" required />
                                </div>

                                <div className="relative flex items-start">
                                    <div className="flex h-6 items-center">
                                        <input
                                            id="remember"
                                            name="remember"
                                            type="checkbox"
                                            value="1"
                                            className="text-brand-primary focus:ring-brand-border h-4 w-4 rounded-sm border border-gray-300"
                                        />
                                    </div>
                                    <div className="ml-3 text-sm leading-6">
                                        <label htmlFor="remember" className="font-medium text-gray-900">
                                            {__('Remember me')}
                                        </label>
                                    </div>
                                </div>

                                <div>
                                    <Button type="submit" className="w-full justify-center" loading={processing}>
                                        {__('Log in')}
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
            </AuthShell>
        </>
    )
}
