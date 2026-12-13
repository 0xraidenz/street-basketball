// Four original 16-bar instrumentals. Notes are MIDI pitches, time is in sixteenths.
type Hit = [step: number, pitch: number, length: number, slideFrom?: number]
type Cut = {
  name: string
  style: string
  bpm: number
  swing: number
  bass: number[]
  chords: number[][]
  kicks: number[][]
  low: Hit[]
  keys: number[]
  call: Hit[]
  response: Hit[]
}
export const cuts: Cut[] = [
  {
    name: '街角唱片',
    style: 'Boom Bap',
    bpm: 88,
    swing: 0.148,
    bass: [29, 25, 32, 27],
    chords: [
      [56, 60, 63, 67],
      [53, 60, 63, 68],
      [55, 60, 63, 70],
      [55, 58, 62, 65],
    ],
    kicks: [
      [0, 3, 7, 10],
      [0, 6, 9, 11, 15],
      [0, 3, 7, 10, 14],
      [0, 2, 6, 10, 11],
    ],
    low: [
      [0, 0, 4.6],
      [7, 7, 1.9],
      [10, 0, 3],
      [14, 12, 1.4],
    ],
    keys: [0, 6, 11],
    call: [
      [0, 72, 3],
      [3, 68, 1],
      [7, 70, 1.5],
      [10, 67, 4],
      [16, 65, 2.8],
      [21, 68, 1],
      [23, 67, 1],
      [26, 63, 4],
    ],
    response: [
      [2, 63, 2],
      [6, 65, 3],
      [11, 68, 2],
      [14, 70, 1],
      [16, 72, 5],
      [23, 70, 1],
      [26, 68, 3],
      [30, 67, 1.5],
    ],
  },
  {
    name: '西岸落日',
    style: 'G-Funk',
    bpm: 98,
    swing: 0.083,
    bass: [30, 35, 33, 32],
    chords: [
      [57, 61, 64, 68],
      [57, 62, 66, 69],
      [56, 61, 64, 71],
      [59, 64, 68, 71],
    ],
    kicks: [
      [0, 2, 7, 10, 14],
      [0, 6, 10, 13],
      [0, 3, 6, 8, 11],
      [0, 3, 7, 10, 14],
    ],
    low: [
      [0, 0, 2.3],
      [3, 12, 1.1],
      [6, 7, 1.5],
      [8, 0, 2],
      [11, 10, 1.5],
      [14, 7, 1.7],
    ],
    keys: [2, 6, 10, 14],
    call: [
      [0, 73, 4, 71],
      [5, 76, 1.4],
      [7, 73, 3],
      [12, 69, 3, 66],
      [17, 71, 2],
      [20, 69, 1],
      [22, 66, 6, 64],
    ],
    response: [
      [0, 68, 2],
      [4, 69, 3, 68],
      [10, 73, 4],
      [16, 71, 6, 73],
      [24, 68, 2],
      [26, 66, 2],
      [29, 64, 2],
    ],
  },
  {
    name: '夜场封锁',
    style: 'Trap',
    bpm: 76,
    swing: 0.022,
    bass: [26, 26, 27, 33],
    chords: [
      [57, 62, 65],
      [53, 57, 62],
      [55, 58, 63],
      [52, 57, 61],
    ],
    kicks: [
      [0, 6, 9, 14],
      [0, 3, 7, 10, 11],
      [0, 6, 8, 11, 14],
      [0, 3, 6, 9, 10, 15],
    ],
    low: [
      [0, 0, 5.7],
      [6, 0, 1.8],
      [9, 0, 4],
      [14, 12, 1.8, -5],
    ],
    keys: [0, 9],
    call: [
      [0, 74, 3],
      [3, 77, 2],
      [6, 81, 4],
      [11, 77, 1.7],
      [14, 76, 2],
      [16, 74, 5],
      [22, 69, 4],
      [28, 72, 2],
    ],
    response: [
      [0, 75, 4],
      [6, 79, 3],
      [10, 82, 4],
      [15, 79, 1],
      [17, 76, 5],
      [22, 73, 3],
      [26, 69, 4],
    ],
  },
  {
    name: '涂鸦列车',
    style: 'Jazz Rap',
    bpm: 94,
    swing: 0.177,
    bass: [31, 34, 29, 26],
    chords: [
      [58, 62, 65, 69],
      [57, 62, 65, 72],
      [56, 60, 63, 67],
      [54, 60, 63, 69],
    ],
    kicks: [
      [0, 5, 7, 10, 15],
      [0, 3, 6, 9, 11],
      [0, 3, 7, 10],
      [0, 2, 5, 9, 14],
    ],
    low: [
      [0, 0, 3],
      [5, 7, 1.5],
      [7, 12, 2.5],
      [10, 0, 3.5],
      [15, 7, 0.8],
    ],
    keys: [0, 3, 7, 12],
    call: [
      [1, 70, 2],
      [5, 69, 1.4],
      [7, 67, 3.5],
      [13, 62, 2],
      [18, 65, 3],
      [22, 69, 2],
      [26, 72, 3],
    ],
    response: [
      [0, 72, 2],
      [3, 67, 2],
      [7, 65, 4],
      [13, 63, 2],
      [17, 62, 4],
      [23, 66, 2],
      [26, 69, 2],
      [29, 67, 1.5],
    ],
  },
]
export class Playlist {
  private remaining: number[] = []
  current = -1
  constructor() {
    this.next()
  }
  next() {
    if (!this.remaining.length) {
      this.remaining = cuts.map((_, i) => i)
    }
    const choices = this.remaining.filter((i) => i !== this.current)
    this.current = choices[Math.floor(Math.random() * choices.length)]
    this.remaining.splice(this.remaining.indexOf(this.current), 1)
    return this.current
  }
}

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
const { sin, PI, exp, tanh } = Math
const tau = 2 * PI
type Kit = 'kick' | 'snare' | 'clap' | 'closed' | 'open' | 'rim' | 'scratch'
function drums(c: AudioContext) {
  // Synthesise a reusable kit. Noise is split into skin, wire and metal bands.
  const buffers = {} as Record<Kit, AudioBuffer>
  const sample = (id: Kit, seconds: number, fn: (t: number, hi: number, mid: number) => number) => {
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate)
    const wave = b.getChannelData(0)
    let low = 0,
      pink = 0
    for (let j = 0; j < wave.length; j++) {
      const t = j / c.sampleRate,
        n = Math.random() * 2 - 1
      low += 0.48 * (n - low)
      pink += 0.13 * (low - pink)
      wave[j] = fn(t, n - low, low - pink) * Math.min(1, (seconds - t) * 160)
    }
    buffers[id] = b
  }
  sample('kick', 0.39, (t, h) =>
    tanh(1.75 * sin(tau * (48 * t + 1.8 * (1 - exp(-66 * t)))) * exp(-t * 12.4) + h * 0.55 * exp(-t * 435)),
  )
  sample(
    'snare',
    0.32,
    (t, h, m) =>
      0.55 * sin(tau * (176 * t + 0.43 * (1 - exp(-t * 71)))) * exp(-t * 32) +
      (m * 1.55 + h * 0.57) * exp(-t * 15),
  )
  sample(
    'clap',
    0.34,
    (t, h, m) => (m * 1.35 + h * 0.45) * (t < 0.036 ? exp(-105 * (t % 0.012)) : exp(-18 * (t - 0.036))),
  )
  for (const open of [true, false]) {
    sample(open ? 'open' : 'closed', open ? 0.38 : 0.105, (t, h) => {
      const s = sin(tau * 7980 * t) * sin(tau * 4968 * t) + sin(tau * 11523 * t) * sin(tau * 2971 * t)
      return (h + 0.085 * s) * exp(-(open ? 11 : 62) * t)
    })
  }
  sample('rim', 0.12, (t, h) => exp(-t * 66) * (0.64 * sin(t * 2380) + 0.38 * sin(t * 4175) + 0.32 * h))
  sample('scratch', 0.36, (t, h, m) => {
    const x = sin(t * PI * 6)
    return (0.17 * sin(tau * (740 * t + 24 * x) + sin(t * 1400) * 4) + m * 0.5 + h * 0.16) * x * x
  })
  return buffers
}
export class Deck {
  private kit: ReturnType<typeof drums>
  private bus!: GainNode
  private keys!: GainNode
  private nextTime = 0
  private step = 0
  private startTime = 0
  private sub: PeriodicWave
  constructor(
    private c: AudioContext,
    private output: GainNode,
    private list: Playlist,
    private advance: () => void,
  ) {
    this.kit = drums(c)
    this.sub = c.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.31, 0.14, 0.045, 0.02]))
    this.cue()
  }
  get position() {
    return (Math.max(0, this.c.currentTime - this.startTime) * cuts[this.list.current].bpm) / 60
  }
  cue(when = this.c.currentTime + 0.025) {
    if (this.bus) {
      const old = this.bus
      old.gain.cancelScheduledValues(this.c.currentTime)
      old.gain.setTargetAtTime(0, Math.max(this.c.currentTime, when - 0.055), 0.052)
      window.setTimeout(() => old.disconnect(), 650)
    }
    this.bus = this.c.createGain()
    this.bus.connect(this.output)
    this.bus.gain.setValueAtTime(0.0001, this.c.currentTime)
    this.bus.gain.linearRampToValueAtTime(0.91, when)
    // Put only the electric piano and melodic chops through the stereo taps.
    // Keep the kick and sub in the centre with a dry, short attack.
    this.keys = this.c.createGain()
    this.keys.connect(this.bus)
    for (const pan of [-0.59, 0.59]) {
      const delay = this.c.createDelay(),
        tone = this.c.createBiquadFilter()
      const blend = this.c.createGain(),
        stereo = this.c.createStereoPanner()
      delay.delayTime.value = ((pan < 0 ? 0.48 : 0.76) * 60) / cuts[this.list.current].bpm
      tone.frequency.value = 2300
      blend.gain.value = pan < 0 ? 0.132 : 0.105
      stereo.pan.value = pan
      this.keys.connect(delay).connect(tone).connect(blend).connect(stereo).connect(this.bus)
    }
    this.nextTime = this.startTime = when
    this.step = 0
  }
  private hit(id: Kit, t: number, gain: number, rate = 1) {
    const s = this.c.createBufferSource(),
      v = this.c.createGain()
    s.buffer = this.kit[id]
    s.playbackRate.value = rate
    v.gain.value = gain
    s.connect(v).connect(this.bus)
    s.start(t)
  }
  private note(
    t: number,
    n: number,
    len: number,
    gain: number,
    wave: OscillatorType | 'sub',
    bend = 0,
    attack = 0.007,
  ) {
    const o = this.c.createOscillator(),
      v = this.c.createGain()
    if (wave === 'sub') o.setPeriodicWave(this.sub)
    else o.type = wave
    o.frequency.setValueAtTime(hz(n + bend), t)
    o.frequency.exponentialRampToValueAtTime(hz(n), t + Math.min(0.115, len * 0.56))
    const end = t + len
    v.gain.setValueAtTime(0.00001, t)
    v.gain.exponentialRampToValueAtTime(gain, t + attack)
    v.gain.exponentialRampToValueAtTime(gain * (wave === 'sub' ? 0.55 : 0.09), end)
    v.gain.exponentialRampToValueAtTime(0.0001, end + 0.052)
    o.connect(v).connect(wave === 'sub' ? this.bus : this.keys)
    o.start(t)
    o.stop(end + 0.055)
  }
  // Bell attack followed by a warmer sustained tone, like a sampled tine piano.
  private piano(t: number, midi: number, len: number, vol: number) {
    const f = hz(midi),
      carrier = this.c.createOscillator(),
      tine = this.c.createOscillator()
    const depth = this.c.createGain(),
      amp = this.c.createGain()
    const end = t + len
    carrier.frequency.value = f
    tine.frequency.value = 2.004 * f
    depth.gain.setValueAtTime(f * 1.44, t)
    depth.gain.exponentialRampToValueAtTime(f * 0.055, t + Math.min(0.36, len))
    tine.connect(depth).connect(carrier.frequency)
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.linearRampToValueAtTime(vol, t + 0.009)
    amp.gain.exponentialRampToValueAtTime(vol * 0.215, end)
    amp.gain.exponentialRampToValueAtTime(0.0001, end + 0.125)
    carrier.connect(amp).connect(this.keys)
    for (const osc of [carrier, tine]) {
      osc.start(t)
      osc.stop(end + 0.13)
    }
  }
  private play(index: number, beat: number, start: number) {
    const cut = cuts[index],
      i = beat % 16,
      bar = Math.floor(beat / 16),
      j = bar % 4
    const step = 15 / cut.bpm,
      t = start + (i % 2 ? step * cut.swing : 0)
    const trap = index === 2,
      funk = index === 1,
      jazz = index === 3
    const drop = bar === 8 || (j === 3 && i >= 14)
    const kick = cut.kicks[j].includes(i)
    if (!drop && kick) this.hit('kick', t, 0.78, trap ? 0.92 : funk ? 1.08 : 1)
    if (i === 4 || i === 12) {
      this.hit('snare', t + 0.006, trap ? 0.26 : 0.55, funk ? 1.12 : 0.96)
      this.hit('clap', t + 0.014, trap || funk ? 0.62 : 0.39, trap ? 1.14 : 0.91)
      if (j === 3) this.hit('snare', t + step * 1.5, 0.17, 1.12)
    }
    if ((i === 3 || i === 11) && bar % 2 === 1) this.hit('rim', t, 0.17)
    if (!drop) {
      if (i % 2 === 0 || trap || (jazz && i % 4 === 3)) {
        const open = i === 14 || (i === 6 && bar % 2 === 1)
        this.hit(
          open ? 'open' : 'closed',
          t,
          i % 4 === 2 ? 0.245 : i % 2 ? 0.104 : 0.163,
          0.95 + 0.06 * Math.sin(beat * 3.1),
        )
      }
      if (trap && (i === 7 || i === 14) && bar % 2) {
        this.hit('closed', t + step / 3, 0.14, 1.14)
        this.hit('closed', t + (2 * step) / 3, 0.16, 1.22)
      }
      for (const [at, offset, len, slide] of cut.low)
        if (i === at) {
          const note = cut.bass[j] + offset
          this.note(
            t + (kick ? 0.022 : 0),
            note,
            step * len * 0.94,
            trap ? 0.66 : 0.51,
            'sub',
            slide ?? 0.7,
            0.014,
          )
          if (!trap) this.note(t + 0.02, note + 12, step * len * 0.75, 0.078, 'triangle', 0, 0.013)
        }
    }
    if (cut.keys.includes(i) && (bar !== 15 || i < 8)) {
      const len = step * (funk ? 1.56 : trap ? 6.8 : i === 0 ? 5.3 : 2.75)
      const vol = trap ? 0.062 : funk ? 0.098 : 0.125
      cut.chords[j].forEach((pitch, k) => {
        const time = t + k * 0.008
        if (index === 0 || jazz) this.piano(time, pitch, len, vol)
        else this.note(time, pitch, len, vol, k === 0 || trap ? 'sine' : 'triangle', -0.065, 0.014)
        this.note(time, pitch + 12.025, len * 0.48, vol * 0.29, 'sine')
      })
    }
    if (bar < 4 || bar >= 8 || bar % 2) {
      for (const [at, n, len, slide = 0] of j < 2 ? cut.call : cut.response) {
        if (at !== i + 16 * (j % 2)) continue
        const d = step * len,
          pitch = n + (bar >= 8 && bar < 10 ? -12 : 0)
        if (jazz || index === 0) this.piano(t, pitch, d, 0.144)
        else this.note(t, pitch, d, funk ? 0.13 : 0.147, trap ? 'sine' : 'triangle', slide, 0.013)
        this.note(t + 0.003, pitch + (trap ? 19.04 : 12.02), d * 0.45, 0.039, 'sine', slide)
        this.note(t + 3 * step, pitch, d, 0.032, 'sine', slide, 0.022)
      }
    }
    if (j === 3 && i === 14 && !trap) this.hit('scratch', t, 0.24, funk ? 0.95 : 1.17)
  }
  schedule(shuffle: boolean) {
    const now = this.c.currentTime
    if (this.nextTime < now) {
      this.startTime += now + 0.024 - this.nextTime
      this.nextTime = now + 0.024
    }
    while (this.nextTime < now + 0.145) {
      if (this.step === 256) {
        if (shuffle) {
          this.list.next()
          this.advance()
        }
        this.cue(this.nextTime)
      }
      const index = this.list.current
      this.play(index, this.step++, this.nextTime)
      this.nextTime += 15 / cuts[index].bpm
    }
  }
}
