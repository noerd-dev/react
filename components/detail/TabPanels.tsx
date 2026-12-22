import type { ReactNode } from 'react'

/** All panels share one grid cell, so the height equals the tallest panel. */
export default function TabPanels({ children }: { children?: ReactNode }) {
    return <div className="grid min-h-0 grid-rows-1 not-last:mb-8 not-last:shrink-0 [&>*]:col-start-1 [&>*]:row-start-1">{children}</div>
}
