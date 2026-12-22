/** `auto` and an unknown width token take what the table leaves. */
const CLASSES: Record<string, string> = {
    xs: 'w-20',
    sm: 'w-28',
    md: 'w-32',
    lg: 'w-40',
    xl: 'w-64',
}

export function positionWidthClass(token: string | null | undefined): string {
    return CLASSES[token ?? ''] ?? ''
}
