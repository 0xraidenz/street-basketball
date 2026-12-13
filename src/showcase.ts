import { athletes } from './data'
import { Match } from './match'
import { Field, ellipse, shape, line, mural, gradient, type Ctx } from './field'
import { TeamLayer } from './team'
import { model } from './model'
import { Crowd, boombox } from './crowd'

// Keep the illustration and skyline stationary. Only the rigged players and
// their contact shadows are drawn for every frame of the selection screen.
function street(c: Ctx, w: number) {
  c.save()
  const edge = w * 0.57
  const slash = [
    edge,
    0,
    edge - 40,
    84,
    edge - 21,
    56,
    edge - 103,
    206,
    edge - 79,
    176,
    edge - 170,
    392,
    edge - 163,
    342,
    edge - 232,
    472,
  ]
  c.beginPath()
  c.moveTo(w, 0)
  for (let i = 0; i < slash.length; i += 2) c.lineTo(slash[i], slash[i + 1])
  c.lineTo(0, 512)
  c.lineTo(w, 512)
  c.clip()
  const span = Math.max(w, 1632)
  const ok = mural(c, w - span, -43, span, 562)
  c.restore()
  if (!ok) return false
  line(c, slash, '#0d1524', 14)
  line(c, slash, '#ff6d12', 5)
  shape(c, [edge - 34, 0, edge - 114, 159, edge - 26, 0], '#141a26')
  shape(c, [edge - 110, 273, edge - 94, 250, edge - 160, 380], '#141a26')
  // The lower fence is continuous across the two parts of the mural.
  c.fillStyle = gradient(c, 250, 385, '#0f203200', '#0f20326a', '#0f2032')
  c.fillRect(0, 250, w, 136)
  mural(c, w - span, 381, span, 138, 467)
  c.fillStyle = gradient(c, 515, 853, '#345563', '#4e6975', '#162335')
  c.fillRect(0, 516, w, 384)
  const x = stageCenter(w)
  shape(c, [x - 220, 516, x + 210, 516, x + 620, 884, x - 762, 884], '#658091', '#eedfc9', 5)
  ellipse(c, x, 532, 268, 64, '#0000', '#fff8df', 6)
  ellipse(c, x, 652, 233, 60, '#fa5b1c', '#fff4ca', 7)
  ellipse(c, x, 652, 217, 54, '#0000', '#bd4924', 2)
  line(c, [x, 516, x, 593], '#fff8df', 6)
  // Small flecks in the asphalt, seeded so they stay anchored on resize.
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 17700; i++) {
    c.fillStyle = i % 2 ? '#15182e29' : '#ffecc529'
    c.fillRect(rand() * w, 516 + rand() * 253, 1 + rand() * 2, 0.9)
  }
  c.fillStyle = gradient(c, 484, 862, '#06112500', '#10172777', '#090b13f0', '#080a11')
  c.fillRect(0, 484, w, 416)
  return true
}

