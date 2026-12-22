import { test as base, type Locator, type Page } from 'playwright/test'

/** The screens of the specification, as a person meets them: by role and label, never by the markup of a framework. */
export class Tasks {
    constructor(readonly page: Page) {}

    /** The specification's rows, and the person signed in or not. */
    async start(as: 'member' | 'guest' = 'member'): Promise<void> {
        await this.page.context().request.get(`/_spec/start?as=${as}`)
    }

    async open(path = '/spec-tasks'): Promise<void> {
        await this.page.goto(path)
    }

    /** The rows of records, without the headings and the total. */
    get rows(): Locator {
        return this.page.getByRole('row').filter({ has: this.page.getByRole('checkbox', { name: /^Select row/ }) })
    }

    titles(): Promise<string[]> {
        return this.rows.getByRole('textbox', { name: 'Title' }).evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value))
    }

    /** Open a record by a cell nobody types into. */
    async openRecord(status: 'Open' | 'Done'): Promise<Locator> {
        await this.page.getByRole('cell', { name: status, exact: true }).first().click()

        return this.dialog('Task')
    }

    dialog(name: string): Locator {
        return this.page.getByRole('dialog', { name, exact: true })
    }

    message(text: string): Locator {
        return this.page.getByText(text, { exact: true })
    }
}

export const test = base.extend<{ tasks: Tasks }>({
    tasks: async ({ page }, use) => {
        const tasks = new Tasks(page)
        await tasks.start()
        await use(tasks)
    },
})

export { expect } from 'playwright/test'
