import { expect, test } from '@playwright/test'
import { bookFirstSlot, dayKeyOf, startDemo, switchToBarber } from './demo'

test('a customer booking shows up in the barber agenda', async ({ page }) => {
  await startDemo(page)
  const { time, start } = await bookFirstSlot(page)

  await switchToBarber(page)
  await page.goto(`/barber?day=${dayKeyOf(start)}`)
  const row = page.getByRole('main').getByRole('link').filter({ hasText: 'Demo visitor' }).filter({ hasText: time })
  await expect(row).toContainText('Booked')

  await row.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Demo visitor' })).toBeFocused()
})

test('the barber adds a walk-in and cancels it with a reason', async ({ page }) => {
  await startDemo(page)
  await switchToBarber(page)

  const tomorrow = dayKeyOf(new Date(Date.now() + 86_400_000).toISOString())
  await page.goto(`/barber/bookings/new?day=${tomorrow}`)
  await page.getByLabel('Time').fill('20:30')
  await page.getByLabel('Name', { exact: true }).fill('E2E Walk-in')
  await page.getByRole('button', { name: 'Add', exact: true }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'E2E Walk-in' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('Appointment added.')

  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  const reason = page.getByLabel('Reason (optional)')
  await expect(reason).toBeFocused()
  await reason.fill('Shop closed early')
  await page.getByRole('button', { name: 'Yes, cancel' }).click()
  await expect(page.getByRole('main')).toContainText('Shop closed early')
})
