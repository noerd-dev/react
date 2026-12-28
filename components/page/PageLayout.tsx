import { createElement, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { Head } from '@inertiajs/react'
import ModalTitle from '../detail/ModalTitle'
import { useModalContext } from '../../modal/context'
import { useSurface } from '../../hooks/useSurface'
import { cx } from '../../runtime/cx'

export interface PageLayoutProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    title: string
    /** A form submits with Enter; every other page is a plain element. */
    as?: 'div' | 'form'
    /** `fill`: as high as the screen with a scrolling body, in a modal at most; `full`: in a modal too; `auto`: as high as its content. */
    height?: 'fill' | 'full' | 'auto'
    bodyClass?: string
    /** Embedded: without the title row. */
    bareEmbed?: boolean
    hasFooter?: boolean
    /** Replaces the title row. */
    header?: ReactNode
    /** Buttons at the right of the title row. */
    tools?: ReactNode
    footer?: ReactNode
    children?: ReactNode
    /** The root element (`data-noerd-page`). */
    ref?: Ref<HTMLElement | null>
}

/** The frame every page stands in: title row, scrolling body and footer, as a page, a modal or embedded. */
export default function PageLayout({
    title,
    as = 'div',
    height = 'auto',
    bodyClass = 'px-6 pt-6 pb-8',
    bareEmbed = false,
    hasFooter = true,
    header,
    tools,
    footer,
    children,
    ref,
    className,
    ...attributes
}: PageLayoutProps) {
    const surface = useSurface()
    const modalContext = useModalContext()
    const isEmbedded = surface.kind === 'embed'
    const isModal = surface.kind === 'modal' && !!modalContext

    let rootClass: string
    if (isEmbedded) {
        rootClass = bareEmbed ? '' : 'flex flex-col -mx-(--noerd-page-inset)'
    } else if (isModal && modalContext) {
        rootClass =
            height === 'auto'
                ? 'flex flex-col -m-6 -mt-12 max-h-[calc(100dvh-7rem)]'
                : 'flex flex-col -m-6 -mt-12 max-h-[calc(100dvh-4rem)] transition-[min-height,max-height] duration-200 ease-out ' +
                  (modalContext.isRight
                      ? 'sm:min-h-[100dvh] sm:max-h-[100dvh]'
                      : modalContext.modalFullscreen
                        ? 'sm:min-h-[100dvh] sm:max-h-[100dvh]'
                        : height === 'full'
                          ? 'sm:min-h-[calc(100dvh-7rem)] sm:max-h-[calc(100dvh-7rem)]'
                          : 'sm:min-h-0 sm:max-h-[calc(100dvh-7rem)]')
    } else {
        rootClass =
            height !== 'auto'
                ? 'flex flex-col h-[calc(100dvh_-_2.9375rem_-_var(--banner-height,0px)_-_var(--impersonation-banner-height,0px)_-_var(--environment-banner-height,0px))]'
                : 'flex flex-col'
    }

    const showsHeader = !(isEmbedded && bareEmbed)
    // relative: the body clips the absolute texts for screen readers in it, which would lengthen the document otherwise.
    const bodyClasses = isEmbedded && bareEmbed ? '' : cx(bodyClass, '[--noerd-page-inset:1.5rem]', { 'relative min-h-0 flex-1 overflow-y-auto': !isEmbedded && (isModal || height !== 'auto') })
    const footerClass = isEmbedded && bareEmbed ? 'mt-6 flex w-full' : 'z-50 flex w-full border-t border-gray-300 px-8 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]'
    const showsFooter = footer !== undefined && footer !== null && footer !== false && hasFooter

    return (
        <>
            {surface.kind === 'page' && <Head title={title} />}

            {createElement(
                as,
                { ...attributes, ref, 'data-noerd-page': '', className: cx(rootClass, className) || undefined },
                showsHeader && (header ?? <ModalTitle actions={tools}>{title}</ModalTitle>),
                <div className={bodyClasses || undefined}>{children}</div>,
                showsFooter && (
                    <div data-noerd-footer="" className={footerClass}>
                        {footer}
                    </div>
                ),
            )}
        </>
    )
}
