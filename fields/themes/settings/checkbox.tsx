import { __ } from '../../../runtime/i18n'
import { useField } from '../../../hooks/useDetailForm'
import InputError from '../../../components/ui/InputError'
import Toggle from '../../../components/ui/Toggle'
import { isTrue } from '../../../components/detail/fields/checkbox-binding'
import type { FieldProps } from '../../../components/detail/types'

/** A yes/no setting is a switch; the helpText is the row description. */
export default function Checkbox(props: FieldProps) {
    const { model, setModel, label, readonly, control, error } = useField(props)
    const checked = isTrue(model)

    return (
        <div>
            <Toggle
                {...control}
                value={checked}
                onChange={(next: unknown) => setModel(next)}
                label={__(label)}
                description={props.field.helpText ? __(props.field.helpText) : null}
                disabled={readonly}
            />

            <InputError {...error} className="mt-2" />
        </div>
    )
}
