export type ColorName = 'green' | 'yellow' | 'orange' | 'red' | 'blue' | 'purple' | 'gray'

interface ColorClasses {
    badge: string
    /** A colored text of a list cell and its icon. */
    text: string
    icon: string
    /** An icon in front of a tinted area, e.g. the type of a file. */
    tile: string
}

const COLORS: Record<ColorName, ColorClasses> = {
    green: { badge: 'bg-green-100 text-green-800', text: 'bg-green-100 text-green-700 hover:bg-green-200', icon: 'text-green-600', tile: 'bg-green-50 text-green-700' },
    yellow: { badge: 'bg-yellow-100 text-yellow-800', text: 'bg-amber-100 text-amber-700 hover:bg-amber-200', icon: 'text-amber-600', tile: 'bg-amber-50 text-amber-700' },
    orange: { badge: 'bg-orange-100 text-orange-800', text: 'bg-orange-100 text-orange-700 hover:bg-orange-200', icon: 'text-orange-600', tile: 'bg-orange-50 text-orange-600' },
    red: { badge: 'bg-red-100 text-red-800', text: 'bg-red-100 text-red-700 hover:bg-red-200', icon: 'text-red-600', tile: 'bg-red-50 text-red-600' },
    blue: { badge: 'bg-blue-100 text-blue-800', text: 'bg-blue-100 text-blue-700 hover:bg-blue-200', icon: 'text-blue-600', tile: 'bg-blue-50 text-blue-600' },
    purple: { badge: 'bg-purple-100 text-purple-800', text: 'bg-purple-100 text-purple-700 hover:bg-purple-200', icon: 'text-purple-600', tile: 'bg-purple-50 text-purple-600' },
    gray: { badge: 'bg-gray-100 text-gray-700', text: 'bg-gray-100 text-gray-700 hover:bg-gray-200', icon: 'text-gray-500', tile: 'bg-gray-100 text-gray-500' },
}

/** The classes of a color the server names; gray for an unknown one. */
export function colorClasses(name: string | null | undefined): ColorClasses {
    return COLORS[name as ColorName] ?? COLORS.gray
}
