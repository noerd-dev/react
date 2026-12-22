import { createMessages, download } from '../core/messages'

export type { FlashMessage } from '../core/messages'
export { download }

export const { messages: flashMessages, flash, remind, dismiss: dismissFlash, hold: holdFlash, release: releaseFlash, flashFromPage } = createMessages()
