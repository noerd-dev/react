import type { ReactNode } from 'react'
import PageLayout from '../page/PageLayout'
import { useSurface } from '../../hooks/useSurface'
import { cx } from '../../runtime/cx'

/** The frame of a setup page; embedded in a tab it is the body alone. */
export default function SetupPage({ title, children, footer }: { title: string; children?: ReactNode; footer?: ReactNode }) {
    const isEmbedded = useSurface().kind === 'embed'

    return (
        <PageLayout title={title} bareEmbed footer={footer ? <div className={cx('flex w-full items-center gap-2', { 'justify-end': !isEmbedded })}>{footer}</div> : undefined}>
            {children}
        </PageLayout>
    )
}
