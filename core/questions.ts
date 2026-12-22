import { reactivity, type Cell } from './reactivity'

/** The question a person answers before something runs, drawn by the dialog of the modal stack. */
export interface Question {
    text: string
    /** Yes cannot be taken back: the focus stands on Cancel. */
    destructive?: boolean
    answer: (yes: boolean) => void
}

export interface Questions {
    question: Cell<Question | null>
    /** A mounted dialog; a page without one falls back to the question of the browser. */
    hostQuestions(): () => void
    /** Ask before something runs; without a question the answer is yes. */
    ask(text: string | null | undefined, options?: { destructive?: boolean }): Promise<boolean>
}

export function createQuestions(): Questions {
    const question = reactivity.cell<Question | null>(null)
    let hosts = 0

    return {
        question,
        hostQuestions: () => {
            hosts++

            return () => void hosts--
        },
        ask: (text, options = {}) => {
            if (!text) {
                return Promise.resolve(true)
            }
            if (hosts === 0) {
                return Promise.resolve(window.confirm(text))
            }

            question.value?.answer(false)

            return new Promise((resolve) => {
                question.value = {
                    text,
                    destructive: options.destructive ?? false,
                    answer: (yes) => {
                        question.value = null
                        resolve(yes)
                    },
                }
            })
        },
    }
}
