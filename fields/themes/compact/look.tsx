import type { ThemeLook } from '../../../components/detail/elements'
import { InlineRow } from '../../../components/detail/rows'

/** The label to the left, low controls close together. */
export const look: ThemeLook = {
    Row: InlineRow,
    input: 'h-7 py-1 ps-2 pe-2 block w-full rounded-sm border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:ring-brand-border focus:ring-1',
    choice: 'h-7 py-0.5 ps-2 pe-2 block w-full rounded-sm border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm disabled:border-zinc-300 disabled:text-zinc-500 disabled:placeholder-zinc-400/70 focus:ring-brand-border focus:ring-1',
    textarea:
        'py-1 ps-2 pe-2 leading-[1.375rem] block w-full rounded-sm border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:ring-brand-border focus:ring-1',
    currency: {
        input: 'h-7 py-1 text-right block w-full rounded-sm border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:ring-brand-border focus:ring-1',
        beforePadding: 'ps-7 pe-2',
        afterPadding: 'ps-2 pe-7',
        symbolBefore: 'pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2 text-sm text-zinc-500',
        symbolAfter: 'pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-sm text-zinc-500',
    },
    contact: 'ml-1 inline-flex h-7 shrink-0 items-center rounded-sm border border-zinc-500 bg-white px-1.5 text-zinc-500 hover:text-zinc-700',
    translatableInput:
        'h-7 py-1 ps-2 pe-2 block w-full rounded-sm border-sky-600 appearance-none border bg-sky-50/30 text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-sky-300/60 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:ring-1 focus:ring-sky-300',
    translatableTextarea:
        'py-1 ps-2 pe-2 leading-[1.375rem] block w-full rounded-sm border-sky-600 appearance-none border bg-sky-50/30 text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-sky-300/60 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:ring-1 focus:ring-sky-300',
    relation: {
        input: 'h-7 cursor-pointer py-1 ps-2 pe-2 block w-full rounded-sm border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm focus:ring-brand-border focus:ring-1',
        clear: 'ml-1 h-7 rounded-sm px-2 text-zinc-500 hover:text-zinc-700',
        search: 'ml-1 h-7 rounded-sm px-2',
    },
}
