import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render as renderElement } from '@testing-library/react'
import { testRecordForm } from '../testing/record-form'
import LanguageSwitch from '../fields/themes/default/language-switch'

/*
 | The language switch of a form: one button per language on the UI
 | library's Button, named by the language (aria-label) and pressed for the
 | one the form is edited in (aria-pressed). A single language offers no switch.
 */

const languages = [
    { code: 'de', name: 'Deutsch' },
    { code: 'en', name: 'English' },
]

afterEach(() => cleanup())

function render(field: Record<string, unknown>, language: string | null = 'en') {
    const { wrapper } = testRecordForm({}, { language })

    return renderElement(<LanguageSwitch field={{ name: 'language', ...field }} />, { wrapper }).container
}

describe('the language switch', () => {
    it("draws a button of the library per language and presses the form's one", () => {
        const buttons = Array.from(render({ languages }).querySelectorAll('button'))

        expect(buttons.map((button) => button.textContent?.trim())).toEqual(['DE', 'EN'])
        expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Deutsch', 'English'])
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
        buttons.forEach((button) => {
            expect(button.getAttribute('data-slot')).toBe('button')
            expect(button.getAttribute('type')).toBe('button')
        })
    })

    it('marks the selected language', () => {
        const [german, english] = Array.from(render({ languages }).querySelectorAll('button'))

        expect(english.classList).toContain('underline')
        expect(german.classList).not.toContain('underline')
    })

    it('offers no switch for a single language', () => {
        expect(render({ languages: [languages[0]] }).querySelector('[data-noerd-language-switch]')).toBeNull()
    })
})
