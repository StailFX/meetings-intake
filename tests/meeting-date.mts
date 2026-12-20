import type { Page } from 'playwright'
// Navigate from the current meeting date so fixtures work in any month.
export default async function chooseMeetingDate(page: Page, isoDate: string, trigger = page.getByRole('button', { name: /Дата встречи/ })) {
  await trigger.click()
  const calendar = page.getByRole('dialog')
  const first = await calendar.locator('[data-date]').first().getAttribute('data-date')
  if (!first) throw new Error('Missing calendar date')
  const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7))
  const delta = monthIndex(isoDate) - monthIndex(first)
  const move = calendar.getByRole('button', { name: delta < 0 ? 'Предыдущий месяц' : 'Следующий месяц' })
  for (let i = 0; i < Math.abs(delta); i++) await move.click()
  await calendar.locator(`[data-date="${isoDate}"]`).click()
}
