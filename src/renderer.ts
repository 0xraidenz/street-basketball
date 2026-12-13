import { TeamLayer } from './team'
import { Crowd } from './crowd'
import { hints } from './controls'
import { clamp, Match, arc, hoop, type Player } from './match'
import { Field, ellipse, line, shape, text } from './field'
import { add, type V } from './vec'
import { meter, drawBall } from './player'
import { clock, profile } from './data'
import { el, portrait } from './menu'
import { icon } from './icons'

export class Renderer {
  canvas = el('court') as HTMLCanvasElement
  c = this.canvas.getContext('2d', { alpha: false })!
  field = new Field()
  shadow = document.createElement('canvas').getContext('2d')!
  team = new TeamLayer()
  crowd = new Crowd()
  h = 900
  ratio = 1
  hud = ''
  mode = ''
  constructor() {
    el('pause').innerHTML = icon('pause')
    this.resize()
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    if (!w || !h) return
    this.h = clamp((1600 * h) / w, 761, 1160)
    const scale = Math.min(2, window.devicePixelRatio || 1, 2640 / w)
    this.canvas.width = Math.round(w * scale)
    this.canvas.height = Math.round(h * scale)
    this.ratio = this.canvas.width / 1600
  }
  // Project each pose onto the paint and composite once, including overlapping limbs.
  shadows(m: Match) {
    const { shadow: c, field: f } = this
    const height = Math.ceil(f.h * 0.5)
    if (c.canvas.height !== height || c.canvas.width !== 800) {
      c.canvas.width = 800
      c.canvas.height = height
      c.scale(0.5, 0.5)
      c.lineCap = c.lineJoin = 'round'
    }
    c.clearRect(0, 0, 1600, height * 2)
    const color = '#080f2c'
    for (const p of m.players) {
      const rig = p.rig,
        s = p.a.size
      const cast = (a: V) => {
        const x = p.x + (a[0] + 0.59 * a[1]) * s,
          z = p.z + (a[2] + 0.24 * a[1]) * s
        return [f.x(x, z), f.y(z)]
      }
      const unit = (72 + 2.5 * p.z) * s
      const limb = (width: number, ...pts: V[]) => line(c, pts.flatMap(cast), color, width * unit)
      limb(0.32, rig.waist, rig.chest)
      limb(0.23, rig.chest, rig.head)
      const [x, y] = cast(rig.head)
      ellipse(c, x, y, unit * 0.194, unit * 0.112, color)
      for (const l of rig.limbs) {
        limb(0.16, l.hip, l.knee, l.ankle, add(l.ankle, l.toe, 0.19))
        limb(0.23, l.hip, l.knee)
        limb(0.13, rig.chest, l.shoulder, l.elbow, l.wrist, add(l.wrist, l.palm, 0.1))
      }
      if (m.owner === p) {
        const [x, y] = cast(rig.ball)
        ellipse(c, x, y, unit * 0.145, unit * 0.081, color)
      }
    }
    this.c.globalAlpha = 0.24
    this.c.drawImage(c.canvas, 0, 0, 1600, height * 2)
    this.c.globalAlpha = 1
  }
  aboveHead(p: Player) {
    const a = p.rig.head,
      s = p.a.size
    return this.field.project({ x: p.x + s * a[0], z: p.z + s * a[2] }, (a[1] + 0.29) * s)
  }
  draw(m: Match) {
    const { c, canvas, field: f, h } = this
    c.setTransform(this.ratio, 0, 0, canvas.height / h, 0, 0)
    c.save()
    if (m.shake > 0 && profile.shake) {
      c.translate(Math.cos(m.total * 112) * m.shake * 15, Math.sin(m.total * 93) * m.shake * 21)
    }
    f.paint(c, h, this.ratio)
    this.crowd.courtside(c, f.far, m)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    f.rimFront(c, m.net, false)
    f.rimFront(c, m.net, true)
    if (m.clear) {
      const pts: number[] = [],
        st = Math.acos(6.13 / arc)
      pts.push(f.x(6.13, 0), f.far)
      for (let i = 0; i <= 100; i++) {
        const angle = st + ((Math.PI - st * 2) * i) / 100
        const z = hoop.z + arc * Math.sin(angle)
        pts.push(f.x(arc * Math.cos(angle), z), f.y(z))
      }
      pts.push(f.x(-6.13, 0), f.far)
      c.globalAlpha = 0.77 + 0.21 * Math.cos(m.total * 8)
      line(c, pts, '#e675124d', 16)
      line(c, pts, '#ffdc35', 6)
      c.globalAlpha = 1
    }
    this.shadows(m)
    const players = [...m.players].sort((a, b) => a.z - b.z)
    for (const p of players) {
      const [x, y] = f.project(p),
        u = f.size(p.z) * p.a.size
      c.save()
      c.translate(x, y)
      c.scale(u / 100, u / 100)
      c.globalAlpha = 1 - p.elevation * 0.64
      ellipse(c, 0, 0, 45, 13, '#141b394b')
      for (const l of p.rig.limbs) {
        c.globalAlpha = clamp(1.27 - 3 * l.ankle[1])
        ellipse(c, l.ankle[0] * 100, l.ankle[2] * 45, 11, 5, '#0c0e2184')
      }
      c.globalAlpha = 1
      if (p === m.me) {
        const gold = '#ffe54c'
        ellipse(c, 0, 0, 55, 17, '#ffbd1844', '#1e1916', 8)
        ellipse(c, 0, 0, 55, 17, '#0000', gold, 5)
        const ay = 31 + 4 * Math.sin(m.total * 6)
        shape(c, [-11, ay + 10, 0, ay - 3, 11, ay + 10], gold, '#3c2313', 2)
      } else if (m.owner === p) {
        ellipse(c, 0, 0, 49, 15, '#05daff33', '#94f6ff', 3.5)
      } else {
        ellipse(c, 0, 0, 44, 13, '#0000', p.team ? '#70e8ffaf' : '#ff813ebe', 2.8)
      }
      if (p.dodging || p.action === 'recover') {
        const dx = -p.dash.x * 46,
          dz = -p.dash.z * 24
        for (let i = 0; i < 9; i++) {
          const y1 = -14 - i * 16
          shape(
            c,
            [0, y1, 0, y1 - 7, dx * (1.2 + (i % 3) * 0.25), y1 + dz + 13],
            i % 2 ? '#ffffffba' : '#78ecffcc',
          )
        }
      }
      c.restore()
    }
    const b = m.ball
    if (b) {
      const [x, y] = f.project(b)
      ellipse(c, x, y, 14, 5, '#1622376e')
    }
    this.team.draw(c, f, m, this.ratio, this.crowd.actors)
    if (b) {
      const [x, y] = f.project(b, b.y)
      const r = f.size(b.z) * 0.158
      if (b.mode === 'shot' || b.mode === 'pass') {
        const path: number[] = []
        const now = clamp(b.elapsed / b.duration)
        for (let j = 0; j < 7; j++) {
          const t = clamp(now - (j * 0.017) / b.duration)
          const p = { x: b.from.x + (b.to.x - b.from.x) * t, z: b.from.z + (b.to.z - b.from.z) * t }
          path.push(...f.project(p, b.startY + (b.endY - b.startY) * t + 4 * t * (1 - t) * b.lift))
        }
        line(c, path, b.perfect ? '#67ffa968' : '#ffd36c5b', r * 1.42)
        line(c, path, b.perfect ? '#b1fac5bf' : '#fff8d48f', r * 0.5)
      }
      drawBall(c, x, y, r, m.total * 8)
      if (Math.abs(y - f.rim) < 50 && Math.abs(x - 800) < 27 && b.mode !== 'rebound')
        f.rimFront(c, m.net, true)
    }
    if (m.net > 0) {
      const t = 1 - m.net / 0.51
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4,
          r = (0.4 + t) * ((i % 3) * 15 + 51)
        c.globalAlpha = 1 - t
        line(
          c,
          [
            800 + r * Math.cos(a),
            f.rim + r * Math.sin(a) * 0.62 + 22 * t * t,
            800 + (r + 15) * Math.cos(a),
            f.rim + (r + 15) * Math.sin(a) * 0.62 + 22 * t * t,
          ],
          i % 2 ? '#fff596' : '#ff8012',
          3,
        )
      }
      c.globalAlpha = 1
    }
    // Keep the control marker in front even when two players cross.
    const [cx, cy] = this.aboveHead(m.me)
    if (!m.resetIn && !m.me.high && m.me.action !== 'load' && m.me.action !== 'fake') {
      const y = cy - 12 + Math.sin(m.total * 6) * 3
      shape(c, [cx - 14, y - 12, cx + 14, y - 12, cx, y + 4], '#ffe535', '#181820', 2.8)
    }
    if (!m.resetIn && !m.ball) {
      m.targets().forEach((q, i) => {
        const [x, y] = this.aboveHead(q)
        c.save()
        c.translate(x, y - 16)
        shape(c, [-11, -13, 16, -13, 11, 13, -16, 13], '#0e1726ec', m.attacking ? '#ffe0b6' : '#d9e9fc', 1.4)
        text(c, i ? 'E' : 'Q', 0, 1, 18, '#fff', 0, true)
        c.restore()
      })
    }
    for (const l of m.labels) {
      const [x, y] = f.project(l, 2.38)
      c.globalAlpha = clamp(l.time * 4)
      const shift = m.ball?.mode === 'shot' && m.ball.shooter === m.me ? (x < 800 ? -114 : 114) : 0
      text(c, l.text, x + shift, y - 36 * (1 - l.time), 27, l.color, 6, true)
      c.globalAlpha = 1
    }
    meter(c, m, f)
    if (m.owner === m.me && m.me.finishing) {
      const [x, y] = f.project(m.me)
      const switched = m.me.clutch
      const w = switched ? 64 : 91
      c.save()
      c.translate(x, y + 58)
      shape(c, [-w + 5, -17, w + 5, -17, w - 5, 17, -w - 5, 17], '#0c1426e8')
      if (!switched) {
        c.fillStyle = '#ffbe32'
        c.fillRect(-w - 5, 15, w * 2 * clamp(1 - m.me.t / m.me.finishAt), 3)
      }
      text(c, switched ? '换手拉杆' : 'D 拉杆   /   S 分球', 0, 0, 19, switched ? '#73ffec' : '#fff', 0, true)
      c.restore()
    }
    if (m.flash > 0) {
      c.fillStyle = 'rgba(255,217,155,' + m.flash + ')'
      c.fillRect(0, 0, 1600, h)
    }
    if (m.bannerTime > 0) {
      const t = clamp(m.bannerTime * 5)
      c.save()
      c.translate(800, h * 0.386 - 16 * (1 - t))
      c.globalAlpha = t
      const half = m.banner.length * 17 + 38
      shape(c, [-half + 15, -29, half + 15, -29, half - 6, 29, -half - 6, 29], '#0a0c17e8')
      shape(c, [-half, -29, -half + 9, -29, -half - 12, 29, -half - 21, 29], m.bannerColor)
      text(c, m.banner, 0, 0, 32, m.bannerColor, 0, true)
      c.restore()
    }
    c.restore()
    this.overlay(m)
  }
  overlay(m: Match) {
    const clockTime = m.overtime ? '加时' : clock(m.clock),
      countdown = Math.ceil(m.shotClock)
    const hud = [m.score[0], m.score[1], m.side, clockTime, countdown].join(',')
    if (this.hud !== hud) {
      this.hud = hud
      el('hud').innerHTML = `
        <div class="scoreboard">
        <div class="us ${m.side === 0 ? 'possession' : ''}">我方<b>${m.score[0]}</b></div>
        <div class="time"><b>${clockTime}</b><span class="${countdown < 5 ? 'warn' : ''}">${countdown}</span></div>
        <div class="cpu ${m.side === 1 ? 'possession' : ''}"><b>${m.score[1]}</b>对手</div>
        </div>`
    }
    const rebound = m.ball?.mode === 'rebound'
    const near = m.attacking && m.nearRim
    const mode = m.controlled + '-' + m.side + '-' + rebound + '-' + near
    if (mode !== this.mode) {
      this.mode = mode
      const shortcuts = hints(m.attacking, rebound, near)
      el('keys').innerHTML = `
        <div class="who">${portrait(m.me.skin)}<div>${m.me.a.name} <i>${m.me.a.role}</i><div class="energy"><div id="gauge"></div></div></div></div>
        <div class="tips">${shortcuts.map(([key, label]) => `<span><kbd>${key}</kbd>${label}</span>`).join('')}</div>
        <div class="game-state">${m.clear ? '出三分线' : rebound ? '篮板球' : m.attacking ? '我方进攻' : '我方防守'}</div>`
      const buttons = ['KeyD', 'KeyS', 'KeyA', 'Space', 'ShiftLeft']
      if (!el('touch').children.length) {
        el('touch').innerHTML =
          '<div id="stick"><div></div></div><div class="actions">' +
          buttons.map((key) => `<button data-key="${key}"></button>`).join('') +
          '</div>'
      }
      buttons.forEach((key, i) => {
        document.querySelector<HTMLElement>('[data-key="' + key + '"]')!.textContent = [
          rebound ? '篮板' : m.attacking ? (near ? '攻筐' : '蓄力投篮') : '盖帽',
          m.attacking ? '传球' : '抢断',
          m.attacking ? '晃人' : '干扰',
          m.attacking ? '后撤步' : '换防',
          '加速',
        ][i]
      })
    }
    const state = el('keys').querySelector('.game-state')!
    const msg = this.actionText(m)
    if (state.textContent !== msg) state.textContent = msg
    el('gauge').style.transform = 'scaleX(' + m.me.energy / 100 + ')'
  }
  private actionText(m: Match) {
    if (m.clear) return '出三分线'
    if (m.ball?.mode === 'rebound') return '篮板球'
    if (!m.attacking) return m.stance ? '贴身防守' : '我方防守'
    const p = m.me
    if (p.clutch) return '换手拉杆'
    if (p.finishing) return p.action === 'dunk' ? '冲筐扣篮' : '突破上篮'
    if (p.action === 'step') return '后撤步'
    if (p.action === 'cross') return '变向突破'
    if (p.action === 'fake') return '假投'
    if (p.action === 'load' || p.action === 'release') {
      if (p.jumpType === 'fade') return '后仰跳投'
      if (p.jumpType === 'float') return '单手抛投'
      if (p.stepShot) return '后撤跳投'
    }
    return m.stance ? '背身护球' : '我方进攻'
  }
}
