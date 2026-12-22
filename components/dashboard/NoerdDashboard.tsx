import type { ReactNode } from 'react'
import { useSurface } from '../../hooks/useSurface'
import PageLayout from '../page/PageLayout'
import Button from '../ui/Button'
import DashboardCard from './DashboardCard'
import type { DashboardData } from './types'

/** The start page of an app; the children stand above the card rows. */
export default function NoerdDashboard({ dashboard, children }: { dashboard: DashboardData; children?: ReactNode }) {
    const surface = useSurface()

    return (
        <PageLayout title={dashboard.title}>
            {children}

            {dashboard.sections.map((section, index) => (
                <section key={`section-${index}`} className="mb-12">
                    {section.title && <div className="border-b border-gray-300 pb-2 text-sm font-semibold">{section.title}</div>}

                    {section.text && <p className="mt-4 max-w-2xl text-sm text-gray-600">{section.text}</p>}

                    {section.actions.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {section.actions.map((action) => (
                                <Button key={action.label} type="button" variant={action.style} icon={action.icon ?? ''} onClick={() => surface.follow(action.link)}>
                                    {action.label}
                                </Button>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-wrap">
                        {section.cards.map((card, position) => (
                            <DashboardCard key={`card-${index}-${position}`} {...card} />
                        ))}
                    </div>
                </section>
            ))}
        </PageLayout>
    )
}
