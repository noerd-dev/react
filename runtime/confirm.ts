import { createQuestions, type Question } from '../core/questions'

export type { Question }

const questions = createQuestions()

/** The open question; a component reads it with `useWatched(() => question.value)`. */
export const question = questions.question
export const { hostQuestions, ask } = questions
