import { expect, test } from './tasks'

test('a guest signs in and lands on the page they asked for', async ({ page, tasks }) => {
    await tasks.start('guest')
    await tasks.open()
    await page.getByRole('textbox', { name: 'Username' }).fill('member')
    await page.getByRole('textbox', { name: 'Password' }).fill('secret-password')
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(tasks.rows).toHaveCount(3)
})

test('an ended session keeps what was entered', async ({ page, tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    await form.getByLabel(/^Title/).fill('Not lost')
    await tasks.start('guest')
    await form.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText(/sign in/i).first()).toBeVisible()
    await expect(form.getByLabel(/^Title/)).toHaveValue('Not lost')
})

test('a background read after the session ended keeps the form', async ({ page, tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    await form.getByLabel(/^Title/).fill('Not lost')
    await tasks.start('guest')

    const answered = page.waitForResponse((response) => response.status() === 401)
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await answered

    await expect(page.getByText(/sign in/i).first()).toBeVisible()
    await expect(form.getByLabel(/^Title/)).toHaveValue('Not lost')
})

test('signing out asks while a form holds input that is not saved', async ({ page, tasks }) => {
    await tasks.open('/spec-tasks/1/edit')
    const title = page.getByLabel(/^Title/)
    const signOut = async (): Promise<void> => {
        await page.getByRole('button', { name: 'Open user menu' }).click()
        await page.getByRole('menuitem', { name: 'Sign Out' }).click()
    }
    await title.fill('Changed')

    await signOut()
    await expect(page.getByText('Discard the changes?')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(title).toHaveValue('Changed')

    await signOut()
    await page.getByRole('button', { name: 'Confirm' }).click()
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible()
})
