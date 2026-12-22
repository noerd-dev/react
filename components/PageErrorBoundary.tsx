import { Component, type ErrorInfo, type ReactNode } from 'react'
import { __ } from '../runtime/i18n'

interface Props {
    /** Another page starts afresh. */
    resetKey: string
    children?: ReactNode
}

/** A page that fails to render shows a notice in its place; the shell and the pages beneath stay usable. */
export default class PageErrorBoundary extends Component<Props, { failedKey: string | null }> {
    override state = { failedKey: null as string | null }

    static getDerivedStateFromError(): { failedKey: string } {
        return { failedKey: '' }
    }

    override componentDidCatch(error: unknown, info: ErrorInfo): void {
        this.setState({ failedKey: this.props.resetKey })

        if (typeof globalThis.reportError === 'function') {
            globalThis.reportError(error)
        }
        console.error(info.componentStack)
    }

    override render(): ReactNode {
        const { failedKey } = this.state

        if (failedKey === '' || failedKey === this.props.resetKey) {
            return (
                <div role="alert" data-noerd-page-error className="m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {__('This page could not be shown. Reload the page or try again later.')}
                </div>
            )
        }

        return this.props.children
    }
}
