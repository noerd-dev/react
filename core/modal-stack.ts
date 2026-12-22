import { isOwnAddress } from './address'
import type { Messages } from './messages'
import type { Questions } from './questions'
import { reactivity } from './reactivity'
import { isFullyDrawn, type FrameSurface, type OpenOptions, type Surface, type Surfaces } from './surface'
import type { DetailData } from './types/detail'
import { hasUnsavedInput } from './unsaved'

/** The modal stack, top last; the address bar names the modals in its hash, so a reload shows them again. */
export interface ModalEntry {
    key: string
    /** The page the modal shows (`customer/CustomerDetail`). */
    component: string
    size: 'default' | 'narrow'
    /** The URL the address bar names in its hash while the modal is open; null for a list to pick from. */
    url: string | null
    forceFullscreen: boolean
    iteration: number
    /** Drives the enter/leave transition. */
    open: boolean
    closing: boolean
    surface: FrameSurface
    onClose: (() => void) | null
}

export interface ModalOptions {
    translate: (key: string) => string
    /** Writes the page beneath, as it is by now, into the history entry the browser stands on. */
    refreshPage?: (url: string) => void
}

const LOADING_TIMEOUT = 10000
const CLOSE_DELAY = 200
/** How long an opened modal stays hidden at most while its page is drawn. */
const DRAW_WAIT = 500
const DRAW_INTERVAL = 16
const FULLSCREEN_KEY = 'noerd.modal.fullscreen'
const MODAL_PARAM = 'modal'
/** The page beneath the entry the modals stand on; a reload keeps it, so the back button still closes a modal. */
const ENTRY_KEY = 'noerd.modal.entry'

export interface ModalServices extends Pick<Messages, 'flash'>, Pick<Questions, 'ask'>, Pick<Surfaces, 'createFrameSurface'> {}

export type ModalStack = ReturnType<typeof createModalStack>

