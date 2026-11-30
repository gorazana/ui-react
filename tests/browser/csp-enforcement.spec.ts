import { expect, test } from '@playwright/test'
import { openFixture } from './acceptance'

// Deliberately separate from BrowserGuard: normal specimens must produce zero
// violations and zero inline styles. This negative probe proves the exact
// production header actually prevents execution and styling in the browser.
test('production CSP enforces blocking of inline scripts and styles', async ({ page }, info) => {
  await page.addInitScript(() => {
    const violations: { directive: string; blockedURI: string; disposition: string }[] = []
    Object.assign(window, { __GORAZANA_CSP_PROBE__: violations })
    document.addEventListener('securitypolicyviolation', event => violations.push({
      directive: event.effectiveDirective,
      blockedURI: event.blockedURI,
      disposition: event.disposition,
    }))
  })
  await openFixture(page, info, 'field')
  await page.evaluate(() => {
    const script = document.createElement('script')
    script.textContent = 'window.__GORAZANA_CSP_EXECUTED__ = true'
    document.head.append(script)
    const style = document.createElement('style')
    style.textContent = ':root { --gorazana-csp-probe: executed; }'
    document.head.append(style)
  })
  const violations = () => page.evaluate(() => (window as unknown as {
    __GORAZANA_CSP_PROBE__: { directive: string; blockedURI: string; disposition: string }[]
  }).__GORAZANA_CSP_PROBE__)
  await expect.poll(violations).toHaveLength(2)
  const observed = await violations()
  expect(observed.sort((left, right) => left.directive.localeCompare(right.directive))).toEqual([
    { directive: 'script-src-elem', blockedURI: 'inline', disposition: 'enforce' },
    { directive: 'style-src-elem', blockedURI: 'inline', disposition: 'enforce' },
  ])
  const effects = await page.evaluate(() => ({
    executed: (window as unknown as { __GORAZANA_CSP_EXECUTED__?: boolean }).__GORAZANA_CSP_EXECUTED__,
    customProperty: getComputedStyle(document.documentElement).getPropertyValue('--gorazana-csp-probe').trim(),
  }))
  expect(effects.executed).toBeUndefined()
  expect(effects.customProperty).toBe('')
  await info.attach('csp-enforcement', { body: JSON.stringify({ observed, effects }, null, 2), contentType: 'application/json' })
})
