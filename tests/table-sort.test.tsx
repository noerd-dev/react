import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ListColumn } from '../components/list/types'

const sortBy = vi.hoisted(() => vi.fn())

vi.mock('../components/list/context', () => ({ useListContext: () => ({ sortBy }) }))

const { default: TableSort } = await import('../components/table/TableSort')

afterEach(cleanup)

function header(column: Partial<ListColumn>, sortField = 'id', sortAsc = true): HTMLElement {
    const props = { column: { field: 'name', label: 'Name', type: 'text', align: 'left', sortable: false, filter: null, ...column } as ListColumn, sortField, sortAsc }
    const { container } = render(
        <table>
            <thead>
                <tr>
                    <TableSort {...props} />
                </tr>
            </thead>
        </table>,
    )

    return container.querySelector('th')!
}

function width(column: Partial<ListColumn>): string {
    return header(column).style.width
}

describe('the width of a list column', () => {
    it('is its share of the table', () => {
        expect(width({ widthPercent: 25 })).toBe('25%')
    })

    it('is that of its content without a share', () => {
        expect(width({ field: 'action', label: '', widthPercent: 0 })).toBe('1px')
    })
})

describe('the sort button of a list column', () => {
    it('is one control holding the label and the chevron', () => {
        const buttons = header({ sortable: true }).querySelectorAll('button')

        expect(buttons).toHaveLength(1)
        expect(buttons[0]!.textContent).toBe('Name')

        fireEvent.click(buttons[0]!.querySelector('svg')!)
        expect(sortBy).toHaveBeenCalledExactlyOnceWith('name')
    })

    it.each([
        [true, 'ascending', 'lucide-chevron-up'],
        [false, 'descending', 'lucide-chevron-down'],
    ])('shows the direction of the active sort (ascending: %s)', (sortAsc, ariaSort, icon) => {
        const th = header({ sortable: true }, 'name', sortAsc)

        expect(th.getAttribute('aria-sort')).toBe(ariaSort)
        expect(th.querySelector('svg')!.classList).toContain(icon)
        expect(th.querySelector('svg')!.classList).not.toContain('[@media(hover:hover)]:opacity-0')
    })

    it('only hints at the sort while another column is sorted', () => {
        const th = header({ sortable: true }, 'id', false)

        expect(th.getAttribute('aria-sort')).toBe('none')
        expect(Array.from(th.querySelector('svg')!.classList)).toEqual(expect.arrayContaining(['lucide-chevron-up', '[@media(hover:hover)]:opacity-0']))
    })

    it('is missing in a column that cannot be sorted', () => {
        const th = header({})

        expect(th.querySelector('button')).toBeNull()
        expect(th.querySelector('svg')).toBeNull()
        expect(th.getAttribute('aria-sort')).toBeNull()
    })
})
