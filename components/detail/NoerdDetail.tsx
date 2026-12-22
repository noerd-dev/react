import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { useModalContext } from '../../modal'
import DeleteSaveBar from './DeleteSaveBar'
import DetailActions from './DetailActions'
import DetailBlock from './DetailBlock'
import ModalTitle from './ModalTitle'
import PageLayout from '../page/PageLayout'
import HeaderTools from '../ui/HeaderTools'
import WriteAnswer from './WriteAnswer'
import RelationTiles from './RelationTiles'
import TabPanel from './TabPanel'
import TabPanels from './TabPanels'
import Tabs from './Tabs'
import EmbeddedPage from '../EmbeddedPage'
import { ButtonThemeContext, SaveFailedContext, TabStopsContext } from '../ui/context'
import { conditionsHold } from '../../core/conditions'
import { parseShortcut } from '../../core/keyboard'
import { RecordFormProvider, useCreateRecordForm, type RecordForm } from '../../hooks/useDetailForm'
import { isEditableElement, useShortcut } from '../../hooks/useKeyboard'
import { PageChromeProvider } from '../../hooks/usePageChrome'
import { usePolling } from '../../hooks/usePolling'
import { useSurface } from '../../hooks/useSurface'
import { useLatest } from '../../runtime/host'
import { __ } from '../../runtime/i18n'
import { theme } from '../../runtime/themes'
import type { BlockData, DetailData, PageChrome } from './types'
import { ask } from '../../runtime/confirm'

/** Saves a form beside its configured shortcut, as every desktop application does (Cmd+S on macOS). */
const SAVE_ALIAS = 'ctrl+s'

/** What every slot of the form gets. */
export interface DetailScope {
    form: RecordForm
    detail: DetailData
    page: PageChrome
}

/** A node, or a render function of the scope. */
export type DetailSlot = ReactNode | ((scope: DetailScope) => ReactNode)

export interface NoerdDetailProps {
    detail: DetailData
    /** Replaces the title row. */
    header?: DetailSlot
    /** Below the actions bar, above the tabs. */
    actions?: DetailSlot
    /** Below the fields of a panel, by panel number. */
    panels?: Record<string | number, (scope: DetailScope) => ReactNode>
    /** Below the panels. */
    children?: DetailSlot
    /** Replaces the delete and save buttons. */
    footer?: DetailSlot
}

function renderSlot(slot: DetailSlot | undefined, scope: DetailScope): ReactNode {
    return typeof slot === 'function' ? slot(scope) : slot
}

function fieldsOf(block: BlockData): string[] {
    return block.fields.flatMap((entry) => (entry.kind === 'block' ? fieldsOf(entry.block) : entry.name ? [entry.name] : []))
}

