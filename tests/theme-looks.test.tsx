import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import DetailField from '../components/detail/DetailField'
import { resolveFieldRow } from '../components/detail/fieldResolver'
import { InlineRow, StackedRow } from '../components/detail/rows'
import type { FieldProps } from '../components/detail/types'
import registerCore from '../noerd-module'
import { expandLooks, LOOK_ELEMENTS } from '../runtime/looks'
import { noerd } from '../runtime/registry'
import { testRecordForm } from '../testing/record-form'
import { looks } from './theme-support'

/* A theme is its look: registering a `look.tsx` is all a project does, and a file beside it replaces one element. */

const look = (Row: typeof StackedRow, input: string) => () => Promise.resolve({ look: { ...looks.default, Row, input } })
const own = ({ field }: FieldProps) => <i>own {field.label}</i>
const card = ({ field }: FieldProps) => <b>card[{field.label}]</b>

beforeAll(() => {
    registerCore(noerd)
    noerd.fields.registerGlob(
        {
            './fields/themes/zz-inline/look.tsx': look(InlineRow, 'zz-inline-input'),
            './fields/themes/zz-inline/phone.tsx': () => Promise.resolve({ default: own }),
            './fields/themes/zz-stacked/look.tsx': look(StackedRow, 'zz-stacked-input'),
        },
        { prefix: 'noerd' },
    )
    noerd.fields.register('zz::card', card)
})

afterEach(cleanup)

const entry = (theme: string, element: string, { module = 'noerd', span = 6 } = {}) =>
    ({ name: 'zz_name', element, module, theme, type: 'x', span, field: { name: 'zz_name', label: 'Grade' }, extra: {}, context: null }) as never

function draw(...of: Parameters<typeof entry>) {
    const { wrapper } = testRecordForm({ zz_name: null })

    return render(<DetailField entry={entry(...of)} />, { wrapper }).container
}

describe('the look of a theme', () => {
    it('stands for every element it draws and its row, but not for a file beside it', () => {
        const phone = vi.fn()
        const files = expandLooks({ './themes/zz/look.tsx': vi.fn(), './themes/zz/phone.tsx': phone, './zz/look.tsx': vi.fn() })

        expect(Object.keys(files).sort()).toEqual(['./zz/look.tsx', ...['row', ...LOOK_ELEMENTS].map((name) => `./themes/zz/${name}.tsx`)].sort())
        expect(files['./themes/zz/phone.tsx']).toBe(phone)
    })

    it('loads with the first field that needs it', async () => {
        const load = vi.fn(look(StackedRow, 'zz-lazy-input'))
        noerd.fields.registerGlob({ './fields/themes/zz-lazy/look.tsx': load }, { prefix: 'noerd' })
        expect(load).not.toHaveBeenCalled()

        const container = draw('zz-lazy', 'input')
        await waitFor(() => expect(container.querySelector('input.zz-lazy-input')).not.toBeNull())
    })

    it('draws the elements in its classes', async () => {
        const container = draw('zz-inline', 'input')

        await waitFor(() => expect(container.querySelector('input')?.className).toBe('zz-inline-input'))
    })

    it('gives way to an element of the theme', async () => {
        const container = draw('zz-inline', 'phone')

        await waitFor(() => expect(container.innerHTML).toBe('<i>own Grade</i>'))
    })

    it('gives way to an element the project registers later', async () => {
        noerd.fields.registerGlob({ './fields/themes/compact/email.tsx': () => Promise.resolve({ default: own }) }, { prefix: 'noerd', override: true })
        const container = draw('compact', 'email')

        await waitFor(() => expect(container.innerHTML).toBe('<i>own Grade</i>'))
    })
})

describe('an element the theme does not draw', () => {
    it.each(['zz-inline', 'compact', 'numbered'])('stands in the row of the theme, which shows the label (%s)', async (theme) => {
        const container = draw(theme, 'card', { module: 'zz' })

        await waitFor(() => expect(container.querySelector('b')?.textContent).toBe('card[]'))
        expect(container.querySelector('label')?.textContent).toBe('Grade')
    })

    it('keeps its own label where the theme puts it above the control', async () => {
        const container = draw('zz-stacked', 'card', { module: 'zz' })

        await waitFor(() => expect(container.innerHTML).toBe('<b>card[Grade]</b>'))
    })

    it('has no row in the default theme, in a theme without a look and as a whole row of a module', () => {
        expect(resolveFieldRow(entry('default', 'card', { module: 'zz' }))).toBeUndefined()
        expect(resolveFieldRow(entry('zz-unknown', 'card', { module: 'zz' }))).toBeUndefined()
        expect(resolveFieldRow(entry('compact', 'card', { module: 'zz', span: 12 }))).toBeUndefined()
        expect(resolveFieldRow(entry('compact', 'rich-text', { span: 12 }))).toBeDefined()
        expect(resolveFieldRow(entry('compact', 'input'))).toBeUndefined()
    })
})
