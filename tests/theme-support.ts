import { elementOf } from '../components/detail/look'
import { look as compact } from '../fields/themes/compact/look'
import { look as standard } from '../fields/themes/default/look'
import { look as numbered } from '../fields/themes/numbered/look'
import type { LookElementName } from '../runtime/looks'

export const looks = { default: standard, compact, numbered }

export type LookName = keyof typeof looks

export const lookNames = Object.keys(looks) as LookName[]

/** An element as a theme draws it, without the registry around it. */
export const themed = (name: LookElementName, theme: LookName = 'default') => elementOf(name, looks[theme])
