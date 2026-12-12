import { expect, type Page } from '@playwright/test'

export const shopTimeZone = 'Europe/Rome'

export const dayKeyOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: shopTimeZone })

// each call signs in as a fresh anonymous demo customer
export async function startDemo(page: Page) {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await expect(page).toHaveURL(/\/app$/)
}

export async function switchToBarber(page: Page) {
  await page.getByRole('button', { name: 'Switch to barber view' }).click()
  await expect(page).toHaveURL(/\/barber$/)
}

export async function expectHeadingFocused(page: Page, name: string) {
  const heading = page.getByRole('heading', { level: 1, name })
  await expect(heading).toBeFocused()
  await expect(page).toHaveTitle(new RegExp(`^${name} · `))
}

// books the first free slot of the first service and returns its start time
export async function bookFirstSlot(page: Page) {
  await page.getByRole('main').getByRole('link', { name: 'Book an appointment' }).click()
  await expectHeadingFocused(page, 'Choose a service')
  await page.getByRole('main').locator('a[href^="/app/book/"]').first().click()
  await expectHeadingFocused(page, 'Choose a day and time')
  const slot = page.getByRole('main').getByRole('button', { name: /^\d\d:\d\d$/ }).first()
  const time = (await slot.textContent())!.trim()
  await slot.click()
  await expect(page).toHaveURL(/\/confirm\?start=/)
  const start = new URL(page.url()).searchParams.get('start')!
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expectHeadingFocused(page, 'Booking confirmed')
  return { time, start }
}
