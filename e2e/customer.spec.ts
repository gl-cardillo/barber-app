import { expect, test } from '@playwright/test'
import { bookFirstSlot, expectHeadingFocused, startDemo } from './demo'

test('a customer books an appointment and cancels it', async ({ page }) => {
  await startDemo(page)
  const { time } = await bookFirstSlot(page)

  await page.getByRole('link', { name: 'My appointments', exact: true }).click()
  await expectHeadingFocused(page, 'My appointments')
  const card = page.getByRole('article').filter({ hasText: time })
  await expect(card).toContainText('Confirmed')

  await card.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(card.getByRole('button', { name: 'No, keep it' })).toBeFocused()
  await card.getByRole('button', { name: 'No, keep it' }).click()
  await expect(card.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused()

  await card.getByRole('button', { name: 'Cancel', exact: true }).click()
  await card.getByRole('button', { name: 'Yes, cancel' }).click()
  await expect(page.getByRole('main')).toContainText('Cancelled by you')
})

test('every customer screen fits a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await startDemo(page)
  for (const path of ['/app', '/app/book', '/app/bookings', '/app/account', '/privacy']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
