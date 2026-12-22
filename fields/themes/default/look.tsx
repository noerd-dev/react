import type { ThemeLook } from '../../../components/detail/elements'
import { StackedRow } from '../../../components/detail/rows'

/** The label above the control, rounded controls with room around them. */
export const look: ThemeLook = {
    Row: StackedRow,
    input: 'h-8 py-2 ps-3 pe-3 block w-full rounded-lg border-zinc-500 leading-[1.375rem] shadow-xs appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 read-only:shadow-none focus:ring-brand-border focus:ring-2 focus:ring-offset-2',
    choice: 'h-8 py-1 ps-3 pe-3 block w-full rounded-lg border-zinc-500 leading-[1.375rem] shadow-xs appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm disabled:border-zinc-300 disabled:text-zinc-500 disabled:placeholder-zinc-400/70 disabled:shadow-none focus:ring-brand-border focus:ring-2 focus:ring-offset-2',
    textarea:
        'py-2 ps-3 pe-3 block w-full rounded-lg border-zinc-500 leading-[1.375rem] shadow-xs appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 read-only:shadow-none focus:ring-brand-border focus:ring-2 focus:ring-offset-2',
    currency: {
        input: 'h-8 py-2 text-right block w-full rounded-lg border-zinc-500 leading-[1.375rem] shadow-xs appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 read-only:shadow-none focus:ring-brand-border focus:ring-2 focus:ring-offset-2',
        beforePadding: 'ps-8 pe-3',
        afterPadding: 'ps-3 pe-8',
        symbolBefore: 'pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-zinc-500',
        symbolAfter: 'pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-zinc-500',
    },
    contact: 'ml-1 inline-flex h-8 shrink-0 items-center rounded-lg border border-zinc-500 bg-white px-2 text-zinc-500 shadow-xs hover:text-zinc-700',
    translatableInput:
        'h-8 py-2 ps-3 pe-3 block w-full rounded-lg border-sky-600 leading-[1.375rem] shadow-xs appearance-none border bg-sky-50/30 text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-sky-300/60 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 read-only:shadow-none focus:ring-2 focus:ring-sky-300 focus:ring-offset-2',
    translatableTextarea:
        'py-2 ps-3 pe-3 block w-full rounded-lg border-sky-600 leading-[1.375rem] shadow-xs appearance-none border bg-sky-50/30 text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm read-only:border-sky-300/60 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 read-only:shadow-none focus:ring-2 focus:ring-sky-300 focus:ring-offset-2',
    relation: {
        input: 'h-8 cursor-pointer py-2 ps-3 pe-3 block w-full rounded-lg border-zinc-500 leading-[1.375rem] shadow-xs appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-none sm:text-sm shadow-none focus:ring-brand-border focus:ring-2 focus:ring-offset-2',
        clear: 'ml-1 h-8 rounded-sm px-2 text-zinc-500 hover:text-zinc-700',
        search: 'ml-1 h-8 rounded px-4',
    },
}
