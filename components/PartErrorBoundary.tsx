import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
    /** What stands in for the part that failed. */
    fallback?: ReactNode
    children?: ReactNode
}

/** A part of a page (a field, a cell, an entry of the shell) that fails leaves the rest usable. */
export default class PartErrorBoundary extends Component<Props, { failed: boolean }> {
    override state = { failed: false }

    static getDerivedStateFromError(): { failed: boolean } {
        return { failed: true }
    }

    override componentDidCatch(error: unknown, info: ErrorInfo): void {
        if (typeof globalThis.reportError === 'function') {
            globalThis.reportError(error)
        }
        console.error(info.componentStack)
    }

    override render(): ReactNode {
        return this.state.failed ? (this.props.fallback ?? null) : this.props.children
    }
}
