import assert from 'node:assert/strict'
import { openGame } from './browser.mjs'
const { browser, page, shot, errors } = await openGame(1366, 768)
page.setDefaultTimeout(5500)
const click = (a, id) =>
  page
    .locator('[data-action="' + a + '"]' + (id == null ? '' : '[data-id="' + id + '"]'))
    .filter({ visible: true })
    .last()
    .click()
const key = (k) => page.keyboard.press(k)
const wait = (ms) => page.waitForTimeout(ms)
try {
  await page.addInitScript(() => {
    window.framesTest = []
    window.audioPeaks = []
    const original = AudioContext.prototype.createDynamicsCompressor
    AudioContext.prototype.createDynamicsCompressor = function () {
      const bus = original.call(this),
        analyser = this.createAnalyser()
      bus.connect(analyser)
      const data = new Float32Array(2048)
      setInterval(() => {
        analyser.getFloatTimeDomainData(data)
        window.audioPeaks.push(Math.max(...data))
      }, 100)
      return bus
    }
  })
  await page.reload()
  await click('shop')
  await click('bundles')
  await shot('packs')
  await click('buyBundle', 0)
  await click('equipBundle', 0)
  await key('Escape')
  await click('choose', 1)
  await click('difficulty', 0)
  assert.equal(await page.locator('.coins').first().textContent(), '400')
  await key('Enter')
  await wait(900)
  await page.evaluate(() => {
    let last = performance.now()
    function frame(t) {
      if (last && t > last) window.framesTest.push(t - last)
      last = t
      if (!document.querySelector('.result')) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
  await shot('match1366')
  const start = Date.now()
  let prev = ''
  let tries = 0
  while (Date.now() - start < 215000) {
    if (await page.locator('dialog.result').count()) break
    const state = await page.locator('.game-state').textContent()
    const score = (await page.locator('.scoreboard b').allTextContents()).join(' ')
    if (prev !== score) {
      console.log(score, state)
      prev = score
    }
    if (state === '我方进攻') {
      tries++
      await page.keyboard.down('d')
      await wait(695)
      await page.keyboard.up('d')
      await wait(730)
    } else if (state === '出三分线') {
      await page.keyboard.down('ArrowDown')
      await wait(290)
      await page.keyboard.up('ArrowDown')
    } else if (state === '篮板球') {
      await key('d')
      await wait(125)
    } else {
      await page.keyboard.down('w')
      await wait(420)
      await page.keyboard.up('w')
      if (tries % 2 === 0) await key('s')
    }
    await wait(100)
  }
  await page.waitForSelector('dialog.result')
  await shot('result')
  const samples = await page.evaluate(() => {
    const frames = window.framesTest.sort((a, b) => a - b)
    return {
      frames: frames.length,
      median: frames[Math.floor(frames.length * 0.5)],
      p95: frames[Math.floor(frames.length * 0.95)],
      peaks: Math.max(...window.audioPeaks),
      results: document.querySelector('.result').innerText,
    }
  })
  console.log(samples)
  assert(samples.peaks > 0 && samples.peaks <= 1)
  await click('start')
  await wait(150)
  assert.equal(await page.locator('.scoreboard .us b').textContent(), '0')
  await key('Escape')
  await click('quit')
  await click('home')
  await page.reload()
  assert(Number((await page.locator('.coins').first().textContent()).replace(',', '')) > 400)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
