import { openGame } from './browser.mjs'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { page, browser, errors } = await openGame(800, 600, 'about:blank')
try {
  const { outputFiles } = await build({
    entryPoints: ['src/beats.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'tracks',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const sampleRate = 44100
  const mix = await page.evaluate(async (rate) => {
    const { Deck, Playlist, cuts } = window.tracks
    const results = []
    for (const [index, song] of cuts.entries()) {
      // Render four complete bars before exercising automatic track changes.
      // A future cue would otherwise disconnect the bus on the wall clock.
      const ctx = new OfflineAudioContext(2, Math.round(((16 * 60) / song.bpm) * rate), rate)
      const list = new Playlist()
      while (list.current !== index) list.next()
      let clock = 0,
        changes = 0
      Object.defineProperty(ctx, 'currentTime', { get: () => clock })
      const bus = ctx.createGain()
      bus.gain.value = 0.28
      const master = ctx.createDynamicsCompressor()
      master.threshold.value = -16
      master.knee.value = 12
      master.ratio.value = 3
      bus.connect(master).connect(ctx.destination)
      const preview = new Deck(ctx, bus, list, () => changes++)
      while (clock < (16 * 60) / song.bpm) {
        preview.schedule(true)
        clock += 0.045
      }
      delete ctx.currentTime
      const clip = await ctx.startRendering()
      clock = 0
      const timeline = new OfflineAudioContext(2, 128, rate)
      Object.defineProperty(timeline, 'currentTime', { get: () => clock })
      const deck = new Deck(timeline, timeline.destination, list, () => changes++)
      while (clock < (64 * 60) / song.bpm + 0.3) {
        deck.schedule(true)
        clock += 0.045
      }
      const next = list.current,
        until = clock + (64 * 60) / cuts[next].bpm
      while (clock < until) {
        deck.schedule(false)
        clock += 0.045
      }
      if (list.current !== next || deck.position > 1) throw Error('Single-track loop failed')
      let peak = 0,
        energy = 0
      const frames = new Int16Array(clip.length * 2)
      for (const channel of [0, 1]) {
        const pcm = clip.getChannelData(channel)
        let lastSound = 0
        for (let i = 0; i < pcm.length; i++) {
          const amp = pcm[i]
          if (Math.abs(amp) > 0.004) lastSound = i
          energy += amp * amp
          peak = Math.max(peak, Math.abs(amp))
          frames[i * 2 + channel] = amp * 32767 * Math.min(1, (pcm.length - i) / (rate * 0.14))
        }
        if (lastSound < pcm.length - rate * 0.45) throw Error('Truncated audio')
      }
      const uri = await new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob([frames]))
      })
      results.push({
        src: song.name,
        peak,
        rms: Math.sqrt(energy / frames.length),
        changes,
        switched: list.current !== index,
        uri,
      })
    }
    return results
  }, sampleRate)
  const pcm = []
  for (const { uri, ...track } of mix) {
    console.log(track)
    assert(track.changes === 1 && track.switched)
    assert(track.peak < 1 && track.rms > 0.022)
    pcm.push(Buffer.from(uri, 'base64'))
  }
  assert.deepEqual(errors, [])
  const data = Buffer.concat(pcm),
    head = Buffer.alloc(44)
  head.write('RIFF')
  head.writeUInt32LE(data.length + 36, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(2, 22)
  head.writeUInt32LE(sampleRate, 24)
  head.writeUInt32LE(sampleRate * 4, 28)
  head.writeUInt16LE(4, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  mkdirSync('.test-output', { recursive: true })
  writeFileSync('.test-output/music.wav', Buffer.concat([head, data]))
} finally {
  await browser.close()
}
