import { lazy, Suspense, type LabelHTMLAttributes, type ReactNode } from 'react'
import { __ } from '../../runtime/i18n'
import { cx } from '../../runtime/cx'
import { useFieldContext } from './context'

// Loaded only when a label shows a hint: the tooltip pulls in the UI library.
const HelpTooltip = lazy(() => import('./HelpTooltip'))

/** `helpText`, `translatable` and `highlighted` fall back to the field context of the surrounding block. */
export default function InputLabel({
    value = null,
    required = false,
    helpText = null,
    translatable = null,
    highlighted = null,
    className,
    children,
    ...attrs
}: Omit<LabelHTMLAttributes<HTMLLabelElement>, 'value'> & {
    value?: string | null | undefined
    required?: boolean | undefined
    helpText?: string | null | undefined
    translatable?: boolean | null | undefined
    highlighted?: boolean | null | undefined
    children?: ReactNode | undefined
}) {
    const context = useFieldContext()

    const resolvedHelpText = helpText || context?.helpText || null
    const resolvedTranslatable = translatable ?? !!context?.translatable
    const resolvedHighlighted = highlighted ?? !!context?.highlighted

    return (
        <label {...attrs} className={cx('block font-semibold text-sm leading-6 text-gray-700 pb-2', className)}>
            {value !== null && value !== undefined ? value : children}
            {required && (
                <>
                    {' '}
                    <span className="text-red-500">*</span>
                </>
            )}
            <Suspense fallback={null}>
                {resolvedHelpText && <HelpTooltip text={__(resolvedHelpText)} />}
                {resolvedTranslatable && (
                    <HelpTooltip
                        icon="languages"
                        iconClass="text-sky-500 hover:text-sky-700"
                        text={__('This field is translatable. The value belongs to the language selected in the language switcher.')}
                    />
                )}
                {resolvedHighlighted && <HelpTooltip icon="sparkles" iconClass="text-amber-500 hover:text-amber-600" text={__('This value was proposed for you. Check it before saving.')} />}
            </Suspense>
        </label>
    )
}
