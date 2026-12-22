import { useMemo } from 'react'
import NoerdDetail from '../detail/NoerdDetail'
import type { DetailData, WriteAnswer as WriteAnswerData } from '../detail/types'
import WriteAnswer from '../detail/WriteAnswer'
import SetupPage from '../setup/SetupPage'
import Button from '../ui/Button'
import { useSurface } from '../../hooks/useSurface'
import { __ } from '../../runtime/i18n'

/** The dialog of a resource: its form, or its answer once it ran. */
/**
 * `leave` is where a dialog shown as a browser page goes when its answer is closed (the form of its record); a modal just closes.
 */
export default function NoerdDialog({ detail, answer, previous, leave }: { detail: DetailData; answer: WriteAnswerData | null; previous?: WriteAnswerData | null; leave?: string | null }) {
    const surface = useSurface()
    // One object as long as nothing changed: the form follows its identity.
    const form = useMemo(() => (previous ? { ...detail, answer: previous } : detail), [detail, previous])

    if (answer) {
        return (
            <SetupPage
                title={detail.page.modalTitle}
                footer={
                    <Button type="button" onClick={() => surface.close(leave ?? null)}>
                        {__('Close')}
                    </Button>
                }
            >
                <WriteAnswer answer={answer} />
            </SetupPage>
        )
    }

    return <NoerdDetail detail={form} />
}
