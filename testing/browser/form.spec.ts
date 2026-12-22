import { expect, test } from './tasks'

test('a new record is written in a modal and shows in the list beneath', async ({ page, tasks }) => {
    await tasks.open()
    await page
        .getByRole('button', { name: 'New Task' })
        .or(page.getByRole('link', { name: 'New Task' }))
        .click()

    const form = tasks.dialog('Task')
    await expect(form.getByLabel('Amount')).toHaveValue('1')
    await form.getByLabel('Amount').fill('8')
    await form.getByRole('button', { name: 'Save' }).click()

    // The refusal names its field, and nothing entered is lost.
    await expect(form.getByText('The Title field is required.')).toBeVisible()
    await expect(form.getByLabel('Amount')).toHaveValue('8')

    await form.getByLabel(/^Title/).fill('Review')
    await form.getByRole('button', { name: 'Save' }).click()
    await expect(tasks.rows).toHaveCount(4)
    expect(await tasks.titles()).toContain('Review')
})

test('a form on a page of its own keeps what a refusal was entered with', async ({ page, tasks }) => {
    await tasks.open('/spec-tasks/1/edit')
    await page.getByLabel(/^Title/).fill('')
    await page.getByLabel('Amount').fill('12')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('The Title field is required.')).toBeVisible()
    await expect(page.getByLabel('Amount')).toHaveValue('12')

    await page.getByLabel(/^Title/).fill('Rewrite')
    const saved = page.waitForResponse((response) => response.request().method() === 'PUT')
    await page.getByRole('button', { name: 'Save' }).click()
    await saved
    await page.reload()
    await expect(page.getByLabel(/^Title/)).toHaveValue('Rewrite')
    await expect(page.getByLabel('Amount')).toHaveValue('12')
})

test('a record is deleted after the question', async ({ tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    await form.getByRole('button', { name: 'Delete' }).click()
    const question = tasks.page.getByRole('alertdialog')
    await question.getByRole('button', { name: 'Cancel' }).click()
    await expect(question).toBeHidden()
    expect(await tasks.titles()).toHaveLength(3)

    await form.getByRole('button', { name: 'Delete' }).click()
    await question.getByRole('button', { name: 'Confirm' }).click()
    await expect(form).toBeHidden()
    await expect.poll(() => tasks.titles()).toEqual(['Write', 'Ship'])
})

test('a record somebody else changed meanwhile is not overwritten', async ({ page, tasks, context }) => {
    await tasks.open('/spec-tasks/1/edit')
    const other = await context.newPage()
    await other.goto('/spec-tasks/1/edit')
    // The version of a record is its second.
    await other.waitForTimeout(1100)
    await other.getByLabel(/^Title/).fill('Theirs')
    const saved = other.waitForResponse((response) => response.request().method() === 'PUT')
    await other.getByRole('button', { name: 'Save' }).click()
    await saved

    await page.getByLabel(/^Title/).fill('Mine')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByLabel(/^Title/)).toHaveValue('Mine')

    // The browser asks before the reload takes the input away.
    page.once('dialog', (dialog) => void dialog.accept())
    await page.reload()
    await expect(page.getByLabel(/^Title/)).toHaveValue('Theirs')
})

test('a conflict is saved anyway, and only in the fields the person changed', async ({ page, tasks, context }) => {
    await tasks.open('/spec-tasks/1/edit')
    const other = await context.newPage()
    await other.goto('/spec-tasks/1/edit')
    await other.waitForTimeout(1100)
    await other.getByLabel(/^Title/).fill('Theirs')
    await other.getByLabel(/^Amount/).fill('77')
    const saved = other.waitForResponse((response) => response.request().method() === 'PUT')
    await other.getByRole('button', { name: 'Save' }).click()
    await saved

    await page.getByLabel(/^Title/).fill('Mine')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await page.getByRole('button', { name: 'Save anyway' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm' }).click()

    await expect(page.getByLabel(/^Amount/)).toHaveValue(/77/)
    await expect(page.getByLabel(/^Title/)).toHaveValue('Mine')
    await expect(page.getByRole('button', { name: 'Save anyway' })).toHaveCount(0)
    await page.reload()
    await expect(page.getByLabel(/^Title/)).toHaveValue('Mine')
    await expect(page.getByLabel(/^Amount/)).toHaveValue(/77/)
})

test('Tab leads through the fields alone and starts over after the last one', async ({ page, tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    await expect(form.getByLabel(/^Title/)).toBeFocused()

    for (const field of [form.getByLabel('Status'), form.getByLabel('Amount'), form.getByLabel('Code'), form.getByLabel(/^Title/)]) {
        await page.keyboard.press('Tab')
        await expect(field).toBeFocused()
    }

    // A clicked button is no stop either, and the way on from it stays inside the form.
    await form.getByRole('button', { name: 'Save' }).focus()
    await page.keyboard.press('Tab')
    await expect(form.getByLabel(/^Title/)).toBeFocused()
})
