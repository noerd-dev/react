import ProfilePage from '../../../components/profile/ProfilePage'
import ProfileSection from '../../../components/profile/ProfileSection'
import Icon from '../../../components/ui/Icon'
import { __ } from '../../../runtime/i18n'

export default function Tenants({ tenants }: { tenants: Array<{ id: number; name: string; profile: string }> }) {
    return (
        <ProfilePage title={__('Tenant Access')}>
            <ProfileSection title={__('Tenant Access')} description={__('Overview of your current access rights to tenants and assigned profiles.')}>
                <div className="mt-6">
                    <div className="pb-4 font-medium text-gray-700">{__('Access to the following tenants:')}</div>

                    {tenants.length > 0 ? (
                        <ul className="space-y-3 pl-2">
                            {tenants.map((tenant) => (
                                <li key={tenant.id} className="flex max-w-2xl items-center rounded-lg border bg-gray-50 px-4 py-2">
                                    <Icon name="circle-check" className="h-5 w-5 text-green-500" />
                                    <span className="ml-3 text-sm font-medium text-gray-900">{tenant.name}</span>
                                    <span className="bg-brand-primary/10 text-brand-primary ml-auto inline-flex items-center rounded-full px-3 py-1 text-sm font-medium">{tenant.profile}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="rounded-lg bg-gray-50 p-4 pl-2 text-sm text-gray-500">{__('You currently have no access to tenants.')}</div>
                    )}
                </div>
            </ProfileSection>
        </ProfilePage>
    )
}
