import { Link } from '@inertiajs/react'
import { CheckIcon, ChevronDownIcon, PlusIcon } from 'lucide-react'
import ActionMenu from '../components/ui/ActionMenu'
import ActionMenuItem from '../components/ui/ActionMenuItem'
import ActionMenuSeparator from '../components/ui/ActionMenuSeparator'
import Button from '../components/ui/Button'
import ChoiceMenu from '../components/ui/ChoiceMenu'
import type { PopupTrigger } from '../components/ui/lazy-popup'
import { __ } from '../runtime/i18n'
import { leaveBy } from '../runtime/leaving'
import type { ShellData } from './types'

/** The tenant switcher: a menu for a few tenants, a searchable list from `showSearch` on. */
export default function TenantSwitcher({ tenants, url }: { tenants: NonNullable<ShellData['tenants']>; url: string }) {
    function switchTo(id: number | string): void {
        if (Number(id) !== tenants.selectedId) {
            void leaveBy(url, { tenant: Number(id) })
        }
    }

    const trigger: PopupTrigger = ({ props: triggerProps }) => (
        <Button {...triggerProps} variant="pill" icon="building-complex" className="relative" title={__('Switch Tenant')}>
            <span className="max-w-[12rem] truncate max-lg:sr-only">{tenants.currentName}</span>
            <ChevronDownIcon className="ml-1 h-4 w-4 shrink-0 max-lg:hidden" aria-hidden="true" />
        </Button>
    )

    if (tenants.showSearch) {
        return (
            <ChoiceMenu
                choices={tenants.items.map((tenant) => ({ value: String(tenant.id), label: tenant.name }))}
                selected={tenants.selectedId === null ? null : String(tenants.selectedId)}
                searchLabel={__('Search tenant')}
                placeholder={__('Search')}
                align="left"
                width="w-56"
                wrapperClass="relative flex"
                onChoose={switchTo}
                trigger={trigger}
                footer={({ close }: { close: () => void }) =>
                    tenants.createUrl ? (
                        <>
                            {/* Below the searchable list: what is no tenant. */}
                            <div role="separator" className="my-1 border-t border-gray-100"></div>
                            <Link
                                href={tenants.createUrl}
                                className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm font-normal text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-hidden"
                                onClick={() => close()}
                            >
                                <PlusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                {__('New Tenant')}
                            </Link>
                        </>
                    ) : null
                }
            />
        )
    }

    return (
        <ActionMenu align="left" width="w-56" wrapperClass="relative flex" trigger={trigger}>
            {/* The menu of a few tenants. */}
            {tenants.items.map((tenant) => (
                <ActionMenuItem key={`tenant-${tenant.id}`} active={tenant.id === tenants.selectedId} onClick={() => switchTo(tenant.id)}>
                    <span className="truncate">{tenant.name}</span>
                    {tenant.id === tenants.selectedId && <CheckIcon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />}
                </ActionMenuItem>
            ))}

            {tenants.createUrl && (
                <>
                    <ActionMenuSeparator />

                    <ActionMenuItem href={tenants.createUrl} navigate>
                        <PlusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {__('New Tenant')}
                    </ActionMenuItem>
                </>
            )}
        </ActionMenu>
    )
}
