import { useField } from '../../../hooks/useDetailForm'
import NumberedRow from '../../../components/detail/NumberedRow'
import CheckboxControl from '../../../components/ui/CheckboxControl'
import { isTrue } from '../../../components/detail/fields/checkbox-binding'
import type { FieldProps } from '../../../components/detail/types'

/** The row label names the field; the slot shows only the checkbox. */
export default function Checkbox(props: FieldProps) {
    const { model, setModel, readonly, control, row } = useField(props)
    const checked = isTrue(model)

    return (
        <NumberedRow {...row}>
            <div className="flex h-9 items-center">
                <CheckboxControl
                    {...control}
                    value={checked}
                    onChange={(next: boolean) => setModel(next)}
                    disabled={readonly}
                    className="text-brand-primary focus:ring-brand-border h-4 w-4 rounded-none border border-zinc-500"
                />
            </div>
        </NumberedRow>
    )
}
