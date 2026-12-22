import { expect, test } from './tasks'

test('a dialog runs on the ticked rows', async ({ page, tasks }) => {
    await tasks.open()
    await page.getByRole('checkbox', { name: 'Select row 1' }).click()
    await page.getByRole('checkbox', { name: 'Select row 3' }).click()
    await page.getByRole('button', { name: 'Finish' }).click()

    const dialog = tasks.dialog('Finish tasks')
    await dialog.getByRole('button', { name: 'Finish' }).click()
    await expect(dialog.getByText('The Note field is required.')).toBeVisible()

    await dialog.getByLabel(/^Note/).fill('All done')
    await dialog.getByRole('button', { name: 'Finish' }).click()

    await expect(tasks.message('The tasks were finished.')).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(tasks.rows.getByRole('cell', { name: 'Done', exact: true })).toHaveCount(3)
    await expect(page.getByRole('checkbox', { name: 'Select row 1' })).not.toBeChecked()
})
