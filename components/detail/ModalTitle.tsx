import type { ReactNode } from 'react'
import { useModalContext } from '../../modal'
import { usePageChrome } from '../../hooks/usePageChrome'
import { useSurface } from '../../hooks/useSurface'
import { cx } from '../../runtime/cx'
import PageHeading from '../ui/PageHeading'
import Title from '../ui/Title'

/** The header row; inside a modal the title names the dialog. */
export default function ModalTitle({ row = false, actions, children }: { row?: boolean; actions?: ReactNode; children?: ReactNode }) {
    const modal = useModalContext()
    const page = usePageChrome()
    const surface = useSurface()

    // Only the outermost page of a modal takes the modal chrome.
    const isModal = !!modal?.isModal && !page?.isNestedPage && surface.kind !== 'embed'

    return (
        <div className={cx('border-b border-gray-300 px-6 py-6', { 'lg:flex': !row })}>
            <Title row={row}>
                <PageHeading id={isModal ? modal?.modalTitleId : undefined}>{children}</PageHeading>
                {actions && <div className={cx('ml-auto flex shrink-0 items-center gap-4', isModal ? modal?.modalControlsClass : '')}>{actions}</div>}
            </Title>
        </div>
    )
}
