import { useState } from 'react'
import { MenuIcon } from 'lucide-react'
import SetupPage from '../../../components/setup/SetupPage'
import AppIcon from '../../../components/ui/AppIcon'
import Button from '../../../components/ui/Button'
import { useSurface } from '../../../hooks/useSurface'
import { postAction } from '../../../runtime/actions'
import { ask } from '../../../runtime/confirm'
import { cx } from '../../../runtime/cx'
import { __ } from '../../../runtime/i18n'

interface AppEntry {
    id: number
    title: string
    icon: string | null
    name: string
    hidden?: boolean
}

/** Setup → Apps: order and hide the apps of the tenant. */
export default function TenantApps({ assigned, urls }: { assigned: AppEntry[]; urls: { hidden: string; order: string } }) {
    const surface = useSurface()
    const [dragged, setDragged] = useState<number | null>(null)
    const [target, setTarget] = useState<number | null>(null)

    /** A write, then the lists as the server has them now. */
    async function write(url: string, data: Record<string, unknown>, confirmation?: string): Promise<void> {
        if (!(await ask(confirmation))) {
            return
        }
        if ((await postAction(url, data)).ok) {
            await surface.reload({ only: ['assigned'] })
        }
    }

    function move(id: number, to: number): void {
        const ids = assigned.map((app) => app.id)
        const from = ids.indexOf(id)

        if (from < 0 || to < 0 || to >= ids.length || from === to) {
            return
        }

        ids.splice(to, 0, ...ids.splice(from, 1))
        void write(urls.order, { apps: ids })
    }

    function drop(onto: number): void {
        if (dragged !== null) {
            move(
                dragged,
                assigned.findIndex((app) => app.id === onto),
            )
        }
        setDragged(null)
        setTarget(null)
    }

    return (
        <SetupPage title={__('Assigned Apps')}>
            <div className="max-w-3xl py-2">
                {assigned.length > 0 ? (
                    <ul className="space-y-2">
                        {assigned.map((app, index) => (
                            <li
                                key={app.id}
                                draggable="true"
                                data-noerd-app={app.name}
                                className={cx('flex items-center gap-4 rounded-lg bg-gray-100 p-4', { 'opacity-50': app.hidden, 'ring-brand-border ring-2': target === app.id && dragged !== app.id })}
                                onDragStart={() => setDragged(app.id)}
                                onDragOver={(event) => {
                                    event.preventDefault()
                                    setTarget(app.id)
                                }}
                                onDragEnd={() => {
                                    setDragged(null)
                                    setTarget(null)
                                }}
                                onDrop={(event) => {
                                    event.preventDefault()
                                    drop(app.id)
                                }}
                            >
                                <button
                                    type="button"
                                    aria-label={__('Reorder')}
                                    title={__('Reorder')}
                                    className="cursor-grab active:cursor-grabbing"
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowUp') {
                                            event.preventDefault()
                                            move(app.id, index - 1)
                                        } else if (event.key === 'ArrowDown') {
                                            event.preventDefault()
                                            move(app.id, index + 1)
                                        }
                                    }}
                                >
                                    <MenuIcon className="h-5 w-5 text-gray-500" />
                                </button>

                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    {app.icon && (
                                        <div className="h-6 w-6 shrink-0">
                                            <AppIcon icon={app.icon} className="border-transparent stroke-black" />
                                        </div>
                                    )}
                                    <span className="truncate font-medium">{app.title}</span>
                                </div>

                                <Button
                                    variant="icon"
                                    icon={app.hidden ? 'eye-off' : 'eye'}
                                    aria-label={app.hidden ? __('Show') : __('Hide')}
                                    className="shrink-0"
                                    onClick={() =>
                                        void write(urls.hidden, { app: app.id }, app.hidden ? __('Are you sure you want to make this app visible?') : __('Are you sure you want to hide this app?'))
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="mb-4 text-gray-500 italic">{__('No apps assigned')}</div>
                )}
            </div>
        </SetupPage>
    )
}
