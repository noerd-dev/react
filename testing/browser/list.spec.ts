import { expect, test } from './tasks'

test('the search, a filter and the sorting are the address of the list', async ({ page, tasks }) => {
    await tasks.open()
    await expect(tasks.rows).toHaveCount(3)

    await page.getByRole('textbox', { name: 'Search' }).fill('Shi')
    await expect(tasks.rows).toHaveCount(1)
    expect(page.url()).toContain('search=Shi')

    await page.getByRole('textbox', { name: 'Search' }).fill('')
    await expect(tasks.rows).toHaveCount(3)
    await page.getByRole('button', { name: 'Title', exact: true }).click()
    await expect.poll(() => tasks.titles()).toEqual(['Check', 'Ship', 'Write'])

    await page.reload()
    await expect.poll(() => tasks.titles()).toEqual(['Check', 'Ship', 'Write'])

    await page.getByRole('combobox').first().selectOption('Open')
    await expect.poll(() => tasks.titles()).toEqual(['Ship', 'Write'])
})

test('a value is changed in its row and stays', async ({ page, tasks }) => {
    await tasks.open()
    const title = tasks.rows.first().getByRole('textbox', { name: 'Title' })
    await title.fill('Rewrite')
    const saved = page.waitForResponse((response) => response.request().method() === 'PUT')
    await title.press('Enter')
    expect((await saved).ok()).toBe(true)

    await page.reload()
    await expect.poll(() => tasks.titles()).toEqual(['Rewrite', 'Check', 'Ship'])
})

test('the sorting and a filter come back with the list, the search does not, and all of it ends with the sign-out', async ({ page, tasks }) => {
    await tasks.open()
    const rows = page.waitForResponse((response) => response.url().includes('sort=title'))
    await page.getByRole('button', { name: 'Title', exact: true }).click()
    await rows
    await page.getByRole('combobox').first().selectOption('Open')
    await expect.poll(() => tasks.titles()).toEqual(['Ship', 'Write'])
    await page.getByRole('textbox', { name: 'Search' }).fill('Shi')
    await expect.poll(() => tasks.titles()).toEqual(['Ship'])

    await tasks.open('/spec-tasks#modal=/spec-tasks/2/edit')
    await expect(tasks.dialog('Task')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tasks.dialog('Task')).toBeHidden()
    await expect.poll(() => tasks.titles()).toEqual(['Ship', 'Write'])
    expect(page.url()).toContain('sort=title')

    await page.getByRole('button', { name: 'Open user menu' }).click()
    await page.getByRole('menuitem', { name: 'Sign Out' }).click()
    await page.getByRole('textbox', { name: 'Username' }).fill('member')
    await page.getByRole('textbox', { name: 'Password' }).fill('secret-password')
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page.getByRole('button', { name: 'Open user menu' })).toBeVisible()

    await tasks.open()
    await expect.poll(() => tasks.titles()).toEqual(['Write', 'Check', 'Ship'])
    expect(new URL(page.url()).search).toBe('')
})
