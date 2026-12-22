import type { ImgHTMLAttributes } from 'react'
import { usePage } from '@inertiajs/react'

/** Config('noerd.appearance.logo'), shared as app.branding.logo. */
export default function ApplicationLogo(attrs: ImgHTMLAttributes<HTMLImageElement>) {
    const props = usePage<{ app?: { name?: string; branding?: { logo?: string | null } } }>().props
    const logo: string | null = props.app?.branding?.logo ?? null
    const appName: string = props.app?.name ?? ''

    return logo ? <img {...attrs} src={logo} alt={appName} /> : null
}
