import type { ReactNode } from 'react'
import Box from '../ui/Box'

export default function ProfileSection({ title, description = null, children }: { title: string; description?: string | null; children?: ReactNode }) {
    return (
        <Box>
            <section className="max-w-xl">
                <header>
                    <div className="text-lg font-medium text-gray-900">{title}</div>
                    {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
                </header>

                {children}
            </section>
        </Box>
    )
}
