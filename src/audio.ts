import { Playlist, Deck, cuts } from './beats'
import { profile } from './data'
import type { Cue } from './match'
type Wave = OscillatorType
const freq = (note: number) => 440 * 2 ** ((note - 69) / 12)
class Sound {
  ctx?: AudioContext
  music!: GainNode
  effects!: GainNode
  noiseBuffer!: AudioBuffer
  list = new Playlist()
  private deck?: Deck
  onTrack = () => {}
  get track() {
    return cuts[this.list.current]
  }
  get position() {
    return !profile.music || profile.muted ? undefined : this.deck?.position
  }
  skip() {
    this.start()
    this.list.next()
    this.deck?.cue()
    this.onTrack()
  }
  game = false
  paused = false
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const mix = ctx.createDynamicsCompressor()
      mix.threshold.value = -16
      mix.knee.value = 12
      mix.ratio.value = 3
      mix.connect(ctx.destination)
      this.effects = ctx.createGain()
      this.music = ctx.createGain()
      this.effects.connect(mix)
      this.music.connect(mix)
      this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const wave = this.noiseBuffer.getChannelData(0)
      for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1
      this.update()
      this.deck = new Deck(ctx, this.music, this.list, () => this.onTrack())
      this.onTrack()
      window.setInterval(() => {
        if (!document.hidden && ctx.state === 'running' && !profile.muted && profile.music)
          this.deck?.schedule(profile.shuffle)
      }, 45)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  update() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const gain = profile.muted ? 0 : 1
    this.effects.gain.setTargetAtTime((gain * profile.fx) / 100, t, 0.025)
    this.music.gain.setTargetAtTime(((gain * profile.music) / 100) * (this.paused ? 0.3 : 1), t, 0.1)
  }
  private env(bus: GainNode, t: number, len: number, vol: number, attack = 0.005) {
    const c = this.ctx!,
      g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    g.connect(bus)
    return g
  }
  private tone(
    t: number,
    f: number,
    end: number,
    len: number,
    vol: number,
    wave: Wave = 'sine',
    bus = this.effects,
    attack = 0.005,
  ) {
    const o = this.ctx!.createOscillator()
    o.type = wave
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(end, t + len * 0.75)
    o.connect(this.env(bus, t, len, vol, attack))
    o.start(t)
    o.stop(t + len + 0.02)
  }
  private noise(
    t: number,
    f: number,
    end: number,
    len: number,
    vol: number,
    q = 0.85,
    bus = this.effects,
    attack = 0.002,
  ) {
    const c = this.ctx!,
      n = c.createBufferSource(),
      pass = c.createBiquadFilter()
    n.buffer = this.noiseBuffer
    pass.type = 'bandpass'
    pass.Q.value = q
    pass.frequency.setValueAtTime(f, t)
    pass.frequency.exponentialRampToValueAtTime(end, t + len)
    n.connect(pass)
    pass.connect(this.env(bus, t, len, vol, attack))
    n.start(t, Math.random() * 0.7)
    n.stop(t + len + 0.005)
  }
  play = (cue: Cue) => {
    if (!this.ctx || profile.muted || !profile.fx) return
    const t = this.ctx.currentTime + 0.003
    const chime = (notes: number[], vol = 0.18, gap = 0.08) =>
      notes.forEach((n, i) => {
        const f = freq(n)
        this.tone(t + gap * i, f, f, 0.48, vol)
        this.tone(t + gap * i, f * 2, f * 2, 0.22, vol * 0.17, 'triangle')
      })
    switch (cue) {
      case 'click':
        this.tone(t, 740, 450, 0.085, 0.14, 'triangle')
        this.noise(t, 3600, 800, 0.04, 0.13)
        break
      case 'buy':
        chime([72, 76, 79, 84], 0.14, 0.063)
        break
      case 'start':
        chime([50, 57, 62, 65], 0.23)
        this.noise(t, 160, 6200, 0.51, 0.28, 0.61, this.effects, 0.12)
        break
      case 'clock':
        this.tone(t, 880, 780, 0.13, 0.12)
        break
      case 'bounce': {
        const f = 160 + Math.random() * 15
        this.tone(t, f, 71, 0.146, 0.37)
        this.tone(t, f * 2.7, f * 1.71, 0.083, 0.09)
        this.noise(t, 1310, 340, 0.105, 0.17, 0.72)
        this.tone(t + 0.041, f * 0.81, 74, 0.14, 0.056)
        break
      }
      case 'pass':
        this.noise(t, 500, 3500, 0.24, 0.32, 1.2, this.effects, 0.05)
        break
      case 'squeak':
      case 'cross':
      case 'jump': {
        const f = cue === 'jump' ? 1170 : 1460
        this.noise(t, f, 2750, 0.175, 0.42, 12)
        this.tone(t, f, f * 1.56, 0.115, 0.063, 'triangle', this.effects, 0.018)
        if (cue === 'cross') {
          this.noise(t + 0.045, 800, 230, 0.29, 0.46)
          this.tone(t + 0.082, 2225, 1015, 0.131, 0.06)
        }
        break
      }
      case 'shoot':
        this.noise(t, 750, 3400, 0.27, 0.17)
        break
      case 'steal':
        this.noise(t, 4300, 200, 0.16, 0.54)
        this.tone(t, 365, 92, 0.167, 0.28)
        break
      case 'block':
        this.noise(t, 1500, 140, 0.38, 0.58)
        this.tone(t, 145, 34, 0.31, 0.59)
        break
      case 'clank':
        this.tone(t, 477, 442, 0.27, 0.21, 'triangle')
        this.tone(t, 763, 735, 0.23, 0.077)
        this.noise(t, 2700, 430, 0.13, 0.34)
        break
      case 'dunk':
      case 'swish':
        if (cue === 'dunk') {
          this.tone(t, 159, 27, 0.51, 0.74)
          this.noise(t, 790, 227, 0.47, 0.6)
        }
        this.noise(t, 1810, 7120, 0.315, 0.63, 0.67, this.effects, 0.062)
        this.noise(t + 0.073, 6300, 830, 0.33, 0.48, 1)
        this.noise(t + 0.052, 780, 1320, 1.22, 0.23, 1.5, this.effects, 0.17)
        // Short, staggered applause from the fence, louder after a dunk.
        for (let i = 0; i < (cue === 'dunk' ? 18 : 9); i++) {
          const at = t + 0.132 + 0.052 * i + 0.044 * Math.random()
          this.noise(at, 1200 + Math.random() * 660, 790, 0.095, 0.09 + Math.random() * 0.08, 0.68)
          this.noise(at + 0.013, 3400, 1650, 0.065, 0.062, 0.85)
        }
        chime([74, 81], 0.1)
        break
      case 'perfect':
        chime([79, 86], 0.105, 0.056)
        break
      case 'turn':
        this.tone(t, 246, 172, 0.34, 0.16, 'triangle')
        break
      case 'win':
        chime([62, 65, 69, 74, 77, 81, 86], 0.24, 0.115)
        break
      case 'loss':
        chime([69, 65, 62, 57], 0.15, 0.145)
        break
    }
  }
}
export const sound = new Sound()
