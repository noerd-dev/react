import type { Link } from '../surface'

export interface DashboardCardData {
    title: string
    icon: string | null
    image: string | null
    value: string | null
    accent: boolean
    link: Link | null
}

export interface DashboardAction {
    label: string
    icon: string | null
    style: 'primary' | 'secondary'
    link: Link
}

export interface DashboardSectionData {
    title: string
    text: string | null
    actions: DashboardAction[]
    cards: DashboardCardData[]
}

export interface DashboardData {
    /** `right`: its modal is a panel at the right edge (`modalPosition:` of the YAML). */
    modalPosition?: 'center' | 'right'
    title: string
    sections: DashboardSectionData[]
}
