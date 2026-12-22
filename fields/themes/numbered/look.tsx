import type { ThemeLook } from '../../../components/detail/elements'
import { NumberedRow } from '../../../components/detail/rows'

/** A numbered row with the label before the control, square controls. */
export const look: ThemeLook = {
    Row: NumberedRow,
    input: 'h-9 py-1.5 ps-2 pe-2 block w-full rounded-none border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:border-dotted focus:border-zinc-700 focus:ring-0',
    choice: 'h-9 py-1 ps-2 pe-2 block w-full rounded-none border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm disabled:border-zinc-300 disabled:text-zinc-500 disabled:placeholder-zinc-400/70 focus:border-dotted focus:border-zinc-700 focus:ring-0',
    textarea:
        'py-1.5 ps-2 pe-2 leading-[1.375rem] block w-full rounded-none border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:border-dotted focus:border-zinc-700 focus:ring-0',
    currency: {
        input: 'h-9 py-1.5 text-right block w-full rounded-none border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm read-only:border-zinc-300 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:border-dotted focus:border-zinc-700 focus:ring-0',
        beforePadding: 'ps-7 pe-2',
        afterPadding: 'ps-2 pe-7',
        symbolBefore: 'pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2 text-sm text-zinc-500',
        symbolAfter: 'pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-sm text-zinc-500',
    },
    contact: 'ml-1 inline-flex h-9 shrink-0 items-center rounded-none border border-zinc-500 bg-white px-2 text-zinc-500 hover:text-zinc-700',
    translatableInput:
        'h-9 py-1.5 ps-2 pe-2 block w-full rounded-none border-sky-600 appearance-none border bg-sky-50/30 text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm read-only:border-sky-300/60 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:border-dotted focus:border-sky-700 focus:ring-0',
    translatableTextarea:
        'py-1.5 ps-2 pe-2 leading-[1.375rem] block w-full rounded-none border-sky-600 appearance-none border bg-sky-50/30 text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm read-only:border-sky-300/60 read-only:text-zinc-500 read-only:placeholder-zinc-400/70 focus:border-dotted focus:border-sky-700 focus:ring-0',
    relation: {
        input: 'h-9 cursor-pointer py-1.5 ps-2 pe-2 block w-full rounded-none border-zinc-500 appearance-none border bg-white text-base text-zinc-700 placeholder-zinc-500 aria-invalid:border-red-500 focus:outline-2 focus:-outline-offset-1 focus:outline-brand-border sm:text-sm focus:border-dotted focus:border-zinc-700 focus:ring-0',
        clear: 'ml-1 h-9 rounded-sm px-2 text-zinc-500 hover:text-zinc-700',
        search: 'ml-1 h-9 px-2',
    },
}
