import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import ProfilePage from '../../../components/profile/ProfilePage'
import ProfileSection from '../../../components/profile/ProfileSection'
import ProfileSelect from '../../../components/profile/ProfileSelect'
import Button from '../../../components/ui/Button'
import { useUnsaved } from '../../../hooks/useUnsaved'
import { __ } from '../../../runtime/i18n'
import { saving } from '../../../runtime/leaving'

interface Choice {
    value: string
    options: Array<{ value: string; label: string }>
}

export default function Language(props: { language: Choice; locale: Choice; urls: { language: string; locale: string } }) {
    const { urls } = props
    const language = useForm({ locale: props.language.value })
    const locale = useForm({ format_locale: props.locale.value })

    useUnsaved(language.isDirty || locale.isDirty)

    return (
        <ProfilePage title={__('Language and Locale')}>
            <ProfileSection title={__('Language')} description={__('Select your preferred language for the user interface.')}>
                <form
                    className="mt-6 space-y-6"
                    onSubmit={(event: FormEvent) => {
                        event.preventDefault()
                        saving(() => language.put(urls.language, { preserveScroll: true }))
                    }}
                >
                    <ProfileSelect
                        value={language.data.locale}
                        onChange={(value) => language.setData('locale', value)}
                        name="locale"
                        label={__('Language')}
                        options={props.language.options}
                        error={language.errors.locale}
                    />

                    <Button type="submit" loading={language.processing}>
                        {__('Save')}
                    </Button>
                </form>
            </ProfileSection>

            <ProfileSection title={__('Locale')} description={__('Number, date and currency format for lists and forms. The interface language is a separate setting.')}>
                <form
                    className="mt-6 space-y-6"
                    onSubmit={(event: FormEvent) => {
                        event.preventDefault()
                        saving(() => locale.put(urls.locale, { preserveScroll: true }))
                    }}
                >
                    <ProfileSelect
                        value={locale.data.format_locale}
                        onChange={(value) => locale.setData('format_locale', value)}
                        name="format_locale"
                        label={__('Locale')}
                        options={props.locale.options}
                        error={locale.errors.format_locale}
                    />

                    <Button type="submit" loading={locale.processing}>
                        {__('Save')}
                    </Button>
                </form>
            </ProfileSection>
        </ProfilePage>
    )
}
