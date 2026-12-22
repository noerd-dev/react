import type { ThemeLook } from '../components/detail/elements'

/** The elements a look draws. */
export const LOOK_ELEMENTS = [
    'input',
    'input-currency',
    'input-select',
    'input-textarea',
    'email',
    'phone',
    'picklist',
    'relation-field',
    'setup-collection-select',
    'translatable-text',
    'translatable-textarea',
] as const

export type LookElementName = (typeof LOOK_ELEMENTS)[number]

/** The look of a theme folder replaced by one entry per element it draws, and its row; a file of the folder wins over the look. */
export function expandLooks(glob: Record<string, unknown>): Record<string, unknown> {
    const files = { ...glob }

    for (const [path, loader] of Object.entries(glob)) {
        const folder = /^(.*\/themes\/[^/]+\/)look\.tsx$/.exec(path)?.[1]
        if (!folder) {
            continue
        }

        const parts = () => import('../components/detail/look')
        const look = async () => ((typeof loader === 'function' ? await loader() : loader) as { look: ThemeLook }).look

        delete files[path]
        files[`${folder}row.tsx`] ??= () => Promise.all([parts(), look()]).then(([{ rowOf }, drawn]) => ({ default: rowOf(drawn) }))
        for (const name of LOOK_ELEMENTS) {
            files[`${folder}${name}.tsx`] ??= () => Promise.all([parts(), look()]).then(([{ elementOf }, drawn]) => ({ default: elementOf(name, drawn) }))
        }
    }

    return files
}
