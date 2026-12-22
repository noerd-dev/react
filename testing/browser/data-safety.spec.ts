import type { Page } from 'playwright/test'
import { expect, test } from './tasks'

/** Type a letter the way an accent key does: a composition first, its result at the end. */
async function compose(page: Page, draft: string, text: string): Promise<void> {
    const session = await page.context().newCDPSession(page)
    await session.send('Input.imeSetComposition', { text: draft, selectionStart: draft.length, selectionEnd: draft.length })
    await page.waitForTimeout(100)
    await session.send('Input.insertText', { text })
}

test('a composed letter arrives as it was typed', async ({ page, tasks }) => {
    await tasks.open('/spec-tasks/1/edit')
    const title = page.getByLabel(/^Title/)
    await title.fill('Caf')
    await compose(page, '´', 'é')
    await expect(title).toHaveValue('Café')

    const saved = page.waitForResponse((response) => response.request().method() === 'PUT')
    await page.getByRole('button', { name: 'Save' }).click()
    await saved
    await page.reload()
    await expect(title).toHaveValue('Café')
})

test('a search keeps the sorting of the list', async ({ page, tasks }) => {
    await tasks.open()
    await page.getByRole('button', { name: 'Title', exact: true }).click()
    await expect.poll(() => tasks.titles()).toEqual(['Check', 'Ship', 'Write'])

    await page.getByRole('textbox', { name: 'Search' }).fill('i')
    await expect.poll(() => tasks.titles()).toEqual(['Ship', 'Write'])
    expect(page.url()).toContain('sort=title')
    expect(page.url()).toContain('search=i')
})

test('saving twice in a row creates one record', async ({ page, tasks }) => {
    await tasks.open()
    await page
        .getByRole('button', { name: 'New Task' })
        .or(page.getByRole('link', { name: 'New Task' }))
        .click()
    const form = tasks.dialog('Task')
    const posts: string[] = []
    page.on('request', (request) => request.method() === 'POST' && posts.push(request.url()))

    await form.getByLabel(/^Title/).fill('Once')
    await page.keyboard.press('Control+Enter')
    await page.keyboard.press('Control+Enter')

    await expect(tasks.rows).toHaveCount(4)
    await page.waitForTimeout(500)
    expect(posts).toHaveLength(1)
    await expect(tasks.rows).toHaveCount(4)
})

test('leaving a changed form asks first', async ({ page, tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    const question = page.getByText('Discard the changes?')
    await form.getByLabel(/^Title/).fill('Changed')

    // Escape asks, Escape on the question keeps the form.
    await page.keyboard.press('Escape')
    await expect(question).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(question).toBeHidden()
    await expect(form.getByLabel(/^Title/)).toHaveValue('Changed')

    await page.goBack()
    await expect(question).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(form.getByLabel(/^Title/)).toHaveValue('Changed')

    await form.getByRole('button', { name: 'Close modal' }).click()
    await expect(question).toBeVisible()
    await page.getByRole('button', { name: 'Confirm' }).click()
    await expect(form).toBeHidden()
    await expect.poll(() => tasks.titles()).toContain('Check')
})

test('a changed form on a page of its own asks before a link or a history step takes it away', async ({ page, tasks }) => {
    const question = page.getByText('Discard the changes?')
    const title = page.getByLabel(/^Title/)
    await tasks.open('/spec-tasks/1/edit')

    await title.fill('Changed')
    await page.getByRole('link', { name: 'Home' }).click()
    await expect(question).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(title).toHaveValue('Changed')

    await page.getByRole('link', { name: 'Home' }).click()
    await page.getByRole('button', { name: 'Confirm' }).click()
    await expect(page).not.toHaveURL(/spec-tasks/)

    await page.goBack()
    await title.fill('Changed')
    await page.goForward()
    await expect(question).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(title).toHaveValue('Changed')
    await expect(page).toHaveURL(/spec-tasks\/1\/edit/)

    await page.goForward()
    await page.getByRole('button', { name: 'Confirm' }).click()
    await expect(page).not.toHaveURL(/spec-tasks/)
})

test('the rows of a list are reached and opened with the keyboard', async ({ page, tasks }) => {
    await tasks.open()
    await expect(tasks.rows).toHaveCount(3)
    await page.getByRole('textbox', { name: 'Search' }).focus()

    const focusedRow = () => page.evaluate(() => document.activeElement?.matches('[data-noerd-row]') ?? false)
    for (let step = 0; step < 30 && !(await focusedRow()); step++) {
        await page.keyboard.press('Tab')
    }
    expect(await focusedRow()).toBe(true)

    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(tasks.dialog('Task')).toBeVisible()
})

test('a double click opens a record once', async ({ page, tasks }) => {
    await tasks.open()
    await page.getByRole('cell', { name: 'Done', exact: true }).first().dblclick()
    await expect(tasks.dialog('Task')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(tasks.dialog('Task')).toHaveCount(0)
})

test('a modal of another site named in the address is never loaded', async ({ page, tasks }) => {
    const foreign: string[] = []
    page.on('request', (request) => !request.url().startsWith('http://127.0.0.1') && request.url().startsWith('http') && foreign.push(request.url()))

    for (const hash of ['/%09/evil.example/x', '//evil.example/x', '/%5Cevil.example/x', 'https://evil.example/x']) {
        await page.goto('about:blank')
        await tasks.open(`/spec-tasks#modal=${hash}`)
        await expect(tasks.rows).toHaveCount(3)
        await page.waitForTimeout(300)
        await expect(page.getByRole('dialog')).toHaveCount(0)
    }
    expect(foreign.filter((url) => url.includes('evil'))).toEqual([])
})
