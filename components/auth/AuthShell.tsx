import type { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import ApplicationLogo from '../ui/ApplicationLogo'
import AuthSessionStatus from '../ui/AuthSessionStatus'
import { cx } from '../../runtime/cx'

interface AuthBranding {
    authBackgroundImage?: string | null
    authBackgroundVideo?: string | null
    authBackgroundVideoType?: string | null
}

/** The shared shell of the guest auth screens. */
export default function AuthShell({ title = null, description = null, status = null, children }: { title?: string | null; description?: string | null; status?: string | null; children?: ReactNode }) {
    const page = usePage<{ app?: { branding?: AuthBranding } }>()
    const branding = page.props?.app?.branding
    const backgroundImage: string | null = branding?.authBackgroundImage ?? null
    const backgroundVideo: string | null = branding?.authBackgroundVideo ?? null
    const backgroundVideoType: string | undefined = branding?.authBackgroundVideoType ?? undefined

    return (
        <div className="flex min-h-[calc(100dvh_-_var(--environment-banner-height,0px))] items-stretch">
            <div className="flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:flex-none lg:px-20 xl:px-24">
                <div className="mx-auto w-full max-w-sm lg:w-96">
                    <div>
                        <ApplicationLogo className="h-10 w-auto" />
                        {title && <h1 className="mt-8 text-2xl/9 font-bold tracking-tight text-gray-900">{title}</h1>}
                        {description && <p className="mt-2 text-sm/6 text-gray-500">{description}</p>}
                    </div>

                    <AuthSessionStatus className="mt-6" status={status} />

                    <div className="mt-10">{children}</div>
                </div>
            </div>
            {/* Without an image or a video the side stays a quiet surface, never a black block. */}
            <div className={cx('relative hidden w-0 flex-1 lg:block', backgroundImage || backgroundVideo ? 'bg-black' : 'bg-brand-bg border-l border-gray-200')}>
                {backgroundImage && <img src={backgroundImage} alt="" className="absolute inset-0 size-full object-cover" />}
                {/* The image stays underneath: it shows while the video loads, when the browser cannot play it and under reduced motion. */}
                {backgroundVideo && (
                    <video
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        aria-hidden="true"
                        poster={backgroundImage ?? undefined}
                        className="absolute inset-0 size-full object-cover motion-reduce:hidden"
                    >
                        <source src={backgroundVideo} type={backgroundVideoType} />
                    </video>
                )}
            </div>
        </div>
    )
}
