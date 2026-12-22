import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { reactivity } from '../core/reactivity'
import type { FieldConfig } from '../core/types/detail'
import { useField, type RecordForm } from '../hooks/useDetailForm'
import { useCore, useCoreView, useView } from '../runtime/host'
import { testRecordForm } from '../testing/record-form'

/*
 | What a component of a module sees of the state of the core: every change of
 | its own state and none of another. The same tests run with the React Compiler
 | (npm run test:compiled), which keeps a result until its inputs are other ones.
 */

afterEach(cleanup)

/** Reads another field and the errors of its rows through functions of the form. */
function Dependent({ field }: { field: FieldConfig }) {
    const { form, name } = useField({ field })
    const country = form.get('country')
    const refused = (index: number): string[] => form.errors[`${name}.${index}`] ?? []

    return (
        <div>
            <output data-testid="get">{String(country)}</output>
            <output data-testid="values">{String(form.values.country)}</output>
            <output data-testid="refused">{refused(0).join()}</output>
            <Below form={form} />
        </div>
    )
}

function Below({ form }: { form: RecordForm }) {
    return <output data-testid="below">{String(form.get('country'))}</output>
}

const rows = { name: 'rows', label: 'Rows' } as FieldConfig

describe('the state of a form', () => {
    it('reaches a field that depends on another one, and what stands below it', async () => {
        const { form, wrapper } = testRecordForm({ country: 'DE', rows: [] })
        render(<Dependent field={rows} />, { wrapper })

        await act(async () => form.set('country', 'AT'))

        expect(screen.getByTestId('get').textContent).toBe('AT')
        expect(screen.getByTestId('values').textContent).toBe('AT')
        expect(screen.getByTestId('below').textContent).toBe('AT')
    })
})

describe('a state of the core', () => {
    it('re-renders only the components of the state that changed', async () => {
        const first = reactivity.scope(() => ({ count: reactivity.cell(0) }))[0]
        const second = reactivity.scope(() => ({ count: reactivity.cell(0) }))[0]
        const drawn = { first: 0, second: 0 }

        function Count({ name, state }: { name: 'first' | 'second'; state: typeof first }) {
            const { count } = useView(state)
            drawn[name]++

            return <output data-testid={name}>{count.value}</output>
        }

        render(
            <>
                <Count name="first" state={first} />
                <Count name="second" state={second} />
            </>,
        )

        await act(async () => void (first.count.value = 5))

        expect(screen.getByTestId('first').textContent).toBe('5')
        expect(drawn).toEqual({ first: 2, second: 1 })
    })

    it('counts what it creates later as its own', async () => {
        function Later() {
            const state = useCore(() => {
                const entries: Record<string, { open: boolean }> = {}
                const own = { entry: (name: string) => (entries[name] ??= reactivity.within(own, () => reactivity.object({ open: false }))) }

                return own
            })
            const entry = useView(state.entry('a'))

            return <button onClick={() => (state.entry('a').open = true)}>{entry.open ? 'open' : 'closed'}</button>
        }

        render(<Later />)
        fireEvent.click(screen.getByRole('button'))

        expect(screen.getByRole('button').textContent).toBe('open')
    })

    it('reads the live value through an object handed out before', async () => {
        const seen: string[] = []

        function Sender() {
            const state = useCoreView(() => reactivity.object({ answer: 'none' }))

            async function send(): Promise<void> {
                await Promise.resolve()
                state.answer = 'stored'
                await Promise.resolve()
                seen.push(state.answer)
            }

            return <button onClick={() => void send()}>{state.answer}</button>
        }

        render(<Sender />)
        await act(async () => void fireEvent.click(screen.getByRole('button')))

        expect(seen).toEqual(['stored'])
        expect(screen.getByRole('button').textContent).toBe('stored')
    })
})
