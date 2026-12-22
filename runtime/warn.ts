const told = new Set<string>()

/** Tell a developer once about a mistake in a registration; a production build stays silent. */
export function warn(message: string): void {
    if (import.meta.env?.DEV && !told.has(message)) {
        told.add(message)
        console.warn(`noerd: ${message}`)
    }
}
