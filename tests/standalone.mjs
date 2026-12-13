import { openGame } from './browser.mjs'
import { copyFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
mkdirSync('.test-output/isolated', { recursive: true })
const target = '.test-output/isolated/game.html'
copyFileSync('街球热浪.html', target)
const { browser, page, shot, errors } = await openGame(1440, 900, 'about:blank')
const requested = []
page.setDefaultTimeout(6000)
try {
  await page.context().setOffline(true)
  page.on('request', (req) => {
    if (!req.url().startsWith('blob:') && !req.url().startsWith('data:')) requested.push(req.url())
  })
  await page.goto(pathToFileURL(target).href)
  // Compare the area around the spectators' upper bodies, clear of the radio,
  // scoreboard, ball and player controls. The background itself is stationary.
  const checkMotion = async (selector, left, top, width, height) => {
    const delta = await page.locator(selector).evaluate(
      async (canvas, [left, top, width, height]) => {
        const sample = () =>
          canvas
            .getContext('2d')
            .getImageData(
              canvas.width * left,
              canvas.height * top,
              canvas.width * width,
              canvas.height * height,
            ).data
        const first = sample()
        await new Promise((resolve) => setTimeout(resolve, 310))
        const last = sample()
        let count = 0
        for (let i = 0; i < first.length; i += 4) if (Math.abs(first[i] - last[i]) > 14) count++
        return count
      },
      [left, top, width, height],
    )
    assert(delta > 100, 'No motion at ' + selector)
  }
  await shot('standalone')
  await checkMotion('#showcase', 0, 0.37, 0.31, 0.14)
  await checkMotion('#showcase', 0.45, 0.24, 0.24, 0.42)
  const key = (k) => page.keyboard.press(k)
  for (let i = 0; i < 6; i++) await key('d')
  await key('i')
  await key('a')
  await key('Escape')
  await key('d')
  await key('m')
  await key('Enter')
  await page.locator('.who').waitFor()
  await page.waitForTimeout(850)
  await shot('court-offline')
  await checkMotion('#court', 0, 0.14, 0.28, 0.12)
  const first = await page.locator('.who').innerText()
  await key('e')
  await page.waitForTimeout(770)
  assert.notEqual(await page.locator('.who').innerText(), first)
  await key('a')
  await key('Escape')
  await page.getByText('继续比赛').waitFor()
  console.log('Requests', requested)
  assert.deepEqual(requested, [pathToFileURL(target).href])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
