import NoerdDialog from '../../components/action/NoerdDialog'
import type { DetailData, WriteAnswer } from '../../components/detail/types'

/** The dialog of a resource (`{base}.dialog`, `{base}.type-dialog`). */
export default function Dialog({ detail, answer, previous, leave }: { detail: DetailData; answer: WriteAnswer | null; previous?: WriteAnswer | null; leave?: string | null }) {
    return <NoerdDialog detail={detail} answer={answer} previous={previous ?? null} leave={leave ?? null} />
}
