import { BoldIcon, CodeIcon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, MinusIcon, QuoteIcon, RemoveFormattingIcon, XIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { useRecordForm, type FieldControl } from '../../hooks/useDetailForm'
import { useClickOutside } from '../../hooks/useClickOutside'
import { noerdLinkHref } from '../../core/form-values'
import ActionMenu from '../ui/ActionMenu'
import ActionMenuItem from '../ui/ActionMenuItem'
import { useBesideTabIndex } from '../ui/context'

const LEVELS = [1, 2, 3] as const

const TOOLS = ['bold', 'italic', 'bulletList', 'orderedList', 'blockquote', 'link', 'code']

/** What a stored text may hold and the editor cannot: typing in the field drops it. */
const UNSUPPORTED = 'table, img, video, audio, iframe, figure, dl, sub, sup, ins'

function holdsUnsupported(html: string): boolean {
    return html.includes('<') && new DOMParser().parseFromString(html, 'text/html').querySelector(UNSUPPORTED) !== null
}

/** The rich-text editor; the HTML goes to the form and is sent with the next save. */
export default function RichTextEditor({
    field,
    label,
    control,
    readonly = false,
    hasError = null,
    placeholders = null,
}: {
    /** The form path the HTML binds to (`body` or `body.de`). */
    field: string
    /** What a screen reader calls the editor. */
    label?: string
    /** The attributes of `useField()`. */
    control?: FieldControl
    readonly?: boolean
    hasError?: boolean | null
    placeholders?: Record<string, string> | null
}) {
    const form = useRecordForm()
    const content = useRef<string>(String(form.get(field) ?? ''))
    const [linkUrl, setLinkUrl] = useState('')
    const [showLinkInput, setShowLinkInput] = useState(false)
    const linkBox = useRef<HTMLDivElement | null>(null)
    const fieldRef = useRef(field)
    fieldRef.current = field

    const failing = hasError ?? (form.errors[field] ?? []).length > 0
    const frameClasses = failing ? 'border-red-500' : 'border-gray-300'
    const editorAttributes: Record<string, string> = {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label ?? __('Text'),
        ...(control ? { id: control.id } : {}),
        ...(control?.['aria-describedby'] ? { 'aria-describedby': control['aria-describedby'] } : {}),
        ...(control?.['aria-required'] ? { 'aria-required': 'true' } : {}),
        ...(failing ? { 'aria-invalid': 'true' } : {}),
        ...(readonly ? { 'aria-readonly': 'true' } : {}),
    }
    const placeholderEntries = Object.entries(placeholders ?? {})

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3, 4, 5, 6] },
                link: { openOnClick: false, defaultProtocol: 'https' },
            }),
        ],
        content: content.current,
        editable: !readonly,
        editorProps: {
            attributes: {
                ...editorAttributes,
                class: 'rich-text focus:outline-none min-h-[9.375rem] p-3 text-base sm:text-sm',
            },
        },
        onUpdate: ({ editor: instance }) => {
            // An empty document is stored as '', so a required field does not pass with "<p></p>".
            content.current = instance.isEmpty ? '' : instance.getHTML()
            form.set(fieldRef.current, content.current)
        },
    })

    // A value the server changes is pushed into the editor; echoes of our own updates are skipped.
    const bound = String(form.get(field) ?? '')
    useEffect(() => {
        if (bound === content.current) {
            return
        }
        content.current = bound
        editor?.commands.setContent(bound, { emitUpdate: false })
    }, [bound, editor])

    useEffect(() => {
        // Without `false` it reports an update and the form would hold what the editor makes of the text.
        editor?.setEditable(!readonly, false)
    }, [readonly, editor])

    useClickOutside(linkBox, () => setShowLinkInput(false))

    function command() {
        return editor!.chain().focus()
    }

    /** What the toolbar shows as pressed at the cursor. */
    const marks = useEditorState({
        editor,
        selector: ({ editor: instance }) => [
            ...TOOLS.filter((type) => instance?.isActive(type)),
            ...LEVELS.filter((level) => instance?.isActive('heading', { level })).map((level) => `heading-${level}`),
        ],
    })
    const isActive = (type: string): boolean => marks?.includes(type) ?? false

    function setLink(): void {
        const href = noerdLinkHref(linkUrl)
        if (href) {
            command().setLink({ href }).run()
        }
        setLinkUrl('')
        setShowLinkInput(false)
    }

    function removeLink(): void {
        command().unsetLink().run()
        setShowLinkInput(false)
    }

    const prevent =
        (run: () => void) =>
        (event: MouseEvent): void => {
            event.preventDefault()
            run()
        }

    const tabIndex = useBesideTabIndex()

    const toolButton = (title: string, active: string | null, run: () => void, icon: ReactNode) => (
        <button
            type="button"
            tabIndex={tabIndex}
            className={cx({ 'bg-gray-200': active !== null && isActive(active) }, 'rounded p-1.5 transition-colors hover:bg-gray-200')}
            aria-pressed={active !== null ? isActive(active) : undefined}
            title={__(title)}
            aria-label={__(title)}
            onClick={prevent(run)}
        >
            {icon}
        </button>
    )

    const loses = useMemo(() => !readonly && holdsUnsupported(bound), [readonly, bound])

    const divider = <div className="mx-1 h-6 w-px bg-gray-300"></div>

    return (
        <div className="tiptap-wrapper">
            {loses && (
                <p role="note" className="mb-2 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800" data-noerd-rich-text-loses="">
                    {__('This text holds tables or images this editor cannot show. They are lost as soon as you change the text here.')}
                </p>
            )}
            {!readonly && editor && (
                <div className={cx('flex flex-wrap items-center gap-0.5 rounded-t-md border border-b-0 bg-gray-50 p-1', frameClasses)}>
                    {LEVELS.map((level) => (
                        <button
                            key={level}
                            type="button"
                            tabIndex={tabIndex}
                            className={cx({ 'bg-gray-200': isActive(`heading-${level}`) }, 'rounded p-1.5 text-xs font-bold transition-colors hover:bg-gray-200')}
                            aria-pressed={isActive(`heading-${level}`)}
                            title={__(`Heading ${level}`)}
                            aria-label={__(`Heading ${level}`)}
                            onClick={prevent(() => command().toggleHeading({ level }).run())}
                        >
                            H{level}
                        </button>
                    ))}

                    {divider}

                    {toolButton('Bold', 'bold', () => command().toggleBold().run(), <BoldIcon className="h-4 w-4" />)}

                    {toolButton('Italic', 'italic', () => command().toggleItalic().run(), <ItalicIcon className="h-4 w-4" />)}

                    {divider}

                    {toolButton('Bullet List', 'bulletList', () => command().toggleBulletList().run(), <ListIcon className="h-4 w-4" />)}

                    {toolButton('Numbered List', 'orderedList', () => command().toggleOrderedList().run(), <ListOrderedIcon className="h-4 w-4" />)}

                    {divider}

                    {toolButton('Blockquote', 'blockquote', () => command().toggleBlockquote().run(), <QuoteIcon className="h-4 w-4" />)}

                    {toolButton('Horizontal Line', null, () => command().setHorizontalRule().run(), <MinusIcon className="h-4 w-4" />)}

                    {divider}

                    <div ref={linkBox} className="relative">
                        {toolButton('Link', 'link', () => setShowLinkInput(!showLinkInput), <LinkIcon className="h-4 w-4" />)}
                        <div style={showLinkInput ? undefined : { display: 'none' }} className="absolute top-full left-0 z-10 mt-1 flex gap-2 rounded-md border border-gray-300 bg-white p-2 shadow-lg">
                            <input
                                value={linkUrl}
                                onChange={(event) => setLinkUrl(event.target.value)}
                                type="url"
                                placeholder="https://..."
                                aria-label={__('Link')}
                                className="w-48 rounded border border-gray-300 px-2 py-1 text-sm"
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault()
                                        setLink()
                                    }
                                }}
                            />
                            <button type="button" className="bg-brand-primary text-brand-primary-text rounded px-2 py-1 text-sm hover:opacity-90" onClick={prevent(setLink)}>
                                {__('OK')}
                            </button>
                            <button
                                style={isActive('link') ? undefined : { display: 'none' }}
                                type="button"
                                className="rounded bg-red-600 px-2 py-1 text-sm text-white hover:bg-red-700"
                                aria-label={__('Remove link')}
                                onClick={prevent(removeLink)}
                            >
                                <XIcon className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {divider}

                    {toolButton('Inline Code', 'code', () => command().toggleCode().run(), <CodeIcon className="h-4 w-4" />)}

                    {placeholderEntries.length > 0 && (
                        <>
                            {divider}

                            <ActionMenu
                                align="left"
                                width="w-64"
                                trigger={({ props }: { props: Record<string, unknown> }) => (
                                    <button
                                        {...props}
                                        {...(tabIndex === undefined ? {} : { tabIndex })}
                                        className="flex items-center gap-1 rounded px-1.5 py-1 text-xs font-medium transition-colors hover:bg-gray-200"
                                        title={__('Insert placeholder')}
                                        aria-label={__('Insert placeholder')}
                                        data-noerd-placeholder-menu
                                    >
                                        <span className="font-mono">{'{ }'}</span>
                                        {__('Placeholder')}
                                    </button>
                                )}
                            >
                                {placeholderEntries.map(([token, placeholderLabel]) => (
                                    <ActionMenuItem
                                        key={token}
                                        {...{ 'data-noerd-placeholder': token }}
                                        onClick={(event) => {
                                            event.preventDefault()
                                            command().insertContent(token).run()
                                        }}
                                    >
                                        <span className="flex-1">{__(placeholderLabel)}</span>
                                        <span className="font-mono text-xs text-gray-400">{token}</span>
                                    </ActionMenuItem>
                                ))}
                            </ActionMenu>
                        </>
                    )}

                    <div className="flex-1"></div>

                    <button
                        type="button"
                        tabIndex={tabIndex}
                        className="rounded p-1.5 text-gray-500 transition-colors hover:bg-gray-200"
                        title={__('Clear Formatting')}
                        aria-label={__('Clear Formatting')}
                        onClick={prevent(() => command().unsetAllMarks().clearNodes().run())}
                    >
                        <RemoveFormattingIcon className="h-4 w-4" />
                    </button>
                </div>
            )}

            <EditorContent editor={editor} className={cx('border bg-white', readonly ? 'rounded-md' : 'rounded-b-md', frameClasses)} />
        </div>
    )
}
