import { useEffect, useRef, useState } from 'react'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import SetupPage from '../../../components/setup/SetupPage'
import { useSetupForm } from '../../../components/setup/useSetupForm'
import Button from '../../../components/ui/Button'
import InputError from '../../../components/ui/InputError'
import InputLabel from '../../../components/ui/InputLabel'
import TextInput from '../../../components/ui/TextInput'
import { useSurface } from '../../../hooks/useSurface'
import { copyText } from '../../../runtime/clipboard'
import { __ } from '../../../runtime/i18n'

/** Sets the password of an account; opened as a dialog above the user form. */
export default function UserPassword({ user, suggestion, urls }: { user: { name: string; loginName: string; loginLabel?: string }; suggestion?: string; urls: { save: string } }) {
    const surface = useSurface()
    const form = useSetupForm({ password: '', password_confirmation: '' }, surface)
    const [visible, setVisible] = useState(false)
    const [copied, setCopied] = useState(false)
    const generating = useRef(false)

    // The new suggestion arrives with the render after the reload.
    useEffect(() => {
        if (generating.current && suggestion) {
            generating.current = false
            form.set('password', suggestion)
            form.set('password_confirmation', suggestion)
            setVisible(true)
            setCopied(false)
        }
    }, [suggestion, form])

    /** A new suggestion from the server; nothing is stored until it is saved. */
    async function generate(): Promise<void> {
        generating.current = true
        await surface.reload({ only: ['suggestion'] })
    }

    async function copy(): Promise<void> {
        if (!(await copyText(form.data.password))) {
            return
        }

        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    async function save(): Promise<void> {
        await form.send('put', urls.save)
    }

    return (
        <SetupPage
            title={__('Set Password')}
            footer={
                <>
                    <Button variant="secondary" type="button" onClick={() => void surface.close()}>
                        {__('Cancel')}
                    </Button>
                    <Button type="button" loading={form.processing} onClick={() => void save()}>
                        {__('Save password')}
                    </Button>
                </>
            }
        >
            <section
                className="max-w-xl"
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                        event.preventDefault()
                        void save()
                    }
                }}
            >
                <p className="text-sm text-gray-600">{__("Overwrites the user's password. Can only be set by administrators.")}</p>

                <dl className="mt-4 divide-y divide-gray-100 rounded-sm border border-gray-200 bg-gray-50 text-sm">
                    <div className="flex gap-4 px-3 py-2">
                        <dt className="w-24 shrink-0 text-gray-500">{__('Name')}</dt>
                        <dd className="min-w-0 truncate font-medium text-gray-900">{user.name}</dd>
                    </div>
                    <div className="flex gap-4 px-3 py-2">
                        <dt className="w-24 shrink-0 text-gray-500">{user.loginLabel ?? __('Email')}</dt>
                        <dd className="min-w-0 truncate font-medium text-gray-900">{user.loginName}</dd>
                    </div>
                </dl>

                <div className="mt-6 space-y-6">
                    <div>
                        <InputLabel htmlFor="setup_user_password" value={__('Password')} />
                        <div className="flex items-center gap-2">
                            <div className="relative min-w-0 flex-1">
                                <TextInput
                                    id="setup_user_password"
                                    value={form.data.password}
                                    onChange={(value: string) => form.set('password', value)}
                                    type={visible ? 'text' : 'password'}
                                    name="password"
                                    autoComplete="new-password"
                                    placeholder={__('Password')}
                                    className="mt-1 block w-full pr-10! font-mono"
                                />
                                <button
                                    type="button"
                                    title={visible ? __('Hide password') : __('Show password')}
                                    className="absolute inset-y-0 right-0 mt-1 flex cursor-pointer items-center px-3 text-gray-500 hover:text-gray-700"
                                    onClick={() => setVisible(!visible)}
                                >
                                    {!visible ? <EyeIcon className="h-4 w-4" /> : <EyeOffIcon className="h-4 w-4" />}
                                </button>
                            </div>
                            <Button variant="secondary" icon="refresh-cw" type="button" className="mt-1 shrink-0" onClick={() => void generate()}>
                                {__('Generate password')}
                            </Button>
                            <Button
                                variant="secondary"
                                icon="clipboard"
                                type="button"
                                className="mt-1 shrink-0"
                                style={form.data.password ? undefined : { display: 'none' }}
                                onClick={() => void copy()}
                            >
                                {copied ? __('Copied') : __('Copy')}
                            </Button>
                        </div>
                        <InputError messages={form.errors.password ?? null} className="mt-2" />
                    </div>

                    <div>
                        <InputLabel htmlFor="setup_user_password_confirmation" value={__('Confirm password')} />
                        <TextInput
                            id="setup_user_password_confirmation"
                            value={form.data.password_confirmation}
                            onChange={(value: string) => form.set('password_confirmation', value)}
                            type={visible ? 'text' : 'password'}
                            name="password_confirmation"
                            autoComplete="new-password"
                            placeholder={__('Confirm password')}
                            className="mt-1 block w-full font-mono"
                        />
                        <InputError messages={form.errors.password_confirmation ?? null} className="mt-2" />
                    </div>

                    <InputError messages={form.refusal} />
                </div>
            </section>
        </SetupPage>
    )
}
