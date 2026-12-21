import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: 'chrome' })
after(() => browser.close())

async function openPortfolio(t, width, javaScriptEnabled = true) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, javaScriptEnabled, reducedMotion: 'reduce' })
  t.after(() => page.close())
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  t.after(() => assert.deepEqual(errors, []))

  const site = 'https://portfolio.test/cv/'
  await page.route('**/*', route => {
    const url = route.request().url()
    if (!url.startsWith(site)) return route.abort()
    const file = url.slice(site.length) || 'index.html'
    return route.fulfill({ path: fileURLToPath(new URL('../cv/' + file, import.meta.url)) })
  })
  await page.goto(site)
  return page
}

for (const width of [320, 1440]) {
  test('TSUGI gallery, keyboard, locale and résumé at ' + width + 'px', async t => {
    const page = await openPortfolio(t, width)
    const click = selector => page.locator(selector).click()
    const press = key => page.keyboard.press(key)
    const tabs = page.getByRole('radio')
    await tabs.first().waitFor()
    assert.equal(await tabs.count(), 4)
    await click('.app-jump')
    await page.waitForURL(/#tsugi$/)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    for (const [index, name] of ['movies.jpg', 'home.jpg', 'music.jpg', 'reader.png'].entries()) {
      const tab = tabs.nth(index)
      const rect = await tab.boundingBox()
      assert.ok(rect.width >= 44 && rect.height >= 44)
      await tab.click()
      assert.equal(await tab.getAttribute('aria-checked'), 'true')
      const image = page.locator('.app-screen img[aria-hidden=false]')
      assert.equal(await image.getAttribute('src'), 'assets/images/tsugi/' + name)
      await image.evaluate(img => img.decode())
    }

    await click('.enlarge')
    await press('ArrowLeft')
    assert.equal(await page.locator('dialog[open] img').getAttribute('src'), 'assets/images/tsugi/music.jpg')
    await click('dialog [aria-pressed=false]')
    assert.ok(await page.locator('.viewer-image').evaluate(el => el.scrollWidth >= 2048))
    await press('Escape')
    assert.ok(await page.locator('.enlarge').evaluate(el => el === document.activeElement))

    if (width < 768) await click('#menu')
    await click('[aria-controls=settings]:visible')
    await click('[data-lang=en]')
    await click('#theme')
    await click('button[data-view=ats]')
    assert.equal(await page.locator('#tsugi').isVisible(), false)
    assert.equal(await page.locator('.job li:visible').count(), 13)
    await click('[aria-controls=settings]:visible')
    await click('button[data-view=designer]')
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
    assert.equal(await page.getByRole('radio', { checked: true }).innerText(), 'Music')
    await page.emulateMedia({ media: 'print' })
    assert.equal(await page.locator('#tsugi').isVisible(), false)
    assert.equal(await page.locator('main img:visible').count(), 0)
  })
}

test('all four screenshots have native links without JavaScript', async t => {
  const page = await openPortfolio(t, 390, false)
  const links = page.locator('.screen-picker a:visible')
  assert.equal(await links.count(), 4)
  for (const link of await links.all()) {
    assert.match(await link.getAttribute('href'), /^assets\/images\/tsugi\/\w+\.(jpg|png)$/)
  }
})
