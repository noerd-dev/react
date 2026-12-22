import SetupPage from '../../../components/setup/SetupPage'
import { useSetupForm } from '../../../components/setup/useSetupForm'
import Button from '../../../components/ui/Button'
import InputError from '../../../components/ui/InputError'
import { useSurface } from '../../../hooks/useSurface'
import { __ } from '../../../runtime/i18n'

/** Confirms the deletion of an account; `tenants` is null in a project with one tenant. */
export default function UserDelete({ user, tenants, urls }: { user: { name: string; loginName: string; loginLabel?: string }; tenants: string[] | null; urls: { destroy: string } }) {
    const surface = useSurface()
    const form = useSetupForm({}, surface)

    return (
        <SetupPage
            title={__('Delete Account')}
            footer={
                <>
                    <Button variant="secondary" type="button" onClick={() => surface.close()}>
                        {__('Cancel')}
                    </Button>
                    <Button variant="danger" icon="" type="button" loading={form.processing} onClick={() => void form.send('delete', urls.destroy)}>
                        {__('Delete Account')}
                    </Button>
                </>
            }
        >
            <p className="text-sm text-gray-600">{tenants === null ? __('Delete this account for good?') : __('Delete this account for good? It loses the access to every tenant.')}</p>

            <dl className="mt-4 max-w-xl divide-y divide-gray-100 rounded-sm border border-gray-200 bg-gray-50 text-sm">
                <div className="flex gap-4 px-3 py-2">
                    <dt className="w-24 shrink-0 text-gray-500">{__('Name')}</dt>
                    <dd className="min-w-0 truncate font-medium text-gray-900">{user.name}</dd>
                </div>
                <div className="flex gap-4 px-3 py-2">
                    <dt className="w-24 shrink-0 text-gray-500">{user.loginLabel ?? __('Email')}</dt>
                    <dd className="min-w-0 truncate font-medium text-gray-900">{user.loginName}</dd>
                </div>
                {tenants !== null && tenants.length > 0 && (
                    <div className="flex gap-4 px-3 py-2">
                        <dt className="w-24 shrink-0 text-gray-500">{__('Tenants')}</dt>
                        <dd className="min-w-0 font-medium text-gray-900">{tenants.join(', ')}</dd>
                    </div>
                )}
            </dl>

            <InputError messages={form.refusal} className="mt-4" />
        </SetupPage>
    )
}
