import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
export const root = pathToFileURL(path.resolve('index.html')).href
export async function openGame(width = 1440, height = 900, url = root) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text())
      console.log(msg.text())
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await page.goto(url)
  const shot = async (name) => {
    await page.waitForTimeout(400)
    await page.screenshot({ path: '.test-output/' + name + '.png' })
  }
  return { browser, page, shot, errors }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { browser, page, shot } = await openGame()
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1024, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await shot('menu' + width)
  }
  await browser.close()
}