/** Lead to the first refused field that is shown: the control takes the focus, a message without one is scrolled to. */
function showFirstError(form: HTMLElement): void {
    const shown = (selector: string): HTMLElement | undefined =>
        Array.from(form.querySelectorAll<HTMLElement>(selector)).find((element) => {
            for (let parent: HTMLElement | null = element; parent && parent !== form; parent = parent.parentElement) {
                if (parent.style.display === 'none' || parent.hidden) {
                    return false
                }
            }

            return element.closest('[data-noerd-page]') === form
        })

    const control = shown('[aria-invalid="true"]')
    control?.focus({ preventScroll: true })
    ;(control ?? shown('[data-noerd-field-error]'))?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

/** The input types Enter saves the form from; a checkbox, a button or a file input keeps the key. */
const ENTER_SAVES = ['text', 'email', 'number', 'tel', 'url', 'search', 'password', 'date', 'datetime-local', 'time', 'month', 'week']

/** The form of a record, driven by its detail YAML; every slot gets `{ form, detail, page }`. Another record gets a form of its own, a new one keeps its form once it is saved. */
export default function NoerdDetail(props: NoerdDetailProps) {
    const { id, resource, modelId } = props.detail.page
    const type = resource || id
    const [shown, setShown] = useState({ type, modelId, form: 0 })

    if (shown.type !== type || shown.modelId !== modelId) {
        const saved = shown.type === type && shown.modelId === null
        setShown({ type, modelId, form: saved ? shown.form : shown.form + 1 })
    }

    return <DetailForm key={shown.form} {...props} />
}

function DetailForm({ detail, header, actions, panels, children, footer }: NoerdDetailProps) {
    const surface = useSurface()
    const modalContext = useModalContext()
    const page = detail.page

    const isModal = surface.kind === 'modal' && !!modalContext
    const root = useRef<HTMLElement | null>(null)

    /** As a section of a page: the page around the fields brings the actions and the related records. */
    const fieldsOnly = surface.fieldsOnly === true

    const tabsOf = (data: DetailData) => (fieldsOnly ? data.form.tabs.filter((tab) => tab.kind === 'panel') : data.form.tabs)
    const panelTabOf = (data: DetailData, number: number): string => tabsOf(data).find((tab) => tab.kind === 'panel' && tab.number === number)?.key ?? `panel-${number}`
    const firstTabOf = (data: DetailData): string => tabsOf(data).find((tab) => tab.kind !== 'link')?.key ?? panelTabOf(data, data.form.panels[0]?.number ?? 1)

    const form = useCreateRecordForm(detail, surface, { failed: __('The entry could not be saved.'), unread: __('The entry was saved, but it could not be loaded again. Save again to load it.') })
    const [chosenTab, setChosenTab] = useState(() => firstTabOf(detail))

    const saved = (): boolean => !form.processing && !form.dirty()
    const readAgain = () => surface.reload({ only: ['detail'], background: true })
    usePolling(readAgain, page.poll, saved)

    const tabs = tabsOf(detail)
    const barTabs = fieldsOnly && tabs.length < 2 ? [] : tabs
    const panelTab = (number: number): string => panelTabOf(detail, number)
    const embeds = tabs.filter((tab) => tab.kind === 'embed' && !!tab.url)

    // A tab that left the layout (the record was deleted from under it) hands over to the first one.
    const knownTabs = [...tabs.map((tab) => tab.key), ...detail.form.panels.map((panel) => panelTab(panel.number))]
    const currentTab = knownTabs.includes(chosenTab) ? chosenTab : firstTabOf(detail)

    const refused = Object.keys(form.errors)
    const errorTabs = detail.form.panels.filter((panel) => fieldsOf(panel.block).some((name) => refused.includes(name))).map((panel) => panelTab(panel.number))

    const failed = form.failed
    const [shownFailure, setShownFailure] = useState(false)

    // A refused save opens the first tab that holds a refused field.
    if (failed !== shownFailure) {
        setShownFailure(failed)

        if (failed && errorTabs.length > 0 && !errorTabs.includes(currentTab)) {
            setChosenTab(errorTabs[0]!)
        }
    }

    useEffect(() => {
        if (!failed) {
            return
        }
        requestAnimationFrame(() => root.current && showFirstError(root.current))
    }, [failed])

    const chrome = useMemo(
        () => ({ currentTab, errorTabs, saveFailed: failed, isModal, isNestedPage: surface.kind === 'embed', selectTab: setChosenTab }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [currentTab, errorTabs.join('\n'), failed, isModal, surface.kind],
    )

    /** Several forms may share a page: the one holding the focus takes the shortcuts, else the outer one. */
    function ownsShortcuts(): boolean {
        const focused = document.activeElement?.closest('[data-noerd-detail]') ?? null

        return focused === null ? surface.kind !== 'embed' : focused === root.current
    }

    /** A field that writes on blur holds the typed value only in the DOM when a shortcut or Enter saves. */
    function commitFocusedField(): void {
        const active = document.activeElement as HTMLElement | null

        if (active && active !== document.body && root.current?.contains(active) && typeof active.blur === 'function') {
            active.blur()
            active.focus()
        }
    }

    const latestPage = useLatest(page)

    const saveByShortcut = (): void => {
        if (!ownsShortcuts()) {
            return
        }

        commitFocusedField()
        void form.save()
    }

    useShortcut(page.shortcuts.save ?? null, saveByShortcut, { ignoreEditable: false })

    /** Enter in a one-line input of this form saves it, as a form of the browser would; a popup or an embedded page that takes Enter keeps it. */
    function saveOnEnter(event: KeyboardEvent): void {
        const target = event.target

        if (
            event.key !== 'Enter' ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.shiftKey ||
            !page.shortcuts.save ||
            !(target instanceof HTMLInputElement) ||
            !ENTER_SAVES.includes(target.type) ||
            target.getAttribute('aria-expanded') === 'true' ||
            target.closest('[data-noerd-page]') !== event.currentTarget
        ) {
            return
        }

        event.preventDefault()
        commitFocusedField()
        void form.save()
    }

    // Ctrl+S / Cmd+S saves too wherever the form has a save shortcut, instead of the browser's "Save page".
    useShortcut(page.shortcuts.save && parseShortcut(page.shortcuts.save).key !== 's' ? SAVE_ALIAS : null, saveByShortcut, { ignoreEditable: false })

    /** Ctrl+Backspace deletes a word in a text field, never the record. */
    async function deleteByShortcut(): Promise<void> {
        if (ownsShortcuts() && !isEditableElement(document.activeElement) && (await ask(latestPage.current.deleteMessage, { destructive: true }))) {
            await form.destroy()
        }
    }

    useShortcut(page.shortcuts.delete ?? null, () => void deleteByShortcut(), { ignoreEditable: false })

    /** An embedded form is no `<form>` inside the form around it: its submit buttons save it alone. */
    function saveBySubmitButton(event: MouseEvent): void {
        const button = event.target instanceof Element ? event.target.closest('button, input') : null

        if (
            event.defaultPrevented ||
            !(button instanceof HTMLButtonElement || button instanceof HTMLInputElement) ||
            !['submit', 'image'].includes(button.type) ||
            button.closest('[data-noerd-page]') !== event.currentTarget
        ) {
            return
        }

        event.preventDefault()
        commitFocusedField()
        void form.save()
    }

    /** Enter in an embedded form never submits the form around it, which its inputs belong to. */
    function keepEnterInside(event: KeyboardEvent): void {
        saveOnEnter(event)

        const target = event.target

        if (
            !event.defaultPrevented &&
            event.key === 'Enter' &&
            target instanceof HTMLInputElement &&
            ENTER_SAVES.includes(target.type) &&
            target.closest('[data-noerd-page]') === event.currentTarget
        ) {
            event.preventDefault()
        }
    }

    const embedded = surface.kind === 'embed'
    const scope: DetailScope = { form, detail, page }
    const visible = (show: DetailData['form']['panels'][number]['show']): boolean => conditionsHold(show, form.values)
    const buttonClasses = theme(page.theme).buttonClasses

    // Whoever fills in a form tabs from field to field; a form that only shows keeps every stop.
    const tabsFields = !!page.shortcuts.save
    const beside = (children: ReactNode): ReactNode => <TabStopsContext.Provider value={tabsFields ? 'none' : 'all'}>{children}</TabStopsContext.Provider>

    return (
        <RecordFormProvider form={form}>
            <PageChromeProvider value={chrome}>
                <SaveFailedContext.Provider value={failed}>
                    <ButtonThemeContext.Provider value={buttonClasses}>
                        <TabStopsContext.Provider value={tabsFields ? 'fields' : 'all'}>
                            <PageLayout
                                ref={root}
                                as={embedded ? 'div' : 'form'}
                                title={page.modalTitle}
                                height="fill"
                                bodyClass="flex flex-col px-6 pt-6 pb-8"
                                hasFooter={!!footer || page.canSave || page.canDelete}
                                data-noerd-detail={page.id}
                                {...(embedded ? { role: 'form', 'aria-label': page.modalTitle || undefined, onClick: saveBySubmitButton } : { noValidate: true })}
                                onKeyDown={embedded ? keepEnterInside : saveOnEnter}
                                onSubmit={(event: FormEvent) => {
                                    event.preventDefault()
                                    // A form embedded in a tab saves itself, never the record around it.
                                    if (event.target === event.currentTarget) {
                                        commitFocusedField()
                                        void form.save()
                                    }
                                }}
                                header={beside(
                                    header !== undefined ? (
                                        renderSlot(header, scope)
                                    ) : (
                                        <ModalTitle actions={!fieldsOnly && (page.tools ?? []).length > 0 ? <HeaderTools tools={page.tools ?? []} /> : undefined}>{page.modalTitle}</ModalTitle>
                                    ),
                                )}
                                footer={footer !== undefined ? renderSlot(footer, scope) : <DeleteSaveBar page={page} />}
                            >
                                {page.description && !fieldsOnly && <div className="-mx-6 -mt-6 mb-6 border-b border-gray-300 px-6 py-6 pr-36 text-sm text-gray-700">{page.description}</div>}
                                {detail.answer && <WriteAnswer answer={detail.answer} />}
                                {!fieldsOnly &&
                                    beside(
                                        <>
                                            <RelationTiles tiles={detail.form.relations ?? []} />
                                            <DetailActions actions={page.actions} buttonClasses={buttonClasses} />
                                            {renderSlot(actions, scope)}
                                        </>,
                                    )}

                                {beside(<Tabs tabs={barTabs} />)}

                                <TabPanels>
                                    {detail.form.panels.map((panel) => (
                                        <TabPanel key={`panel-${panel.number}`} tab={panelTab(panel.number)} show={visible(panel.show)}>
                                            <DetailBlock block={panel.block} />
                                            {panels?.[panel.number]?.(scope)}
                                        </TabPanel>
                                    ))}
                                    {embeds.map((tab) => (
                                        <TabPanel key={tab.key} tab={tab.key} show={visible(tab.show)}>
                                            {({ active }) => <EmbeddedPage url={tab.url!} active={active} />}
                                        </TabPanel>
                                    ))}
                                </TabPanels>

                                {renderSlot(children, scope)}
                            </PageLayout>
                        </TabStopsContext.Provider>
                    </ButtonThemeContext.Provider>
                </SaveFailedContext.Provider>
            </PageChromeProvider>
        </RecordFormProvider>
    )
}
