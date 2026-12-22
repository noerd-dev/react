import { __ } from '../../../runtime/i18n'
import Icon from '../../ui/Icon'
import { useBesideTabIndex } from '../../ui/context'

/** The mailto: or tel: link next to an email or phone input. */
export default function ContactLink({ kind, value, linkClass }: { kind: 'email' | 'phone'; value: unknown; linkClass: string }) {
    const tabIndex = useBesideTabIndex()
    const text = String(value ?? '').trim()
    const href = kind === 'email' ? `mailto:${text}` : `tel:${text.startsWith('+') ? '+' : ''}${String(value ?? '').replace(/\D/g, '')}`

    return (
        <a style={text !== '' ? undefined : { display: 'none' }} href={href} tabIndex={tabIndex} className={linkClass} title={kind === 'email' ? __('Send email') : __('Call')}>
            <Icon name={kind === 'email' ? 'mail' : 'phone'} className="h-4 w-4" />
        </a>
    )
}
