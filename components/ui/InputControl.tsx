import { useCallback, type ComponentProps, type Ref } from 'react'
import { Input } from '@ui-sdk/react/input'
import { useLatest } from '../../runtime/host'
import { useNativeTextModel } from './text-model'

/** A bare text input on the UI library's Input, bound like a native input with v-model: `value` + `onChange`. */
export default function InputControl({
    value,
    onChange,
    onCommit,
    ref,
    ...attrs
}: Omit<ComponentProps<typeof Input>, 'value' | 'defaultValue' | 'onChange' | 'onValueChange'> & {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    value?: any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onChange?: (value: any) => void
    /** The entered text once the person leaves the field or presses Enter: for a value stored on its own. */
    onCommit?: (value: string) => void
    ref?: Ref<HTMLInputElement>
}) {
    const { shown, change, composed } = useNativeTextModel(value, onChange, () => attrs.type === 'number', attrs.name ?? attrs.id)

    const commit = useLatest(onCommit)
    const attach = useCallback(
        (element: HTMLInputElement | null) => {
            const committed = (): void => commit.current?.(element?.value ?? '')
            // React reports `input` as onChange; the native `change` is the committed value.
            element?.addEventListener('change', committed)

            if (typeof ref === 'function') {
                ref(element)
            } else if (ref) {
                ref.current = element
            }

            return () => {
                element?.removeEventListener('change', committed)

                if (typeof ref === 'function') {
                    ref(null)
                } else if (ref) {
                    ref.current = null
                }
            }
        },
        [ref, commit],
    )

    return <Input {...attrs} ref={attach} value={shown} onValueChange={(next, details) => change(next, details)} onCompositionEnd={(event) => composed(event.currentTarget.value)} />
}
