import type { ComponentType, ReactNode } from 'react'
import type { FieldProps } from '../../core/types/detail'
import { __ } from '../../runtime/i18n'
import type { LookElementName } from '../../runtime/looks'
import {
    ContactElement,
    CurrencyElement,
    InputElement,
    RelationElement,
    ResolvedSelectElement,
    SelectElement,
    TextareaElement,
    TranslatableTextareaElement,
    TranslatableTextElement,
    type ElementProps,
    type ThemeLook,
} from './elements'
import { StackedRow, type FieldRowProps } from './rows'

const ELEMENTS: Record<LookElementName, ComponentType<ElementProps>> = {
    input: InputElement,
    'input-currency': CurrencyElement,
    'input-select': SelectElement,
    'input-textarea': TextareaElement,
    email: (props) => <ContactElement {...props} kind="email" />,
    phone: (props) => <ContactElement {...props} kind="phone" />,
    picklist: ResolvedSelectElement,
    'relation-field': RelationElement,
    'setup-collection-select': (props) => <ResolvedSelectElement {...props} emptyLabel={__('Please select')} />,
    'translatable-text': TranslatableTextElement,
    'translatable-textarea': TranslatableTextareaElement,
}

/** An element drawn in a look. */
export function elementOf(name: LookElementName, look: ThemeLook): ComponentType<FieldProps> {
    const Element = ELEMENTS[name]

    return function LookElement(props) {
        return <Element {...props} look={look} />
    }
}

export interface LookRowProps {
    row: FieldRowProps
    /** Draws the element, with its own label while the row shows none. */
    children: (labelled: boolean) => ReactNode
}

/** The row of a look around an element it does not draw; above a control the element shows its label itself. */
export function rowOf({ Row }: ThemeLook): ComponentType<LookRowProps> {
    return function LookRow({ row, children }) {
        return Row === StackedRow ? children(true) : <Row {...row}>{children(false)}</Row>
    }
}
