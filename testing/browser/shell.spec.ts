import { expect, test } from './tasks'

test('the icons the server names are drawn', async ({ page, tasks }) => {
    await tasks.open()
    const icon = page.getByRole('navigation', { name: 'Navigation' }).locator('svg').first()
    await expect(icon).toBeVisible()
    expect(await icon.locator('path, circle, rect, line, polyline').count()).toBeGreaterThan(0)
})

test('an open modal makes the page beneath inert', async ({ page, tasks }) => {
    await tasks.open()
    await expect(page.locator('[inert]')).toHaveCount(0)
    const form = await tasks.openRecord('Done')
    await expect(form).toBeVisible()
    await expect(page.locator('[inert]').getByRole('navigation', { name: 'Navigation' })).toHaveCount(1)

    await page.keyboard.press('Escape')
    await expect(form).toBeHidden()
    await expect(page.locator('[inert]')).toHaveCount(0)
})

test('the navigation of a phone is a dialog that Escape closes', async ({ page, tasks }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await tasks.open()
    const navigation = page.getByRole('dialog', { name: 'Navigation' })
    await expect(navigation).toHaveCount(0)

    await page.getByRole('button', { name: 'Toggle navigation' }).click()
    await expect(navigation.getByRole('navigation', { name: 'Apps' })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(navigation).toHaveCount(0)
})

test('the first tab leads past the navigation to the page', async ({ page, tasks }) => {
    await tasks.open()
    await expect(tasks.rows).toHaveCount(3)
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to content' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()

    await page.keyboard.press('Enter')
    await expect(page.locator('#noerd-content')).toBeFocused()
})
