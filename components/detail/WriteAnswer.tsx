import { __ } from '../../runtime/i18n'
import type { WriteAnswer as WriteAnswerData } from './types'

/** What a write said once (`RecordAnswer`), a secret line included. */
export default function WriteAnswer({ answer }: { answer: WriteAnswerData }) {
    return (
        <div className="mb-6 max-w-2xl space-y-3 rounded-md border border-green-200 bg-green-50 p-4" data-noerd-write-answer>
            {answer.message && <p className="text-sm text-green-900">{answer.message}</p>}
            {answer.lines.length > 0 && (
                <dl className="space-y-2">
                    {answer.lines.map((line, index) => (
                        <div key={index} className="rounded-md border border-green-200 bg-white px-3 py-2 text-sm">
                            <dt className="font-medium text-gray-900">{line.label}</dt>
                            <dd className={line.secret ? 'font-mono text-gray-900 select-all' : 'text-gray-600'}>{line.value}</dd>
                        </div>
                    ))}
                </dl>
            )}
            {answer.lines.some((line) => line.secret) && <p className="text-xs text-gray-600">{__('Shown only once — hand it on now.')}</p>}
        </div>
    )
}
