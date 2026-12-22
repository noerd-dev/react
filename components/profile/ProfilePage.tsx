import type { ReactNode } from 'react'
import PageLayout from '../page/PageLayout'

export default function ProfilePage({ title, children }: { title: string; children?: ReactNode }) {
    return <PageLayout title={title}>{children}</PageLayout>
}
