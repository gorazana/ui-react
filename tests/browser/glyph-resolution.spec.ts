import { expect, openFixture, test } from './acceptance'

test('glyph guard rejects an unsupported visible role instead of accepting a blank icon', async ({ page, guard }, info) => {
  await openFixture(page, info, 'button')
  await guard.clean()
  const glyph = page.locator('[data-glyph]:visible').first()
  await expect(glyph).toBeVisible()
  const original = await glyph.getAttribute('data-glyph')
  expect(original).toBeTruthy()
  await glyph.evaluate(element => element.setAttribute('data-glyph', '__gorazana_missing_glyph_probe__'))
  await expect(guard.clean()).rejects.toThrow(/Every rendered glyph must resolve/)
  await glyph.evaluate((element, name) => element.setAttribute('data-glyph', name), original!)
  await guard.clean()
})
