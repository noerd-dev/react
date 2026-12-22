import type { InputHTMLAttributes } from 'react'
import { cx } from '../../runtime/cx'
import { __ } from '../../runtime/i18n'

/**
 * A native file input under a button of its own: the browser words its button in the language of the browser.
 * `empty` says that no file is chosen; while `busy` it opens nothing.
 */
export default function FileChooser({ empty, busy, className, ...input }: { empty: boolean; busy: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'title' | 'onClick'>) {
    return (
        <div
            data-noerd-file-chooser
            className={cx(
                'has-[input:focus-visible]:ring-brand-border relative flex h-10 w-full items-center gap-4 rounded-lg border border-zinc-200 bg-white ps-3 pe-3 text-base text-zinc-700 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 sm:text-sm',
                { 'opacity-60': busy || !!input.disabled },
                className,
            )}
        >
            <span aria-hidden="true" className="shrink-0 rounded bg-zinc-100 px-4 py-1 text-sm font-medium">
                {input.multiple ? __('Choose files') : __('Choose file')}
            </span>
            {empty && (
                <span aria-hidden="true" className="truncate text-zinc-500">
                    {__('No file chosen')}
                </span>
            )}
            <input
                {...input}
                type="file"
                title=""
                aria-disabled={busy || undefined}
                onClick={(event) => busy && event.preventDefault()}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0 file:cursor-pointer disabled:cursor-default aria-disabled:cursor-default"
            />
        </div>
    )
}
