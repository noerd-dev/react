import type { ReactNode } from 'react'
import FlashMessages from '../../shell/FlashMessages'

/** The layout of the pages a guest sees. */
export default function AuthLayout({ children }: { children?: ReactNode }) {
    return (
        <div className="min-h-screen bg-white">
            <FlashMessages />
            {children}
        </div>
    )
}