export function createModalStack(services: ModalServices) {
    const modals = reactivity.object<ModalEntry[]>([])
    const modalFullscreen = reactivity.cell(false)
    const modalLoading = reactivity.cell(false)

    let options: ModalOptions = { translate: (key) => key }
    let loadingTimeout: ReturnType<typeof setTimeout> | null = null
    let preModalScrollbarWidth = 0
    let iteration = 0
    /** The address of the page beneath while a modal names itself in the hash. */
    let baseUrl: string | null = null
    /** Whether the open modals stand on a history entry of their own, above the one of the page. */
    let pushed = false
    /** The entry an own step through the history arrives at; its event is nobody's back button. */
    let arrivingAt: 'page' | 'modal' | null = null
    let pageOpener: Surface | null = null
    let restored = false
    let restoring = false
    /** The addresses being loaded: a double click opens one modal. */
    const opening = new Set<string>()

    function configureModals(overrides: Partial<ModalOptions>): void {
        options = { ...options, ...overrides }
    }

    function modalOptions(): ModalOptions {
        return options
    }

    function showModalLoading(): void {
        modalLoading.value = true
        if (loadingTimeout) {
            clearTimeout(loadingTimeout)
        }
        loadingTimeout = setTimeout(() => (modalLoading.value = false), LOADING_TIMEOUT)
    }

    function hideModalLoading(): void {
        modalLoading.value = false
        if (loadingTimeout) {
            clearTimeout(loadingTimeout)
            loadingTimeout = null
        }
    }

    function measurePreModalScrollbarWidth(): void {
        if (modals.length > 0) {
            return
        }
        preModalScrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth)
    }

    /** Open the page `url` above `opener`; null when it could not be loaded. */
    async function openModal(url: string, opener: Surface, open: OpenOptions = {}): Promise<ModalEntry | null> {
        if (opening.has(url)) {
            return null
        }
        opening.add(url)

        const entry = await loadModal(url, opener, open).catch((error: unknown) => {
            opening.delete(url)

            throw error
        })

        if (entry) {
            reveal(entry.key, () => opening.delete(url))
        } else {
            opening.delete(url)
        }

        return entry
    }

    /** Show a modal once its page is drawn, so it appears in one piece. */
    function reveal(key: string, done: () => void): void {
        const latest = Date.now() + DRAW_WAIT

        const attempt = (): void => {
            const live = modals.find((modal) => modal.key === key)

            if (live && !live.closing && !isFullyDrawn(live.surface) && Date.now() < latest) {
                setTimeout(attempt, DRAW_INTERVAL)

                return
            }

            if (live && !live.closing) {
                live.open = true
            }
            hideModalLoading()
            done()
        }

        setTimeout(attempt, 0)
    }

    async function loadModal(url: string, opener: Surface, open: OpenOptions): Promise<ModalEntry | null> {
        measurePreModalScrollbarWidth()
        showModalLoading()

        const key = `modal-${Date.now().toString(36)}-${++iteration}`
        const picks = !!open.onSelect || !!open.onSelectMany

        const surface = services.createFrameSurface('modal', opener, {
            onClose: () => closeModal(key),
            onUrl: (next) => retarget(key, next),
            select: open.onSelect
                ? (row) => {
                      open.onSelect!(row)
                      closeModal(key)
                  }
                : null,
            selectMany: open.onSelectMany
                ? (ids, rows) => {
                      open.onSelectMany!(ids, rows)
                      closeModal(key)
                  }
                : null,
            preselected: open.onSelectMany ? (open.selected ?? []).map((id) => String(id)) : [],
        })

        const loaded = await surface.load(url)

        if (!loaded || !surface.page) {
            hideModalLoading()
            if (surface.failed !== null) {
                services.flash(options.translate(surface.failed === 403 ? 'You do not have access to this page.' : 'The page could not be loaded.'), 'error')
            }

            return null
        }

        const entry: ModalEntry = {
            key,
            component: surface.page.component,
            size: open.size ?? 'default',
            // A list to pick from is a step of the form beneath, not a place of its own.
            url: picks ? null : surface.page.url,
            forceFullscreen: false,
            iteration: modals.length + 1,
            open: false,
            closing: false,
            surface: reactivity.raw(surface),
            onClose: open.onClose ?? null,
        }

        if (modals.length === 0) {
            lockScroll()
        }

        modals.push(entry)

        baseUrl ??= addressWithoutModals()

        if (!restoring) {
            pushEntry()
        }

        syncAddress()

        return entry
    }

    /** The frame of a modal went to another URL: the address bar follows. */
    function retarget(key: string, url: string): void {
        const entry = modals.find((modal) => modal.key === key)

        if (!entry || !entry.url || entry.url === url) {
            return
        }

        entry.url = url
        syncAddress()
    }

    /** The modals the hash names, bottom first; only paths of this host, so a crafted link cannot load another site. */
    function modalUrlsInAddress(): string[] {
        const hash = window.location.hash.slice(1)

        if (!hash.includes(`${MODAL_PARAM}=`)) {
            return []
        }

        return new URLSearchParams(hash).getAll(MODAL_PARAM).filter((url) => url.startsWith('/') && isOwnAddress(url))
    }

    /** Open the modals the address bar names, once per page load; one that cannot be loaded ends the chain. */
    async function restoreModalsFromAddress(opener: Surface): Promise<void> {
        pageOpener = opener

        if (restored) {
            return
        }
        restored = true

        const urls = modalUrlsInAddress()
        if (urls.length === 0) {
            return
        }

        baseUrl = addressWithoutModals()
        restoring = true
        let beneath: Surface = opener

        for (const url of urls) {
            const entry = await openModal(url, beneath)
            if (!entry) {
                break
            }
            if (beneath === opener) {
                standOnOwnEntry(baseUrl)
            }
            beneath = entry.surface
        }

        restoring = false
        syncAddress()
    }

    /** The address of the page beneath: the current one without the hash of modals. */
    function addressWithoutModals(): string {
        const { pathname, search, hash } = window.location

        return hash.includes(`${MODAL_PARAM}=`) ? pathname + search : pathname + search + hash
    }

    /** The address bar follows the stack: the page beneath, the open modals in the hash. */
    function syncAddress(): void {
        if (baseUrl === null) {
            return
        }

        const urls = modals.map((modal) => modal.url).filter((url): url is string => !!url)

        if (modals.length === 0 && pushed) {
            leaveOwnEntry()
            arrivingAt = 'page'
            window.history.back()

            return
        }

        if (urls.length === 0) {
            replaceUrl(baseUrl)
            baseUrl = modals.length === 0 ? null : baseUrl

            return
        }

        const base = new URL(baseUrl, window.location.origin)
        const hash = urls.map((url) => `${MODAL_PARAM}=${readable(relative(url))}`).join('&')

        replaceUrl(`${base.pathname}${base.search}#${hash}`)
    }

    /** The first modal gets a history entry, so the back button closes it instead of leaving the page. */
    function pushEntry(): void {
        if (!pushed) {
            pushed = true
            window.history.pushState(window.history.state, '', window.location.href)
            rememberEntry(baseUrl)
        }
    }

    /** After a reload the modals stand on the entry pushed before; an address opened with modals gets one, above the page. */
    function standOnOwnEntry(page: string): void {
        if (entryBeneath() !== page) {
            const address = window.location.href
            replaceUrl(page)
            window.history.pushState(window.history.state, '', address)
            rememberEntry(page)
        }
        pushed = true
    }

    function leaveOwnEntry(): void {
        pushed = false
        rememberEntry(null)
    }

    function entryBeneath(): string | null {
        try {
            return window.sessionStorage.getItem(ENTRY_KEY)
        } catch {
            return null
        }
    }

    function rememberEntry(page: string | null): void {
        try {
            if (page === null) {
                window.sessionStorage.removeItem(ENTRY_KEY)
            } else {
                window.sessionStorage.setItem(ENTRY_KEY, page)
            }
        } catch {
            // No storage: after a reload the modals get an entry of their own again.
        }
    }

    /** On the entry of the page: its address, and the page as it is by now. */
    function showPage(url: string): void {
        replaceUrl(url)
        options.refreshPage?.(url)
    }

    /** A step through the history while modals are open: the back button closes the top one, what was entered beneath stays. */
    function onHistoryStep(event: PopStateEvent): void {
        if (arrivingAt !== null) {
            event.stopImmediatePropagation()
            const entry = arrivingAt
            arrivingAt = null

            if (entry === 'modal') {
                syncAddress()
            } else if (baseUrl !== null && modals.length === 0) {
                showPage(baseUrl)
                baseUrl = null
            }

            return
        }

        if (!pushed || modals.length === 0) {
            return
        }

        // Inertia would show the page as it was before the modal opened.
        event.stopImmediatePropagation()

        const top = topModal()

        // The entry of the modal stays while others are open, or until the person agreed to lose the input.
        if (modals.filter((modal) => !modal.closing).length > 1 || (top && !top.closing && hasUnsavedInput(top.surface))) {
            arrivingAt = 'modal'
            window.history.forward()
        } else {
            leaveOwnEntry()
            showPage(baseUrl ?? window.location.href)
            baseUrl = null
        }

        closeTopModal()
    }

    /** A URL as a hash value: only what would end the value or change its meaning is encoded. */
    function readable(url: string): string {
        return url.replace(/[%&#+ ]/g, (character) => encodeURIComponent(character))
    }

    function relative(url: string): string {
        const parsed = new URL(url, window.location.origin)

        return parsed.origin === window.location.origin ? parsed.pathname + parsed.search : url
    }

    /** Close a modal with its leave transition; a second close meanwhile does not close the one below. */
    function closeModal(key: string): void {
        const entry = modals.find((modal) => modal.key === key)

        if (!entry || entry.closing) {
            return
        }

        entry.closing = true
        entry.open = false
        setTimeout(() => finishClose(entry), CLOSE_DELAY)
    }

    /** Whether an open modal holds input that is not saved. */
    function anyUnsavedInput(): boolean {
        return modals.some((modal) => !modal.closing && hasUnsavedInput(modal.surface))
    }

    /** The person closes a modal: input that is not saved is asked about first. */
    async function dismissModal(key: string): Promise<void> {
        const entry = modals.find((modal) => modal.key === key)

        if (!entry || entry.closing) {
            return
        }

        if (!hasUnsavedInput(entry.surface) || (await services.ask(options.translate('Discard the changes?'), { destructive: true }))) {
            closeModal(key)
        }
    }

    /** The person leaves the top modal (Escape, the back button). */
    function closeTopModal(): void {
        const top = topModal()

        if (top) {
            void dismissModal(top.key)
        }
    }

    /** Change the width of the top modal. */
    function resizeTopModal(size: 'default' | 'narrow' = 'default'): void {
        const top = topModal()

        if (top && !top.closing) {
            top.size = size
        }
    }

    /** A narrow panel: opened as one or showing a quick-create form, read off the page data so it opens in its final width. */
    function isNarrowModal(entry: ModalEntry): boolean {
        const detail = entry.surface.page?.props.detail as Partial<DetailData> | undefined

        return entry.size === 'narrow' || detail?.page?.quickCreate === true
    }

    /** A panel at the right edge where the screen YAML of the page says `modalPosition: right`. */
    function isRightModal(entry: ModalEntry): boolean {
        const props = entry.surface.page?.props as Partial<Record<'list' | 'dashboard' | 'custom', { modalPosition?: string }> & { detail: { page?: { modalPosition?: string } } }> | undefined
        // A custom or detail page may carry lists of its own: the page's screen decides.
        const screen = props?.custom ?? props?.detail?.page ?? props?.dashboard ?? props?.list

        return screen?.modalPosition === 'right'
    }

    function topModal(): ModalEntry | undefined {
        return modals[modals.length - 1]
    }

    function isTopModal(entry: ModalEntry): boolean {
        return topModal()?.key === entry.key
    }

    /** How far below the top the modal sits; drives the depth scaling. */
    function modalDepth(entry: ModalEntry): number {
        const index = modals.findIndex((modal) => modal.key === entry.key)

        return index === -1 ? 0 : modals.length - 1 - index
    }

    function toggleFullscreen(): void {
        modalFullscreen.value = !modalFullscreen.value

        try {
            window.localStorage.setItem(FULLSCREEN_KEY, modalFullscreen.value ? '1' : '0')
        } catch {
            // No storage: the preference lasts as long as the page.
        }
    }

    /** The fullscreen preference of this browser. */
    function restoreFullscreen(): void {
        try {
            modalFullscreen.value = window.localStorage.getItem(FULLSCREEN_KEY) === '1'
        } catch {
            modalFullscreen.value = false
        }
    }

    /** Inertia navigated away: the new page has no modal, unless the history entry it came back to names some. */
    function resetAfterNavigation(type?: string): void {
        if (type === 'history' && pageOpener && modalUrlsInAddress().length > 0) {
            modals.splice(0)
            // The modals of that page stand on the entry they were opened on.
            rememberEntry(addressWithoutModals())
            restored = false
            void restoreModalsFromAddress(pageOpener)

            return
        }

        if (modals.length === 0) {
            return
        }

        modals.splice(0)
        baseUrl = null
        leaveOwnEntry()
        unlockScroll(false)
    }

    function finishClose(entry: ModalEntry): void {
        const index = modals.findIndex((modal) => modal.key === entry.key)
        if (index === -1) {
            return
        }

        modals.splice(index, 1)

        syncAddress()
        entry.onClose?.()

        if (modals.length === 0) {
            unlockScroll(true)
        }
    }

    function replaceUrl(url: string): void {
        const state = window.history.state
        // Keep the URL of Inertia's history state in step with the address bar; an encrypted page is left untouched.
        if (state && typeof state === 'object' && state.page && typeof state.page === 'object' && typeof state.page.url === 'string') {
            const parsed = new URL(url, window.location.origin)
            window.history.replaceState({ ...state, page: { ...state.page, url: parsed.pathname + parsed.search + parsed.hash } }, '', url)

            return
        }
        window.history.replaceState(state, '', url)
    }

    function lockScroll(): void {
        const scrollY = window.scrollY
        document.body.dataset.scrollY = String(scrollY)

        if (preModalScrollbarWidth > 0) {
            document.documentElement.style.overflowY = 'scroll'
        }

        document.body.style.position = 'fixed'
        document.body.style.top = `-${scrollY}px`
        document.body.style.width = '100%'
    }

    function unlockScroll(restoreScroll: boolean): void {
        const scrollY = document.body.dataset.scrollY || '0'
        document.body.style.position = ''
        document.body.style.top = ''
        document.body.style.width = ''
        document.body.style.paddingRight = ''
        document.body.style.overflowY = ''
        document.documentElement.style.overflowY = ''
        document.documentElement.style.paddingRight = ''
        if (restoreScroll) {
            window.scrollTo(0, parseInt(scrollY, 10))
        }
        hideModalLoading()
    }

    function resetForTests(): void {
        modals.splice(0)
        baseUrl = null
        leaveOwnEntry()
        arrivingAt = null
        pageOpener = null
        restored = false
        opening.clear()
        modalFullscreen.value = false
        modalLoading.value = false
        iteration = 0
    }

    return {
        modals,
        modalFullscreen,
        modalLoading,
        configureModals,
        modalOptions,
        showModalLoading,
        hideModalLoading,
        measurePreModalScrollbarWidth,
        openModal,
        modalUrlsInAddress,
        restoreModalsFromAddress,
        onHistoryStep,
        closeModal,
        dismissModal,
        anyUnsavedInput,
        closeTopModal,
        resizeTopModal,
        isNarrowModal,
        isRightModal,
        topModal,
        isTopModal,
        modalDepth,
        toggleFullscreen,
        restoreFullscreen,
        resetAfterNavigation,
        resetForTests,
    }
}
