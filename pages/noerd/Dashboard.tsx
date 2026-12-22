import NoerdDashboard from '../../components/dashboard/NoerdDashboard'
import type { DashboardData } from '../../components/dashboard/types'

/** The start page of an app that has no page of its own. */
export default function Dashboard({ dashboard }: { dashboard: DashboardData }) {
    return <NoerdDashboard dashboard={dashboard} />
}
