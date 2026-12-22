import { __ } from '../../../runtime/i18n'
import { useFieldContext } from '../../../components/ui/context'
import { useField } from '../../../hooks/useDetailForm'
import InputError from '../../../components/ui/InputError'
import HelpTooltip from '../../../components/ui/HelpTooltip'
import CheckboxControl from '../../../components/ui/CheckboxControl'
import { isTrue } from '../../../components/detail/fields/checkbox-binding'
import type { FieldProps } from '../../../components/detail/types'

/** A raw label, since its classes differ from InputLabel. */
export default function Checkbox(props: FieldProps) {
    const { model, setModel, label, required, readonly, control, error } = useField(props)
    const checked = isTrue(model)

    // The block's field context carries the helpText the server trimmed and translated.
    const helpText = useFieldContext()?.helpText ?? null

    return (
        <div className="mt-auto flex h-full">
            <div className="relative my-auto flex items-start">
                <div className="flex h-6 items-center">
                    <CheckboxControl
                        {...control}
                        value={checked}
                        onChange={(next: boolean) => setModel(next)}
                        disabled={readonly}
                        className="text-brand-primary focus:ring-brand-border h-4 w-4 rounded-sm border border-gray-300"
                    />
                </div>
                <div className="ml-3 text-sm leading-6">
                    <label htmlFor={control.id} className="font-medium text-gray-900">
                        {__(label)}
                        {required && <span className="text-red-500">*</span>}
                        {helpText && <HelpTooltip text={helpText} />}
                    </label>
                </div>
            </div>

            <InputError {...error} className="mt-2" />
        </div>
    )
}
