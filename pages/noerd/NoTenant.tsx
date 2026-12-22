import { Head, router } from '@inertiajs/react'
import Button from '../../components/ui/Button'
import { __ } from '../../runtime/i18n'

/** Signed in, but a member of no tenant. */
export default function NoTenant({ logoutUrl }: { logoutUrl: string }) {
    return (
        <>
            <Head title={__('No tenant')} />

            <div className="mx-auto flex max-w-lg flex-col gap-6 p-8">
                <p className="text-sm text-gray-700">{__('You are currently not assigned to any tenant. Please contact your administrator to get access to the application.')}</p>
                <div>
                    <Button variant="secondary" onClick={() => router.post(logoutUrl)}>
                        {__('Sign Out')}
                    </Button>
                </div>
            </div>
        </>
    )
}
