import { Form, Head, Link, usePage } from '@inertiajs/react'
import AuthInput from '../../../components/auth/AuthInput'
import AuthShell from '../../../components/auth/AuthShell'
import Button from '../../../components/ui/Button'
import { __ } from '../../../runtime/i18n'

export default function ForgotPassword({ title, description, loginUrl, status }: { title: string; description: string | null; loginUrl: string; status: string | null }) {
    const page = usePage()

    return (
        <>
            <Head title={title} />

            <AuthShell title={title} description={description} status={status}>
                <Form action={page.url} method="post" className="space-y-6" resetOnSuccess>
                    {({ errors, processing }) => (
                        <>
                            <AuthInput name="email" type="email" label={__('Email address')} error={errors.email} autocomplete="username" />

                            <div>
                                <Button type="submit" className="w-full justify-center" busy={processing}>
                                    {__('Email password reset link')}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <p className="mt-10 text-center text-sm/6 text-gray-500">
                    <Link href={loginUrl} className="font-semibold">
                        {__('Back to login')}
                    </Link>
                </p>
            </AuthShell>
        </>
    )
}
