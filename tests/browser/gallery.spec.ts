import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { appearance, audit, coverage, expect, interact, openFixture, responsive, test } from './acceptance'

test('gallery lists the complete reviewed census and all four variants', async ({ page, guard }, info) => {
  await openFixture(page, info)
  expect(coverage.counts.renderingExports).toBe(106)
  expect(coverage.counts.aliases).toBe(1)
  expect(new Set(coverage.entries.flatMap(entry => entry.exports)).size).toBe(107)
  await expect(page.locator('[data-gallery-entry]')).toHaveCount(coverage.entries.length)
  for (const entry of coverage.entries) {
    const card = page.locator(`[data-gallery-entry="${entry.id}"]`)
    await expect(card).toHaveCount(1)
    for (const theme of ['light', 'dark']) for (const viewport of ['desktop', 'phone']) {
      const link = card.getByRole('link', { name: `${theme} · ${viewport}`, exact: true })
      await expect(link).toHaveCount(1)
      await expect(link).toHaveAttribute('href', new RegExp(`[?&]fixture=${entry.id}&theme=${theme}&viewport=${viewport}(?:&|$)`))
    }
  }
  await responsive(page)
  await guard.clean()
  await audit(page, info, 'catalog')
  await guard.clean()
  await mkdir(resolve('docs/phase2/evidence'), { recursive: true })
  await page.screenshot({ path: resolve(`docs/phase2/evidence/gallery-${info.project.name}.png`), fullPage: false })
})

test('gallery variant opens its real destination and reports the actual preview width', async ({ page, context, guard }, info) => {
  await page.addInitScript(() => {
    const original = window.open.bind(window)
    const requests: { url: string; target: string; features: string }[] = []
    Object.assign(window, { __GORAZANA_PREVIEW_REQUESTS__: requests })
    window.open = (url, target, features) => {
      requests.push({ url: String(url), target: target ?? '', features: features ?? '' })
      return original(url, target, features)
    }
  })
  await openFixture(page, info)
  const theme = appearance(info).theme
  const popupPending = context.waitForEvent('page')
  await page.locator('[data-gallery-entry="field"]').getByRole('link', { name: `${theme} · phone`, exact: true }).click()
  const popup = await popupPending
  await popup.waitForLoadState('load')
  await expect(popup.locator('body')).toHaveAttribute('data-gallery-ready', 'true')
  expect(new URL(popup.url()).searchParams.get('fixture')).toBe('field')
  expect(new URL(popup.url()).searchParams.get('theme')).toBe(theme)
  expect(new URL(popup.url()).searchParams.get('viewport')).toBe('phone')
  const requests = await page.evaluate(() => (window as unknown as { __GORAZANA_PREVIEW_REQUESTS__: { features: string; target: string }[] }).__GORAZANA_PREVIEW_REQUESTS__)
  expect(requests).toHaveLength(1)
  expect(requests[0]?.features).toBe('popup,width=390,height=844')
  expect(requests[0]?.target).toBe('gorazana-gallery-phone')
  expect(await popup.evaluate(() => window.opener === null)).toBe(true)
  // Playwright emulation can override window features; the label must always
  // report the actual viewport, and the physical phone projects remain 390px.
  const actualWidth = await popup.evaluate(() => window.innerWidth)
  await expect(popup.locator('.gallery-specimen-head')).toContainText(`${actualWidth} px viewport`)
  await popup.setViewportSize({ width: 390, height: 844 })
  await expect(popup.locator('.gallery-specimen-head')).toContainText('390 px viewport')
  await responsive(popup)
  await popup.close()
  await guard.clean()
})

for (const entry of coverage.entries) {
  test(`${entry.id}: production rendering, axe, CSP and declared interactions`, async ({ page, guard }, info) => {
    await openFixture(page, info, entry.id)
    await expect(page).toHaveTitle(`${entry.label} · Gorazana gallery`)
    await expect(page.getByRole('main', { includeHidden: true })).toHaveCount(1)
    if (!entry.fullPage) await expect(page.locator(`[data-fixture="${entry.id}"]`)).toBeVisible()
    if (entry.id === 'preview-workspace') {
      const preview = page.getByRole('region', { name: 'Brand preview', exact: true })
      await expect(preview).toBeVisible()
      await expect(preview).toHaveAttribute('tabindex', '0')
      if (info.project.name.startsWith('phone')) {
        const geometry = await preview.evaluate(element => ({
          width: element.clientWidth, contentWidth: element.scrollWidth,
          overflow: getComputedStyle(element).overflowX,
        }))
        expect(geometry.contentWidth).toBeGreaterThan(geometry.width)
        expect(geometry.overflow).toBe('auto')
        await preview.focus()
        await expect(preview).toBeFocused()
        const scrollLeft = await preview.evaluate(element => element.scrollLeft)
        await page.keyboard.press('ArrowRight')
        await expect.poll(() => preview.evaluate(element => element.scrollLeft)).toBeGreaterThan(scrollLeft)
      }
    }
    await responsive(page)
    await guard.clean()
    await audit(page, info, `${entry.id}-mounted`)
    await guard.clean()
    if (entry.id === 'field' || entry.id === 'data-table') {
      await mkdir(resolve('docs/phase2/evidence'), { recursive: true })
      await page.screenshot({ path: resolve(`docs/phase2/evidence/${entry.id}-${info.project.name}.png`), fullPage: false })
    }
    for (const interaction of entry.interactions) {
      await test.step(interaction.label, async () => {
        await openFixture(page, info, entry.id)
        await interact(page, interaction)
        await responsive(page)
        await guard.clean()
        await audit(page, info, `${entry.id}-${interaction.id}`)
        await guard.clean()
        if (interaction.id === 'drawer-open') {
          await mkdir(resolve('docs/phase2/evidence'), { recursive: true })
          await page.screenshot({ path: resolve(`docs/phase2/evidence/drawer-open-${info.project.name}.png`), fullPage: false })
        }
      })
    }
    await info.attach('coverage', { body: JSON.stringify({ entry: entry.id, exports: entry.exports, source: entry.source, appearance: appearance(info), checkedInteractions: entry.interactions.map(interaction => interaction.id) }, null, 2), contentType: 'application/json' })
  })
}
