import { LockIcon } from 'lucide-react'
import { __ } from '../../runtime/i18n'

/** Shown in place of a read-restricted list or detail. */
export default function ObjectAccessDenied() {
    return (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
            <LockIcon className="h-10 w-10 text-gray-400" />
            <p className="mt-4 text-sm font-medium text-gray-700">{__('You do not have permission to view this area.')}</p>
            <p className="mt-1 text-sm text-gray-500">{__('Please contact your administrator to request access.')}</p>
        </div>
    )
}
