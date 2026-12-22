import { http } from '@inertiajs/react'
import { useDetailForm } from '../../../hooks/useDetailForm'
import { useSurface } from '../../../hooks/useSurface'
import { cx } from '../../../runtime/cx'
import type { FieldConfig } from '../../../components/detail/types'
import Button from '../../../components/ui/Button'
import { useBesideTabIndex } from '../../../components/ui/context'

/** The language translatable fields are edited in; the server keeps the choice for the session. */
export default function LanguageSwitch(props: { field: FieldConfig & { languages?: Array<{ code: string; name?: string | null }>; url?: string }; extra?: Record<string, unknown> }) {
    const surface = useSurface()
    const form = useDetailForm()
    const tabIndex = useBesideTabIndex()
    const languages = props.field.languages ?? []

    async function select(code: string): Promise<void> {
        if (!props.field.url || code === form.language) {
            return
        }

        await http.getClient().request({
            method: 'post',
            url: props.field.url,
            data: { code },
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        })
        await surface.reload({ only: ['detail'] })
    }

    if (languages.length <= 1) {
        return null
    }

    return (
        <div data-noerd-language-switch className="flex h-full items-end">
            {languages.map((language) => (
                <Button
                    key={language.code}
                    variant="bare"
                    size="none"
                    tabIndex={tabIndex}
                    className={cx('mr-3 text-sm', form.language === language.code ? 'text-black underline' : 'text-gray-500')}
                    aria-pressed={form.language === language.code ? 'true' : 'false'}
                    aria-label={language.name ?? language.code.toUpperCase()}
                    onClick={() => void select(language.code)}
                >
                    {language.code.toUpperCase()}
                </Button>
            ))}
        </div>
    )
}
