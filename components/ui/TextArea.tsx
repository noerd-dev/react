import type { ComponentProps } from 'react'
import { Textarea } from '@ui-sdk/react/textarea'
import { useNativeTextModel } from './text-model'

/** A bare multi-line text field on the UI library's Textarea, bound like a native textarea with v-model: `value` + `onChange`. */
export default function TextArea({
    value,
    onChange,
    ...attrs
}: Omit<ComponentProps<typeof Textarea>, 'value' | 'defaultValue' | 'onChange' | 'onValueChange'> & {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    value?: any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onChange?: (value: any) => void
}) {
    const { shown, change, composed } = useNativeTextModel(value, onChange, () => false, attrs.name ?? attrs.id)

    return <Textarea {...attrs} value={shown} onValueChange={(next, details) => change(next, details)} onCompositionEnd={(event) => composed(event.currentTarget.value)} />
}
