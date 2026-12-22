import { createFrameRequests } from '../core/requests'
import { host } from './host'
import { leaveUnlessUnsaved } from './leaving'

/** The browser page has to load anew: new assets, or another tenant; input that is not saved keeps it. */
export { leaveUnlessUnsaved as leave }

export const { transport, requestFrame } = createFrameRequests(host)
