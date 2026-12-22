import { flash } from './flash'
import { __ } from './i18n'

/** Copy a text; a browser that refuses is told to the person, and the answer is false. */
export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text)

        return true
    } catch {
        flash(__('The text could not be copied. Select it and copy it yourself.'), 'error')

        return false
    }
}
