import { useState } from 'react'

export interface Rows<T> {
    /** The React key of a row: it stays with the row when others are moved or removed, and is never sent. */
    keyOf(index: number): number
    add(row: T): void
    change(index: number, changes: Partial<T>): void
    remove(index: number): void
    /** Moves a row by a number of places; nothing happens past either end. */
    move(index: number, by: number): void
}

/** The rows a person edits as a table: `write` takes the whole list after each step. */
export function useRows<T>(rows: T[], write: (rows: T[]) => void): Rows<T> {
    const [keys] = useState(() => ({ list: [] as number[], next: 0 }))

    function fill(): void {
        while (keys.list.length < rows.length) {
            keys.list.push(keys.next++)
        }
        keys.list.length = rows.length
    }

    fill()

    return {
        keyOf: (index) => keys.list[index] ?? index,
        add(row) {
            fill()
            keys.list.push(keys.next++)
            write([...rows, row])
        },
        change: (index, changes) => write(rows.map((row, at) => (at === index ? { ...row, ...changes } : row))),
        remove(index) {
            fill()
            keys.list.splice(index, 1)
            write(rows.filter((_, at) => at !== index))
        },
        move(index, by) {
            const row = rows[index]
            const target = index + by

            if (row === undefined || by === 0 || target < 0 || target >= rows.length) {
                return
            }

            fill()
            const next = rows.filter((_, at) => at !== index)
            next.splice(target, 0, row)
            keys.list.splice(target, 0, ...keys.list.splice(index, 1))
            write(next)
        },
    }
}
