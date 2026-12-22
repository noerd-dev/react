import { createSendAction, type PostAction } from '../core/actions'
import { flash, flashFromPage } from './flash'
import { refusalText, requestJson } from './frameWrite'
import { host } from './host'

export type { ActionAnswer, ActionOptions } from '../core/actions'
export { refusalText }

/** An action sent with another method (`delete` of a tag, of a folder). */
export const sendAction = createSendAction({
    host,
    flash,
    flashFromPage,
    requestJson: (...request) => requestJson(...request),
    refusalText: (...refusal) => refusalText(...refusal),
})

export const postAction: PostAction = (url, data, options) => sendAction('post', url, data, options)
