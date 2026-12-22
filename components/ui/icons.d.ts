/** Served by the Vite plugin (`vite-icons.js`). */
declare module 'virtual:noerd-icons' {
    import type { LucideIconData } from 'lucide-react'

    export function load(name: string): Promise<{ default: LucideIconData | null }>
}
