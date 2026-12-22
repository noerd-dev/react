import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip'
import { POPUP_ATTRIBUTE } from '../../core/popup'
import { cx } from '../../runtime/cx'
import Icon from './Icon'
import { useBesideTabIndex } from './context'

/** How long the pointer rests on the icon before the hint opens. */
const OPEN_DELAY = 100

/** Marks the hint as a popup: keys and focus inside it belong to it, never to the page or list beneath. */
const popupAttributes = { [POPUP_ATTRIBUTE]: '' }

/** The question mark next to a field label; Escape closes only the hint, never the modal around it. */
export default function HelpTooltip({ text = null, icon = 'circle-question-mark', iconClass = 'text-gray-400 hover:text-gray-600' }: { text?: string | null; icon?: string; iconClass?: string }) {
    const tabIndex = useBesideTabIndex()
    const helpText = String(text ?? '').trim()

    if (helpText === '') {
        return null
    }

    // The hint sits inside <label for="…">: a click on the icon or on the hint must not reach the
    // labelled control (focus an input, toggle a checkbox). The wrapper cancels the click after the
    // button handled it; cancelling it on the button itself would skip the library's toggle. The
    // empty title keeps a truncating label's own title from covering the hint.
    return (
        <span
            className="inline-flex align-middle"
            title=""
            onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
            }}
        >
            <Tooltip toggleable type="label" delay={OPEN_DELAY}>
                <TooltipTrigger
                    {...(tabIndex === undefined ? {} : { tabIndex })}
                    className={cx('focus-visible:ring-brand-border ms-1 inline-flex shrink-0 cursor-help rounded-full align-middle focus:outline-none focus-visible:ring-2', iconClass)}
                >
                    <Icon name={icon} className="size-4" />
                </TooltipTrigger>
                <TooltipContent
                    {...popupAttributes}
                    side="top"
                    sideOffset={6}
                    collisionPadding={4}
                    className="max-w-xs rounded-md bg-gray-900 px-2.5 py-1.5 text-start text-xs leading-snug font-normal tracking-normal whitespace-normal normal-case text-white shadow-lg transition-opacity duration-100 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:opacity-0 motion-reduce:transition-none"
                >
                    {helpText}
                </TooltipContent>
            </Tooltip>
        </span>
    )
}
