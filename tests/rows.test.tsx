import { afterEach, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { useRows } from '../hooks/useRows'

/* The rows of an editable table. */

afterEach(cleanup)

const table = (names: string[]) =>
    renderHook(() => {
        const [rows, setRows] = useState(names.map((name) => ({ name })))
        const edit = useRows(rows, setRows)

        return { rows: rows.map((row, index) => `${edit.keyOf(index)}:${row.name}`), edit }
    })

it('keeps the key of a row while others are moved, removed and added', () => {
    const { result } = table(['a', 'b', 'c'])

    act(() => result.current.edit.move(2, -2))
    expect(result.current.rows).toEqual(['2:c', '0:a', '1:b'])

    act(() => result.current.edit.remove(1))
    act(() => result.current.edit.add({ name: 'd' }))
    expect(result.current.rows).toEqual(['2:c', '1:b', '3:d'])

    act(() => result.current.edit.change(1, { name: 'B' }))
    expect(result.current.rows).toEqual(['2:c', '1:B', '3:d'])
})

it('moves no row past an end', () => {
    const { result } = table(['a', 'b'])

    act(() => result.current.edit.move(0, -1))
    act(() => result.current.edit.move(1, 1))
    expect(result.current.rows).toEqual(['0:a', '1:b'])
})
