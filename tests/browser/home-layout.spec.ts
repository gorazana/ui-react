import { expect, test } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

// The workspace home: laptops and wider (64rem, 1024px, and up) always show the
// summary rail beside the launcher; tablets and phones do not display the rail
// beside it but open the same cards from the header's Overview button.
const styles = (name: string) => pathToFileURL(fileURLToPath(new URL(`../../src/styles/${name}`, import.meta.url))).href
const tiles = Array.from({ length: 10 }, (_, index) => `<li><a class="ui-tile" href="#"><span class="ui-tile-art"></span><span class="ui-tile-label">App ${index + 1}</span></a></li>`).join('')
const page = (columns: string) => `<!doctype html><html data-ui-theme="system"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="${styles('core.css')}"><link rel="stylesheet" href="${styles('workspace.css')}"></head><body>
<div class="ui-ws"><main class="ui-ws-main" id="workspace-main"><div class="ui-ws-content-body"><div class="ui-ws-home">
<section class="ui-ws-launcher"><header class="ui-ws-home-head"><div class="ui-ws-home-title"><h1>Home</h1></div></header><ul class="ui-ws-grid"${columns}>${tiles}</ul></section>
<aside class="ui-ws-rail" aria-label="Workspace summary"><section class="ui-ws-card"><header class="ui-ws-card-head"><h2>Updates</h2></header><p>Nothing new.</p></section></aside>
</div></div></main></div></body></html>`

test.describe('workspace home layout', () => {
  test.skip(({ isMobile }) => isMobile, 'Viewport widths are set explicitly on the desktop projects')

  for (const columns of ['', ' data-columns="8"']) {
    test(`rail beside the launcher from 1024px, not displayed below${columns ? ' (eight pinned columns)' : ''}`, async ({ page: browser }, info) => {
      const dir = info.outputPath('home')
      mkdirSync(dir, { recursive: true })
      const file = join(dir, 'home.html')
      writeFileSync(file, page(columns))
      for (const width of [1600, 1280, 1024]) {
        await browser.setViewportSize({ width, height: 800 })
        await browser.goto(pathToFileURL(file).href)
        const launcher = (await browser.locator('.ui-ws-launcher').boundingBox())!
        const rail = browser.getByRole('complementary', { name: 'Workspace summary' })
        await expect(rail, `rail visible at ${width}px`).toBeVisible()
        const box = (await rail.boundingBox())!
        expect(Math.abs(box.y - launcher.y), `rail beside the launcher at ${width}px`).toBeLessThanOrEqual(1)
        expect(box.x, `rail right of the launcher at ${width}px`).toBeGreaterThanOrEqual(launcher.x + launcher.width - 1)
        expect(box.x + box.width, `rail inside the viewport at ${width}px`).toBeLessThanOrEqual(width)
        expect(await browser.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no sideways scroll at ${width}px`).toBeLessThanOrEqual(0)
        // Tiles never spill out of their launcher column.
        const overflow = await browser.locator('.ui-ws-grid .ui-tile').evaluateAll((items, right) => items.filter(item => item.getBoundingClientRect().right > right + 1).length, launcher.x + launcher.width)
        expect(overflow, `tiles inside the launcher at ${width}px`).toBe(0)
      }
      for (const width of [1023, 820, 390]) {
        await browser.setViewportSize({ width, height: 844 })
        await browser.goto(pathToFileURL(file).href)
        const rail = browser.locator('aside.ui-ws-rail')
        await expect(rail, `rail not displayed at ${width}px`).toBeHidden()
        expect(await rail.evaluate(element => getComputedStyle(element).display)).toBe('none')
        await expect(browser.getByRole('complementary', { name: 'Workspace summary' })).toHaveCount(0)
        const home = (await browser.locator('.ui-ws-home').boundingBox())!
        const launcher = (await browser.locator('.ui-ws-launcher').boundingBox())!
        expect(Math.round(launcher.width), `launcher spans the home at ${width}px`).toBe(Math.round(home.width))
        expect(await browser.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no sideways scroll at ${width}px`).toBeLessThanOrEqual(0)
      }
    })
  }

  // The real HomeRail: bundled from tests/browser/home-rail.fixture.tsx.
  test('Overview button below 1024px opens the rail in a drawer; none from 1024px', async ({ page: browser }, info) => {
    const dir = info.outputPath('home-rail')
    mkdirSync(dir, { recursive: true })
    await build({
      configFile: false,
      logLevel: 'silent',
      define: { 'process.env.NODE_ENV': '"production"' },
      build: {
        outDir: dir, emptyOutDir: false, minify: false, modulePreload: false,
        lib: { entry: fileURLToPath(new URL('./home-rail.fixture.tsx', import.meta.url)), formats: ['iife'], name: 'homeRail', fileName: () => 'home.js' },
      },
    })
    const file = join(dir, 'home.html')
    writeFileSync(file, `<!doctype html><html data-ui-theme="system"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="${styles('core.css')}"><link rel="stylesheet" href="${styles('workspace.css')}"><link rel="stylesheet" href="${styles('../components/Drawer/drawer.css')}"></head><body>
<div class="ui-ws"><main class="ui-ws-main" id="workspace-main"><div class="ui-ws-content-body" id="workspace-home"></div></main></div>
<script src="home.js"></script></body></html>`)
    for (const width of [820, 390]) {
      await browser.setViewportSize({ width, height: width > 500 ? 1180 : 844 })
      await browser.goto(pathToFileURL(file).href)
      const button = browser.getByRole('button', { name: 'Overview, 1 unread update' })
      await expect(button, `Overview button at ${width}px`).toBeVisible()
      await expect(button).toHaveAttribute('aria-expanded', 'false')
      expect(await button.evaluate(element => element.closest('.ui-ws-home-actions') !== null)).toBe(true)
      await expect(browser.getByRole('complementary', { name: 'Workspace summary' })).toHaveCount(0)
      await button.click()
      const drawer = browser.getByRole('dialog', { name: 'Workspace summary' })
      await expect(drawer, `drawer at ${width}px`).toBeVisible()
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      expect(await button.getAttribute('aria-controls')).toBe(await drawer.getAttribute('id'))
      for (const name of ['Overview', 'Updates', 'Recent visits']) await expect(drawer.getByRole('heading', { name })).toBeVisible()
      await drawer.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
      const box = (await drawer.boundingBox())!
      expect(box.x + box.width, `drawer inside the viewport at ${width}px`).toBeLessThanOrEqual(width + 1)
      expect(await browser.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no sideways scroll at ${width}px`).toBeLessThanOrEqual(0)
      await browser.keyboard.press('Escape')
      await expect(drawer).toHaveCount(0)
      await expect(button).toBeFocused()
      await button.click()
      await browser.getByRole('dialog', { name: 'Workspace summary' }).getByRole('link', { name: 'Close' }).click()
      await expect(browser.getByRole('dialog')).toHaveCount(0)
      await expect(button).toBeFocused()
    }
    await browser.setViewportSize({ width: 1280, height: 800 })
    await browser.goto(pathToFileURL(file).href)
    await expect(browser.getByRole('complementary', { name: 'Workspace summary' })).toBeVisible()
    await expect(browser.locator('.ui-ws-home-overview')).toHaveCount(0)
    await expect(browser.getByRole('button', { name: /Overview/ })).toHaveCount(0)
  })
})
