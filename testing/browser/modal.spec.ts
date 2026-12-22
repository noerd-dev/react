import { expect, test } from './tasks'

test('a modal names itself in the address, and a reload shows it again', async ({ page, tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    await expect(form.getByLabel(/^Title/)).toHaveValue('Check')
    expect(new URL(page.url()).hash).toBe('#modal=/spec-tasks/2/edit')

    await page.reload()
    await expect(form.getByLabel(/^Title/)).toHaveValue('Check')
    await expect(tasks.rows).toHaveCount(3)
})

test('the back button closes the modal and stays on the page', async ({ page, tasks }) => {
    await tasks.open('/spec-tasks?direction=asc&sort=title')
    await expect(tasks.rows).toHaveCount(3)
    const address = page.url()
    const form = await tasks.openRecord('Done')
    await expect(form).toBeVisible()

    await page.goBack()
    await expect(form).toBeHidden()
    await expect.poll(() => page.url()).toBe(address)
    expect(await tasks.titles()).toEqual(['Check', 'Ship', 'Write'])
})

test('escape and the close button close the modal, the focus stays inside while it is open', async ({ page, tasks }) => {
    await tasks.open()
    const form = await tasks.openRecord('Done')
    await expect(form).toBeVisible()

    for (let step = 0; step < 12; step++) {
        await page.keyboard.press('Tab')
        expect(await form.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true)
    }

    await page.keyboard.press('Escape')
    await expect(form).toBeHidden()

    await tasks.openRecord('Done')
    await form.getByRole('button', { name: 'Close modal' }).click()
    await expect(form).toBeHidden()
    await expect.poll(() => new URL(page.url()).hash).toBe('')
})
