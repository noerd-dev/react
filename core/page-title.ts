/** The browser tab names the page, then the application. */
export function pageTitle(title: string, appName: string | null | undefined): string {
    const app = (appName ?? '').trim()
    const page = title.trim()

    if (app === '' || page === app) {
        return page
    }

    return page === '' ? app : `${page} – ${app}`
}
