import { webAddress } from './address'
import { reactivity } from './reactivity'

/** A short message to the person: a server flash or what a write in a frame answered. */
export interface FlashMessage {
    id: number
    type: 'success' | 'error'
    text: string
    /** Stays until it is clicked away. */
    sticky?: boolean
    /** Where the message leads, in a new tab. */
    link?: { text: string; url: string } | undefined
    /** What the person can do about it, as a button. */
    action?: { text: string; run: () => void }
}

export interface Messages {
    messages: FlashMessage[]
    flash(text: string | null | undefined, type?: FlashMessage['type'], link?: FlashMessage['link']): void
    /** A message that stays until it is clicked away, told once. */
    remind(text: string, reminder?: Pick<FlashMessage, 'link' | 'action'>): void
    dismiss(id: number): void
    /** Keep every message while the person reads it, until it is released. */
    hold(): void
    release(): void
    /** What the server flashed, of a page or an answer: `message`, `error` and the links of `downloads`. */
    flashFromPage(data: Record<string, unknown> | null | undefined): void
}

/** Save a file the server answered with a link to. */
export function download(url: string): void {
    const target = webAddress(url)

    if (target === null) {
        return
    }

    const link = document.createElement('a')
    link.href = target
    link.download = ''
    link.hidden = true
    document.body.append(link)
    link.click()
    link.remove()
}

export function createMessages(): Messages {
    const messages = reactivity.object<FlashMessage[]>([])
    const timers = new Map<number, { left: number; since: number; handle: ReturnType<typeof setTimeout> | null }>()
    let sequence = 0
    let held = false

    function run(id: number): void {
        const timer = timers.get(id)

        if (timer && !held) {
            timer.since = Date.now()
            timer.handle = setTimeout(() => dismiss(id), timer.left)
        }
    }

    function hold(): void {
        if (held) {
            return
        }

        held = true
        timers.forEach((timer) => {
            if (timer.handle !== null) {
                clearTimeout(timer.handle)
                timer.handle = null
                timer.left = Math.max(0, timer.left - (Date.now() - timer.since))
            }
        })
    }

    function release(): void {
        if (held) {
            held = false
            timers.forEach((_, id) => run(id))
        }
    }

    function dismiss(id: number): void {
        const handle = timers.get(id)?.handle
        if (handle) {
            clearTimeout(handle)
        }
        timers.delete(id)

        const index = messages.findIndex((message) => message.id === id)
        if (index !== -1) {
            messages.splice(index, 1)
        }

        if (messages.length === 0) {
            release()
        }
    }

    const flash: Messages['flash'] = (text, type = 'success', link) => {
        if (!text) {
            return
        }

        const id = ++sequence
        messages.push({ id, type, text, sticky: !!link, link })

        if (!link) {
            timers.set(id, { left: type === 'error' ? 8000 : 3000, since: Date.now(), handle: null })
            run(id)
        }
    }

    const remind: Messages['remind'] = (text, reminder = {}) => {
        if (!messages.some((message) => message.text === text)) {
            messages.push({ id: ++sequence, type: 'error', text, sticky: true, ...reminder })
        }
    }

    return {
        messages,
        flash,
        remind,
        dismiss,
        hold,
        release,
        flashFromPage: (data) => {
            if (typeof data?.message === 'string') {
                flash(data.message)
            }
            if (typeof data?.error === 'string') {
                flash(data.error, 'error')
            }
            if (Array.isArray(data?.downloads)) {
                data.downloads.filter((url) => typeof url === 'string').forEach(download)
            }
        },
    }
}
