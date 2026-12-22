import type { MouseEvent } from 'react'
import { useSurface, type Link } from '../../hooks/useSurface'
import Icon from '../ui/Icon'
import { cx } from '../../runtime/cx'

/** A tile of a dashboard; its figure arrives formatted. */
export default function DashboardCard({
    title = '',
    icon = null,
    image = null,
    value = null,
    accent = false,
    link = null,
}: {
    title?: string
    icon?: string | null
    image?: string | null
    value?: string | number | null
    accent?: boolean
    link?: Link | null
}) {
    const surface = useSurface()

    function open(event: MouseEvent): void {
        // A new tab is the browser's business: the anchor carries the address.
        if (!link || link.newTab) {
            return
        }

        event.preventDefault()
        surface.follow(link)
    }

    const Tag = link ? 'a' : 'div'

    return (
        <Tag
            href={link?.url}
            target={link?.newTab ? '_blank' : undefined}
            rel={link?.newTab ? 'noopener' : undefined}
            data-noerd-dashboard-card
            className={cx(
                'mt-6 mr-6 flex h-36 min-w-36 items-center justify-center rounded-lg border px-3 py-4 text-center text-sm',
                accent ? 'border-brand-primary bg-brand-primary/5' : 'border-gray-300 bg-white',
                link ? 'hover:bg-gray-50' : '',
            )}
            onClick={open}
        >
            <div className="m-auto">
                <div className="inline-block">{image ? <img alt="" src={image} className="mb-2 h-6 w-6" /> : icon ? <Icon name={icon} className="mb-2 h-6 w-6 text-gray-800" /> : null}</div>

                <div className="mx-auto max-w-30 text-gray-500">{title}</div>

                {value !== null && value !== undefined && <div className="text-2xl font-semibold whitespace-nowrap">{value}</div>}
            </div>
        </Tag>
    )
}