function stageCenter(w: number) {
  return Math.min(w * (window.innerHeight > window.innerWidth ? 0.66 : 0.56), 1330)
}
export class Showcase {
  private profile?: Match
  private angle = 0
  private offset = 0
  private lastSpin = 0
  private drag?: { id: number; x: number }
  private crowd = new Crowd()
  private team = new TeamLayer()
  private field = new Field()
  private bg = document.createElement('canvas')
  private prev = 0
  private time = 0
  private game?: Match
  private ready = false
  private width = 0
  private changeAt = 3
  constructor(
    private surface: HTMLCanvasElement,
    private poster: HTMLElement,
  ) {}
  spin(delta: number) {
    this.offset += delta
  }
  inspect(canvas: HTMLCanvasElement, selected: number, style: number, now: number) {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastSpin) * 0.001))
    this.lastSpin = now
    if (!canvas.onpointerdown) {
      this.drag = undefined
      this.offset = this.angle = 0
      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId)
        this.drag = { id: e.pointerId, x: e.clientX }
      }
      canvas.onpointermove = (e) => {
        if (this.drag?.id !== e.pointerId) return
        this.spin((2 * Math.PI * (e.clientX - this.drag.x)) / canvas.clientWidth)
        this.drag.x = e.clientX
      }
      canvas.onlostpointercapture = () => {
        this.drag = undefined
      }
      canvas.ondblclick = () => {
        this.offset = 0
      }
    }
    const fresh = this.profile?.config.player !== selected
    if (fresh) {
      this.profile = new Match({ player: selected, level: 0, deck: [] })
      this.profile.me.x = this.profile.me.z = 0
      this.profile.owner = null
    }
    const m = this.profile!,
      p = m.me
    m.total += dt
    p.rig.step(m, p, dt, fresh)
    const g = p.rig
    this.angle += (this.offset - this.angle) * (1 - Math.exp(-dt * 23))
    const turn = this.angle - 0.22 + 0.078 * Math.sin(m.total * 1.36)
    const w = Math.round(canvas.clientWidth * 2),
      h = Math.round(canvas.clientHeight * 2)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const c = canvas.getContext('2d')!,
      ratio = h / 900
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, w, h)
    c.setTransform(ratio, 0, 0, ratio, w / 2 - 800 * ratio, 0)
    const tied = selected === 1 || selected === 4
    const size = Math.min(tied ? 950 : 1020, (w / h) * 1160)
    const y = (tied ? 373 : 345) + (g.head[1] - 0.16 * g.head[2]) * size
    // The uniform can change here without changing the selected player's team.
    const actor = {
      person: p,
      key: p.skin + style * 6,
      rotation: turn,
      mesh: () => model(p, style === 0, style === 2),
    }
    this.team.draw(c, this.field, { players: [], owner: null, total: m.total }, 1, [
      {
        ...actor,
        at: [800 - g.head[0] * size, y, size / p.a.size, 0],
      },
    ])
  }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.poster
    const scale = Math.min(devicePixelRatio, 1.7)
    const px = Math.round(w * scale),
      py = Math.round(h * scale)
    const s = this.surface
    if (s.width === px && s.height === py && this.ready) return
    s.width = this.bg.width = px
    s.height = this.bg.height = py
    s.style.width = w + 'px'
    s.style.height = h + 'px'
    this.width = (900 * w) / h
    for (let i = 0; i < this.poster.children.length; i++) {
      const left = w * 0.238 - (h * 1.17 * athletes[i].focus) / 100
      ;(this.poster.children[i] as HTMLElement).style.backgroundPosition = Math.min(0, left) + 'px 0'
    }
    const ctx = this.bg.getContext('2d')!
    ctx.setTransform(px / this.width, 0, 0, py / 900, 0, 0)
    this.ready = street(ctx, this.width)
  }
  draw(now: number, selected: number, position?: number) {
    this.resize()
    if (!this.ready) return
    const c = this.surface.getContext('2d')!,
      w = this.width
    const dt = Math.max(0.001, Math.min(0.06, (now - this.prev) / 1000))
    this.prev = now
    this.time += dt
    const t = this.time,
      beat = position ?? t * 1.52
    const reset = this.game?.config.player !== selected
    if (reset) {
      this.game = new Match({ player: selected, level: 0, deck: [] })
      this.game.me.x = this.game.me.z = 0
      this.changeAt = 3
    }
    const m = this.game!,
      p = m.me
    m.total = t
    if (p.action === 'cross') {
      p.remain = Math.max(0, p.remain - dt)
      if (!p.remain) {
        p.act('idle', 0)
        p.dribble = 0
        this.changeAt = p.hand < 0 ? 3 : 2
      }
    } else {
      p.dribble += dt * (1.72 + 0.22 * Math.sin(t * 2) + 0.09 * selected)
      if (p.dribble >= this.changeAt) {
        p.crossFrom = p.hand
        p.hand = -p.hand
        p.act('cross', 0.44)
      }
    }
    p.rig.step(m, p, dt, reset, true)
    const unit = Math.min(295, w * 0.28) / p.a.size
    const center = stageCenter(w),
      floor = 657
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.drawImage(this.bg, 0, 0)
    const ratio = c.canvas.height / 900
    c.setTransform(c.canvas.width / w, 0, 0, ratio, 0, 0)
    const extras = this.crowd.lobby(t, beat, center, 509, w)
    for (const a of extras) {
      const [x, y, scale] = a.at
      ellipse(c, x + scale * 0.32, y, scale * 0.61, scale * 0.082, '#10142970')
    }
    boombox(c, w * 0.181, 519, Math.min(1.12, w / 900), beat)
    const bodySize = unit * p.a.size
    const shadow = (x: number, y: number, w: number, h: number, opacity: number) => {
      c.save()
      c.translate(x, y)
      c.scale(w, h)
      const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      shade.addColorStop(0, 'rgba(9,10,32,' + opacity + ')')
      shade.addColorStop(1, '#090a2000')
      c.fillStyle = shade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    shadow(center + bodySize * 0.085, floor, bodySize * 0.63, bodySize * 0.123, 0.59)
    for (const l of p.rig.limbs)
      shadow(
        center + (l.ankle[0] + 0.08 * l.toe[0]) * bodySize,
        floor + (l.ankle[2] + 0.075) * bodySize * 0.16,
        bodySize * 0.21,
        bodySize * 0.055,
        0.85,
      )
    const ball = p.rig.ball
    ellipse(
      c,
      center + ball[0] * bodySize,
      floor + ball[2] * bodySize * 0.16,
      bodySize * 0.15,
      bodySize * 0.04,
      'rgba(11,15,24,' + (0.65 - 0.41 * ball[1]) + ')',
    )
    extras.push({ person: p, key: p.skin, mesh: () => model(p, true), at: [center, floor, unit, 1.5] })
    this.team.draw(c, this.field, { players: [], owner: p, total: t }, Math.max(1.48, ratio), extras)
  }
}
