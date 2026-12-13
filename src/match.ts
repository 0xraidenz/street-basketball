import { Rig } from './motion'
import { athletes, combos } from './data'

export const hoop = { x: 0, z: 1.4 }
export const bounds = { x: 7.5, z: 11.5 }
export const arc = 6.45
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const lerp = (a: number, b: number, v: number) => a + (b - a) * v
export const smooth = (t: number) => t * t * (3 - 2 * t)
export type Point = { x: number; z: number }
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const three = (a: Point) => dist(a, hoop) >= arc || Math.abs(a.x) >= 6.13
export const norm = (x: number, z: number) => {
  const l = Math.hypot(x, z) || 1
  return { x: x / l, z: z / l }
}
// Resolve the eight keyboard directions against this player's line to the rim.
// At the exact centre of the hoop, court-up counts as forward.
const driveRange = 2.65
function rimDirection(p: Point, dir: Point) {
  const distance = dist(p, hoop)
  const alignment = distance < 0.08 ? -dir.z : (dir.x * -p.x + dir.z * (hoop.z - p.z)) / distance
  return alignment >= 0.54 ? 'toward' : alignment <= -0.54 ? 'away' : 'side'
}
type JumpType = 'normal' | 'fade' | 'float'
type ShotInput = { dir: Point; sprint: boolean }
type BufferedShot = ShotInput & { released: boolean; double: boolean }
export type Cue =
  | 'pass'
  | 'bounce'
  | 'jump'
  | 'shoot'
  | 'squeak'
  | 'cross'
  | 'steal'
  | 'clank'
  | 'swish'
  | 'dunk'
  | 'block'
  | 'perfect'
  | 'clock'
  | 'turn'
  | 'win'
  | 'loss'
  | 'click'
  | 'buy'
  | 'start'
type Action =
  | 'idle'
  | 'cross'
  | 'step'
  | 'load'
  | 'release'
  | 'layup'
  | 'dunk'
  | 'swipe'
  | 'block'
  | 'pass'
  | 'catch'
  | 'stun'
  | 'fake'
  | 'contest'
  | 'recover'
type Flight = 'pass' | 'shot' | 'rebound' | 'net'
export type FloatText = { x: number; z: number; text: string; time: number; color: string }
export class Player {
  rig = new Rig()
  earlyRelease = false
  a
  x = 0
  z = 0
  vx = 0
  vz = 0
  passTo = -1
  jumpType: JumpType = 'normal'
  stepShot = false
  clutchAt = -1
  launchHeight = 0
  dribble = 0
  hand = 1
  crossFrom = 1
  energy = 100
  action: Action = 'idle'
  remain = 0
  duration = 0
  dodgeCD = 0
  recoverCD = 0
  guardCD = 0
  held = 0
  catchBoost = 0
  decision = 0
  target = { x: 0, z: 0 }
  dash = { x: 0, z: 0 }
  start = { x: 0, z: 0 }
  constructor(
    public id: number,
    public skin: number,
    public team: number,
  ) {
    this.a = athletes[skin]
  }
  act(action: Action, duration: number) {
    this.earlyRelease = false
    this.passTo = -1
    this.clutchAt = -1
    if (action !== 'release') {
      this.stepShot = false
      this.jumpType = 'normal'
    }
    this.action = action
    this.duration = duration
    this.remain = duration
    this.start = { x: this.x, z: this.z }
  }
  get t() {
    return this.duration ? 1 - this.remain / this.duration : 0
  }
  get finishing() {
    return this.action === 'layup' || this.action === 'dunk'
  }
  get clutch() {
    return this.finishing && this.clutchAt >= 0
  }
  get finishAt() {
    return this.clutch ? 0.74 : 0.53
  }
  get clutchProgress() {
    return this.clutch ? clamp((this.t - this.clutchAt) / (this.finishAt - this.clutchAt)) : 0
  }
  get attacking() {
    return this.finishing || this.action === 'release'
  }
  get dodging() {
    return this.action === 'cross' || this.action === 'step'
  }
  get high() {
    return this.action === 'block' || this.attacking
  }
  get elevation() {
    if (this.action === 'pass' || this.action === 'catch')
      return this.launchHeight * (1 - clamp(this.t / 0.87) ** 2)
    if (this.action === 'load') {
      const at = this.team ? 0.63 : 0.34
      const phase = clamp((this.t - at) / (this.team ? 0.37 : 0.31))
      return 0.41 * phase * (2 - phase)
    }
    if (!this.high) return 0
    if (this.action === 'release') return this.launchHeight * (1 - clamp(this.t / 0.81) ** 2)
    const t = clamp((this.t - 0.14) / 0.78)
    const peak =
      this.action === 'dunk'
        ? 3.36 - 2.16 * this.a.size
        : this.action === 'layup'
          ? 0.69
          : 0.49 + this.a.power * 0.0025
    return 4 * t * (1 - t) * peak
  }
}
export interface Ball extends Point {
  y: number
  elapsed: number
  duration: number
  mode: Flight
  from: Point
  startY: number
  to: Point
  endY: number
  lift: number
  shooter: Player
  receiver?: Player
  points: number
  good: boolean
  perfect: boolean
  dunk: boolean
  clutch: boolean
}
export type GameConfig = {
  player: number
  level: number
  deck: number[]
  random?: () => number
  play?: (cue: Cue) => void
}
const colors = ['#ffcb36', '#75ecff']
const formations = [
  [0, 1, 2],
  [1, 0, 5],
  [2, 3, 4],
  [3, 4, 5],
  [4, 1, 2],
  [5, 0, 3],
]
export class Match {
  players: Player[] = []
  controlled = 0
  owner: Player | null = null
  ball: Ball | null = null
  side = 0
  clear = false
  score = [0, 0]
  clock = 180
  shotClock = 18
  total = 0
  sinceCheck = 0
  overtime = false
  over = false
  resetIn = 0
  afterReset = 0
  banner = ''
  bannerTime = 0
  bannerColor = '#fff'
  labels: FloatText[] = []
  keys = new Set<string>()
  private catchShoot = false
  private bufferedShot?: BufferedShot
  private stepShotUntil = -1
  charge = 0
  chargeCenter = 0.74
  chargeHalf = 0.083
  net = 0
  shake = 0
  flash = 0
  lastPass = -1
  stops = 0
  readonly combo: number
  stats = { shots: 0, made: 0, steals: 0, rebounds: 0 }
  random
  play
  constructor(public config: GameConfig) {
    this.random = config.random ?? Math.random
    this.play = config.play ?? (() => {})
    this.combo = combos.findIndex((set) => set.cards.every((id) => this.has(id)))
    const team = formations[config.player]
    const enemy = athletes
      .map((_, i) => i)
      .filter((i) => !team.includes(i))
      .sort((a, b) => athletes[b].move - athletes[a].move)
    this.players = [...team, ...enemy].map((a, i) => new Player(i, a, i < 3 ? 0 : 1))
    this.chargeHalf = this.has(1) ? 0.125 : 0.078
    this.check(0)
    this.announce('我方开球', 1.15, colors[0])
  }
  get me() {
    return this.players[this.controlled]
  }
  get attacking() {
    return this.side === 0
  }
  get nearRim() {
    return dist(this.me, hoop) <= driveRange
  }
  get mustClear() {
    return this.clear && this.attacking
  }
  get level() {
    return this.config.level
  }
  has(id: number) {
    return this.config.deck.includes(id)
  }
  announce(text: string, seconds = 1, color = '#fff') {
    this.banner = text
    this.bannerTime = seconds
    this.bannerColor = color
  }
  label(p: Point, text: string, color = '#fff') {
    this.labels = this.labels.filter((l) => dist(l, p) > 1.2)
    this.labels.push({ x: p.x, z: p.z, text, color, time: 0.94 })
  }
  check(team: number) {
    this.catchShoot = false
    this.bufferedShot = undefined
    this.stepShotUntil = -1
    this.ball = null
    this.side = team
    this.controlled = 0
    this.charge = 0
    this.shotClock = 18
    this.clear = false
    this.sinceCheck = 0
    this.lastPass = -1
    this.stops = 0
    const spots = [
      [-1.36, 9.17],
      [-5.62, 4.74],
      [5.07, 4.02],
      [0.14, 7.61],
      [-3.88, 3.48],
      [3.28, 2.61],
    ]
    for (const p of this.players) {
      const [x, z] = spots[(p.id % 3) + (team === p.team ? 0 : 3)]
      p.x = x
      p.z = z
      p.vx = 0
      p.vz = 0
      p.hand = -1
      p.launchHeight = 0
      p.act('idle', 0)
      p.energy = Math.min(100, p.energy + 32)
      p.dodgeCD = p.recoverCD = p.guardCD = p.catchBoost = 0
      p.decision = 0
      p.target = { x, z }
    }
    this.take(this.players[team * 3])
    for (const p of this.players) p.rig.step(this, p, 1 / 120, true)
  }
  private take(p: Player) {
    this.bufferedShot = undefined
    this.stepShotUntil = -1
    const changed = p.team !== this.side
    if (changed) {
      this.side = p.team
      this.clear = !three(p)
      this.shotClock = 18
      this.lastPass = -1
      this.stops = 0
      this.announce(
        this.clear ? (p.team ? '对方出线' : '带球或传球出三分线') : p.team ? '对方球权' : '我方球权',
        1.35,
        colors[p.team],
      )
    }
    this.owner = p
    this.ball = null
    p.held = 0
    p.dribble = 0
    this.charge = 0
    if (!p.team) this.controlled = p.id
    p.decision = 0.45 + this.random() * 0.42 + (2 - this.level) * 0.16
    p.target = { x: p.x, z: p.z }
    if (this.clear && three(p)) {
      this.clear = false
      this.announce('可以进攻', 0.65, colors[p.team])
    }
  }
  private stop(next: number, text: string, scored = false) {
    this.bufferedShot = undefined
    this.owner = null
    this.charge = 0
    this.afterReset = next
    this.resetIn = scored ? 1.55 : 1.15
    if (!scored) {
      this.ball = null
      this.play('turn')
    }
    this.announce(text, this.resetIn, colors[scored ? 1 - next : next])
  }
  private end() {
    if (this.score[0] === this.score[1]) {
      this.overtime = true
      this.clock = 0
      this.check(this.afterReset)
      this.announce('加时赛 · 先进球获胜', 1.7)
    } else {
      this.over = true
      this.play(this.score[0] > this.score[1] ? 'win' : 'loss')
    }
  }

  direction() {
    const k = this.keys
    return norm(+k.has('ArrowRight') - +k.has('ArrowLeft'), +k.has('ArrowDown') - +k.has('ArrowUp'))
  }
  get sprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
  }
  get stance() {
    return this.keys.has('KeyW') && !this.me.high && !this.me.dodging && this.me.action !== 'load'
  }
  // Q/E always refer to the two badges, sorted in the same perspective as the court.
  targets() {
    return this.players
      .filter((q) => !q.team && q !== this.me)
      .sort((a, b) => a.x * (72 + a.z * 2.5) - b.x * (72 + b.z * 2.5) || a.id - b.id)
  }
  // A D press commits to a move immediately. The direction is sampled once,
  // so releasing an arrow before D never changes a shot already in progress.
  private beginShot(p: Player, { dir, sprint }: ShotInput) {
    const direction = rimDirection(p, dir)
    const d = dist(p, hoop)
    const step = this.total <= this.stepShotUntil
    this.stepShotUntil = -1
    // A fast second press after a standing pump fake can also start the layup.
    if (p.action === 'fake' && d <= driveRange && direction !== 'away') {
      this.drive(p, false)
      this.changeHands(p)
      return
    }
    const dunkCost = this.combo === 1 ? 6 : 12
    const dunkRange = sprint
      ? this.has(2)
        ? 2.48
        : 1.65
      : 1.32 + (p.a.power >= 85 ? 0.28 : 0) + (this.has(2) ? 0.3 : 0)
    const canDunk = d <= dunkRange && p.energy >= dunkCost
    if ((direction === 'toward' && d <= driveRange) || (sprint && canDunk && !dir.x && !dir.z)) {
      this.drive(p, canDunk)
      return
    }
    p.act('load', 1.13)
    if (direction === 'away') p.jumpType = d <= driveRange ? 'float' : 'fade'
    p.stepShot = step
    this.charge = 0.001
  }
  private changeHands(p: Player) {
    if (!p.finishing || p.clutch || p.t >= p.finishAt) return
    // Keep the take-off pose continuous. An early second tap waits for the
    // ball to rise, then the player pulls it down and finishes on the other side.
    const phase = p.t
    p.clutchAt = Math.max(0.3, phase)
    p.duration += 0.16
    p.remain = (1 - phase) * p.duration
    this.play('cross')
  }
  down(code: string) {
    if (this.keys.has(code) || this.over) return
    this.keys.add(code)
    if (this.resetIn > 0) return
    const p = this.me
    const direct = code === 'KeyQ' || code === 'KeyE'
    if (this.side === 1 && (direct || code === 'Space')) {
      this.controlled = (
        direct
          ? this.targets()[code === 'KeyQ' ? 0 : 1]
          : this.nearest(this.owner ?? this.ball ?? hoop, 0, p.id)
      ).id
      this.play('click')
      return
    }
    if (this.ball?.mode === 'rebound' && code === 'KeyD') {
      this.jump(p)
      return
    }
    // Holding D during a pass starts the shot as the receiver gathers the ball.
    if (
      code === 'KeyD' &&
      this.attacking &&
      (this.ball?.mode === 'pass' || (p.action === 'pass' && this.owner === p))
    ) {
      this.catchShoot = true
      return
    }
    if (p.action === 'stun' || p.action === 'pass') return
    if (this.owner === p) {
      if (code === 'KeyS' || direct) {
        if (p.high && !(p.finishing && p.t < p.finishAt)) return
        this.pass(p, direct ? this.targets()[code === 'KeyQ' ? 0 : 1] : this.passTarget(p))
        return
      }
      if (p.finishing && code === 'KeyD') {
        this.changeHands(p)
        return
      }
      if (p.high) return
      if (code === 'KeyD' && p.action !== 'load') {
        if (this.clear) {
          this.announce('先出三分线！', 1, '#ffe66e')
          this.play('clock')
          return
        }
        const input = { dir: this.direction(), sprint: this.sprint }
        if (p.dodging) {
          // Let the planted foot finish the step, even when A and D overlap.
          if (this.bufferedShot) {
            this.bufferedShot.double = true
            this.bufferedShot.released = false
          } else this.bufferedShot = { ...input, released: false, double: false }
        } else this.beginShot(p, input)
      } else if (p.action !== 'load' && (code === 'KeyA' || code === 'Space')) {
        const dir = this.direction()
        const back = code === 'Space' || (!dir.x && !dir.z) || rimDirection(p, dir) === 'away'
        this.dodge(p, back)
      }
    } else if (this.side === 1 && !p.high) {
      if (code === 'KeyX' && this.owner) {
        if (p.recoverCD > 0 || p.energy < 13) {
          this.label(p, p.energy < 13 ? '体力不足' : '回防冷却中')
          return
        }
        const aim = this.guardTarget(p, this.owner)
        const dir = this.direction()
        const toward = dir.x || dir.z ? dir : norm(aim.x - p.x, aim.z - p.z)
        const d = dir.x || dir.z ? 2.35 : Math.min(2.35, dist(p, aim))
        if (d < 0.22) return
        p.dash = { x: toward.x * d, z: toward.z * d }
        p.energy -= 13
        p.recoverCD = 2.6
        p.act('recover', 0.35)
        this.play('squeak')
      }
      if (code === 'KeyD') this.jump(p)
      if (code === 'KeyS') this.steal(p)
      if (code === 'KeyA' && p.guardCD <= 0) {
        p.act('contest', 0.46)
        p.guardCD = 0.48
        this.play('squeak')
      }
    }
  }
  up(code: string) {
    if (!this.keys.delete(code)) return
    if (code !== 'KeyD') return
    this.catchShoot = false
    if (this.bufferedShot) this.bufferedShot.released = true
    const p = this.me
    if (this.owner !== p || p.action !== 'load' || this.resetIn || this.over) return
    this.finishInput(p)
  }
  private finishInput(p: Player) {
    if (p.action !== 'load' || p.earlyRelease) return
    const tap = p.duration - p.remain < 0.18
    if (tap && p.jumpType === 'normal' && !p.stepShot) {
      this.charge = 0
      p.act('fake', 0.32)
      this.play('squeak')
      // A defender who bites on the pump fake has to land before contesting again.
      const q = this.nearest(p, 1)
      if (dist(p, q) < 2.2 && this.random() < [0.62, 0.41, 0.24][this.level]) this.jump(q)
    } else if (dist(p, hoop) < 1.64 && p.jumpType === 'normal' && !p.stepShot) this.drive(p, false)
    else if (p.t < 0.57 && this.shotClock > 0.18 && (this.overtime || this.clock > 0.18)) {
      // A short tap as part of a combo still shoots. Manual timing can earn a perfect.
      if (tap) this.charge = 0.54
      p.earlyRelease = true
    } else this.release(p)
  }
  clearInput() {
    this.catchShoot = false
    this.bufferedShot = undefined
    this.stepShotUntil = -1
    this.keys.clear()
    if (this.me.action === 'load') {
      this.charge = 0
      this.me.act('idle', 0)
    }
  }
  nearest(pos: Point, team: number, except = -1) {
    let near = this.players[team * 3],
      min = Infinity
    for (const p of this.players)
      if (p.id !== except && p.team === team) {
        const d = dist(p, pos)
        if (d < min) {
          near = p
          min = d
        }
      }
    return near
  }
  passTarget(p: Player) {
    const dir = p.team ? { x: 0, z: 0 } : this.direction()
    let best = -Infinity,
      target = p
    for (const q of this.players) {
      if (q.team !== p.team || q === p) continue
      const to = norm(q.x - p.x, q.z - p.z)
      const open = dist(q, this.nearest(q, 1 - p.team))
      const dot = to.x * dir.x + to.z * dir.z
      const score =
        dot * 10 +
        Math.min(open, 4) +
        (this.clear ? (three(q) ? 5 : dist(q, hoop) * 0.45) : -0.1 * dist(q, hoop)) -
        (q.id === this.lastPass ? 0.4 : 0)
      if (score > best) {
        best = score
        target = q
      }
    }
    return target
  }
  private flight(
    mode: Flight,
    p: Player,
    from: Point,
    y: number,
    to: Point,
    endY: number,
    lift: number,
    duration: number,
  ): Ball {
    const ball: Ball = {
      mode,
      shooter: p,
      x: from.x,
      z: from.z,
      y,
      from: { x: from.x, z: from.z },
      startY: y,
      to: { x: to.x, z: to.z },
      endY,
      lift,
      duration,
      elapsed: 0,
      points: 0,
      good: false,
      perfect: false,
      dunk: false,
      clutch: false,
    }
    this.ball = ball
    this.owner = null
    this.charge = 0
    return ball
  }
  private pass(p: Player, target: Player) {
    if (!p.team) {
      this.bufferedShot = undefined
      this.stepShotUntil = -1
    }
    p.launchHeight = p.elevation
    p.act('pass', 0.34)
    p.passTo = target.id
    this.charge = 0
  }
  private sendPass(p: Player) {
    const target = this.players[p.passTo]
    this.lastPass = p.id
    this.stops++
    const duration = clamp(dist(p, target) / 16, 0.18, 0.58) * (!p.team && this.has(3) ? 0.7 : 1)
    const hand = p.rig.contact(p)
    const b = this.flight(
      'pass',
      p,
      hand,
      hand.y,
      target,
      1.16 * target.a.size,
      0.19 + duration * 0.44,
      duration,
    )
    b.receiver = target
    this.play('pass')
  }
  private dodge(p: Player, step = false) {
    if (p.dodgeCD > 0 || p.energy < 13) return
    let dir = this.direction()
    if (step) dir = dist(p, hoop) < 0.08 ? { x: 0, z: 1 } : norm(p.x, p.z - hoop.z)
    else if (p.team || (!dir.x && !dir.z)) dir = norm(p.x > 1 ? -1 : p.x < -1 ? 1 : p.hand, -0.6)
    const boost = !p.team && this.has(0)
    const d = (step ? 1.65 : 1.83) * (boost && !step ? 1.25 : 1)
    p.energy -= 13
    p.crossFrom = p.hand
    const lateral = dir.x * (hoop.z - p.z) + dir.z * p.x
    if (!step) p.hand = Math.abs(lateral) > 0.26 * dist(p, hoop) ? Math.sign(lateral) : -p.hand
    p.dodgeCD = step ? 1.2 : 0.9
    p.act(step ? 'step' : 'cross', 0.33)
    p.dash = { x: dir.x * d, z: dir.z * d }
    const def = this.nearest(p, 1 - p.team)
    if (dist(def, p) < 1.94 && !def.high && !def.dodging) {
      const stunned =
        this.random() <
        (p.team ? 0.26 + 0.08 * this.level : 0.54 + 0.08 * (2 - this.level) + (boost ? 0.15 : 0))
      if (stunned) {
        def.act('stun', 0.58)
        if (!p.team) this.label(p, '晃开！', '#fff362')
      }
    }
    this.play('cross')
  }
  private jump(p: Player) {
    if (p.guardCD > 0 || p.high || p.action === 'stun') return
    p.act('block', 0.7)
    p.guardCD = !p.team && this.combo === 2 ? 0.704 : 0.88
    p.energy = Math.max(0, p.energy - 7)
    const ball = this.owner ?? this.ball
    if (ball && dist(p, ball) < 2.4) {
      const dir = norm(ball.x - p.x, ball.z - p.z)
      const force = (!p.team && this.sprint ? 3.2 : 1.9) * clamp(dist(p, ball) - 0.8)
      p.vx = dir.x * force
      p.vz = dir.z * force
    }
    this.play('jump')
  }
  private steal(p: Player) {
    const q = this.owner
    if (p.guardCD > 0 || p.high || !q || p.team === q.team || p.action === 'stun') return
    p.act('swipe', 0.34)
    p.guardCD = !p.team && this.combo === 2 ? 0.84 : 1.05
    const boost = !p.team && this.has(4)
    const range = boost ? 1.94 : 1.47
    const chance = p.team
      ? (0.15 + this.level * 0.1) * (q === this.me && this.stance ? 0.32 : 1) * (this.has(7) ? 0.54 : 1)
      : 0.31 + (p.a.guard - 65) * 0.006 + (boost ? 0.15 : 0) + (2 - this.level) * 0.06
    if (
      dist(p, q) < range &&
      !q.high &&
      !q.dodging &&
      q.action !== 'load' &&
      q.action !== 'pass' &&
      this.random() < chance
    ) {
      this.play('steal')
      if (!p.team) this.stats.steals++
      q.act('stun', 0.38)
      p.launchHeight = p.elevation
      p.act('catch', 0.18)
      this.take(p)
      this.label(p, '抢断！', colors[p.team])
    } else {
      this.play('squeak')
      if (!p.team) this.label(p, dist(p, q) >= range ? '再靠近些' : '抢断落空', '#f4f5fb')
    }
  }
  private drive(p: Player, dunk: boolean) {
    if (!p.team) this.charge = 0
    p.act(dunk ? 'dunk' : 'layup', dunk ? 0.78 : 0.7)
    p.energy = Math.max(p.energy - (!p.team && dunk && this.combo === 1 ? 6 : 12), 0)
    const to = norm(p.x, p.z - hoop.z)
    p.dash = { x: to.x * (dunk ? 0.36 : 0.62), z: hoop.z + Math.max(0.26, to.z * (dunk ? 0.35 : 0.7)) }
    this.play('jump')
  }
  private release(p: Player) {
    const clutch = p.clutch,
      dunk = p.action === 'dunk' && !clutch,
      close = p.finishing
    const d = dist(p, hoop)
    const early = this.charge < this.chargeCenter,
      error = Math.abs(this.charge - this.chargeCenter)
    const perfect = !p.team && !close && error <= this.chargeHalf
    const far = !close && three(p.jumpType === 'fade' ? p.start : p)
    const card = !p.team && far && this.has(6)
    let chance = close
      ? 0.79 + (p.a.power - 70) * 0.004 + (dunk ? 0.06 : 0) + (dunk && !p.team && this.has(2) ? 0.09 : 0)
      : 0.64 + (p.a.shot - 75) * 0.006 - 0.042 * Math.max(0, d - 3) * (card ? 0.55 : 1) + (card ? 0.11 : 0)
    chance += p.team
      ? [-0.19, -0.015, 0.105][this.level]
      : (close ? 0 : perfect ? 0.45 : 0.14 - Math.min(0.31, error * 0.61)) +
        (p.catchBoost > 0 ? (this.combo === 0 ? 0.19 : 0.12) : 0) +
        (1 - this.level) * 0.043
    let pressure = 0,
      blocked: Player | undefined
    for (const q of this.players) {
      if (q.team === p.team || q.action === 'stun') continue
      const dd = dist(q, p)
      const defense =
        (!q.team && this.has(7) ? 1.42 : 1) * (q.a.guard / 85) * (q === this.me && this.stance ? 1.18 : 1)
      const ahead = (q.x - p.x) * -p.x + (q.z - p.z) * (hoop.z - p.z) > -0.25 * d
      const contest = clamp((2.12 - dd) / 1.48) * defense * (ahead ? 1 : 0.42)
      pressure = Math.max(
        pressure,
        contest * (q.action === 'block' ? 1.6 : q.action === 'contest' ? 1.75 : 1),
      )
      const reach = (!q.team && this.has(8) ? 2.16 : 1.54) + 0.18 * (q.a.size - 1)
      if (
        q.action === 'block' &&
        q.t > 0.08 &&
        q.t < 0.82 &&
        dd < reach &&
        ahead &&
        this.random() < (q === this.me ? 0.84 : 0.5) * (clutch && q.t > 0.49 ? 0.13 : dunk ? 0.36 : 1)
      )
        blocked = q
    }
    if (clutch) {
      // A defender who waited can still challenge. Switching hands costs touch.
      pressure *= 0.52
      chance -= 0.055
    }
    if (!close && p.jumpType === 'fade') {
      pressure *= 0.66
      chance -= 0.045
    }
    if (!close && p.jumpType === 'float') {
      chance += d < 4 ? 0.105 : -0.115
    }
    chance -= pressure * (dunk ? 0.09 : perfect ? 0.145 : 0.245)
    if (p.energy < 10) chance -= 0.085
    if (!p.team) this.stats.shots++
    if (!close) {
      p.launchHeight = p.elevation
      p.act('release', 0.39)
    }
    const start = p.rig.contact(p)
    if (blocked) {
      this.play('block')
      this.label(blocked, '封盖！', colors[blocked.team])
      this.shake = 0.13
      this.rebound(p, start, start.y)
      return
    }
    const good = this.random() < clamp(chance, 0.07, perfect ? 0.99 : 0.955)
    const b = this.flight(
      'shot',
      p,
      start,
      start.y,
      { x: good ? 0 : this.random() < 0.5 ? -0.29 : 0.29, z: hoop.z },
      3.05,
      dunk ? 0.03 : clutch ? 0.57 : close ? 0.52 : (p.jumpType === 'float' ? 1.35 : 0.82) + d * 0.11,
      dunk ? 0.11 : clutch ? 0.42 : close ? 0.37 : 0.47 + 0.066 * d,
    )
    b.points = far ? 3 : 2
    b.good = good
    b.perfect = perfect
    b.dunk = dunk
    b.clutch = clutch
    this.play(perfect ? 'perfect' : 'shoot')
    if (!p.team && !close)
      this.label(
        p,
        perfect
          ? '完美出手'
          : pressure > 0.75
            ? '受到干扰'
            : error < 0.23
              ? '出手不错'
              : early
                ? '出手偏早'
                : '出手偏晚',
        perfect ? '#72ff96' : '#fff',
      )
  }
  private rebound(p: Player, start: Point, y: number) {
    const angle = this.random() * Math.PI
    const d = 1.32 + this.random() * 1.93
    const target = {
      x: clamp(start.x + Math.cos(angle) * d, -7.18, 7.18),
      z: clamp(start.z + Math.sin(angle) * d, 0.36, 11.12),
    }
    this.flight('rebound', p, start, y, target, 0.19, 0.75, 0.86)
    this.shotClock = 18
  }
  private advanceBall(dt: number) {
    const b = this.ball!
    b.elapsed += dt
    const t = clamp(b.elapsed / b.duration)
    if (b.receiver) {
      const q = b.receiver,
        h = q.rig.chest,
        s = q.a.size
      b.to.x = q.x + s * (h[0] + 0.32 * Math.sin(q.rig.ribs))
      b.to.z = q.z + s * (h[2] + 0.32 * Math.cos(q.rig.ribs))
      b.endY = s * (h[1] - 0.17)
    }
    b.x = lerp(b.from.x, b.to.x, t)
    b.z = lerp(b.from.z, b.to.z, t)
    b.y = lerp(b.startY, b.endY, t) + 4 * t * (1 - t) * b.lift
    if (b.mode === 'rebound' && t > 0.32) {
      let best: Player | undefined,
        max = -Infinity
      for (const p of this.players) {
        if (p.action === 'stun' || p.attacking) continue
        const jump = p.action === 'block' && p.t < 0.9
        const reach = 0.76 + p.a.power * 0.002 + (jump ? (!p.team && this.has(8) ? 1.13 : 0.66) : 0)
        const d = dist(p, b)
        if (b.y > p.a.size * 1.73 + (jump ? p.elevation + 0.45 : 0) || d > reach) continue
        const value = reach - d + (p.a.power - 70) * 0.012 + (p === this.me && this.stance ? 0.36 : 0)
        if (value > max) {
          best = p
          max = value
        }
      }
      if (best) {
        if (!best.team) this.stats.rebounds++
        best.launchHeight = best.elevation
        best.rig.receive(best, b)
        this.take(best)
        this.shotClock = 18
        best.act('catch', 0.2)
        this.label(best, '篮板', colors[best.team])
        this.play('bounce')
        return
      }
      if (t >= 1)
        b.y =
          0.18 +
          Math.abs(Math.sin((b.elapsed - b.duration) * 7)) * 0.62 * Math.exp(-1.7 * (b.elapsed - b.duration))
    }
    if (t < 1) return
    if (b.mode === 'pass') {
      const q = b.receiver!
      q.launchHeight = q.elevation
      q.rig.receive(q, b)
      this.take(q)
      q.act('catch', 0.17)
      if (!q.team && this.has(3)) q.catchBoost = this.combo === 0 ? 3 : 2
      if (!q.team && this.catchShoot && this.keys.has('KeyD')) {
        this.catchShoot = false
        this.keys.delete('KeyD')
        this.down('KeyD')
      }
      this.play('bounce')
    } else if (b.mode === 'shot') {
      if (b.good) {
        const side = b.shooter.team
        if (!side) this.stats.made++
        this.score[side] += b.points
        this.play(b.dunk ? 'dunk' : 'swish')
        this.net = 0.51
        this.shake = b.dunk ? 0.33 : 0.066
        this.flash = b.dunk ? 0.15 : 0
        this.flight('net', b.shooter, hoop, 3.05, { x: 0, z: hoop.z + 0.3 }, 0.13, 0, 0.48)
        this.stop(
          1 - side,
          (side ? '对方' : '我方') +
            (b.clutch ? '拉杆上篮' : b.dunk ? '暴扣' : b.points === 3 ? '三分命中' : '得分') +
            '  +' +
            b.points,
          true,
        )
      } else {
        this.play('clank')
        this.rebound(b.shooter, b, 3.1)
      }
    } else if (b.mode === 'net')
      b.y =
        0.14 +
        Math.abs(Math.sin((b.elapsed - b.duration) * 7)) * 0.94 * Math.exp(-1.5 * (b.elapsed - b.duration))
  }
  private run(p: Player, dir: Point, speed: number, dt: number) {
    const damp = 1 - Math.exp(-dt * 15)
    p.vx = lerp(p.vx, dir.x * speed, damp)
    p.vz = lerp(p.vz, dir.z * speed, damp)
    p.x += p.vx * dt
    p.z += p.vz * dt
  }
  private seek(p: Player, aim: Point, speed: number, dt: number) {
    const distance = dist(p, aim)
    this.run(p, norm(aim.x - p.x, aim.z - p.z), Math.min(distance * 5, speed), dt)
  }
  private guardTarget(p: Player, q: Player) {
    const r = dist(q, hoop)
    const gap = (p.team ? [1.61, 1.18, 0.93][this.level] : 1.08) + 0.12 * Math.sin(this.total * 2 + p.id)
    const f = Math.min(0.82, (q === this.owner ? gap : 1.35) / Math.max(0.1, r))
    const sideStep = (q.x > 0 ? -1 : 1) * (0.43 + 0.16 * Math.cos(p.id + this.total * 0.78))
    const initial = q === this.owner ? 0.8 * clamp((2.9 - this.sinceCheck) / 1.8) : 0
    if (q === this.owner && q.action === 'load' && p.team > 0 && this.level > 0) {
      const close = this.level === 2 ? 0.65 : 0.94
      return { x: lerp(q.x, 0, close / Math.max(r, 1)), z: lerp(q.z, hoop.z, close / Math.max(r, 1)) }
    }
    return { x: lerp(q.x, 0, f) + sideStep + (q.x > 0 ? -initial : initial), z: lerp(q.z, hoop.z, f) }
  }
  private human(p: Player, dt: number) {
    const dir = this.direction()
    const moving = !!(dir.x || dir.z)
    const fast = moving && this.sprint && p.energy > 1 && !this.stance
    const speed = (3.1 + p.a.move * 0.018) * (fast ? (this.has(5) ? 1.52 : 1.36) : 1)
    if (!moving && this.stance && this.side === 1 && this.owner)
      this.seek(p, this.guardTarget(p, this.owner), speed * 0.94, dt)
    else this.run(p, dir, speed * (this.stance ? (this.attacking ? 0.46 : 0.74) : 1), dt)
    if (fast) p.energy = Math.max(0, p.energy - dt * (this.has(5) ? 11.4 : 19))
    else p.energy = Math.min(100, p.energy + dt * 10)
  }
  private offense(p: Player, dt: number, speed: number) {
    if (this.clear) {
      if (p.decision <= 0) {
        const q = this.passTarget(p)
        if (three(q)) {
          this.pass(p, q)
          return
        }
        p.decision = 0.35
      }
      this.seek(p, { x: clamp(p.x * 1.9, -6.74, 6.74), z: 9.1 }, speed, dt)
      return
    }
    const d = dist(p, hoop)
    const def = this.nearest(p, 0)
    const near = dist(p, def)
    const urgent = this.shotClock < 2 || (!this.overtime && this.clock < 1.8)
    if (p.decision <= 0 || urgent) {
      const q = this.passTarget(p)
      const open = dist(q, this.nearest(q, 0))
      const passChance = (near < 1.9 ? 0.46 : 0.22) + (open > 2.3 ? 0.27 : 0)
      if (!urgent && this.stops < 3 && p.held < 3.7 && d > 1.67 && this.random() < passChance) {
        this.pass(p, q)
        return
      }
      if (d < 1.7) {
        this.drive(p, p.a.power > 83 || this.random() < 0.29)
        return
      }
      if (
        urgent ||
        p.held > 3.1 ||
        this.stops >= 3 ||
        (near > 2.3 && d < 6) ||
        (d < 5.3 && this.random() < 0.55) ||
        (p.a.shot > 84 && this.random() < 0.56)
      ) {
        p.act('load', 0.66 + 0.14 * (2 - this.level))
        return
      }
      p.decision = 0.65 + this.random() * 0.6
      if (near < 1.9 && p.dodgeCD <= 0 && this.random() < 0.38 + 0.17 * this.level) {
        this.dodge(p)
        return
      }
      const lane = p.x > 0 ? 1 : -1
      p.target = { x: lane * (0.65 + 2.25 * this.random()), z: hoop.z + 0.45 + this.random() * 0.85 }
    }
    this.seek(p, p.target, speed * 0.8, dt)
  }
  private bot(p: Player, dt: number) {
    const speed = (3.13 + p.a.move * 0.013) * (p.team ? [0.73, 0.91, 1.09][this.level] : 0.91)
    p.energy = Math.min(100, p.energy + 8 * dt)
    const b = this.ball
    const focus = this.owner ?? b ?? hoop
    if (b?.mode === 'rebound') {
      this.seek(p, b.to, speed * (p.team ? 0.9 : 1), dt)
      if (dist(p, b) < 1.45 && b.elapsed > 0.32 && b.elapsed < 0.58 && p.guardCD <= 0 && p.a.power > 80)
        this.jump(p)
      return
    }
    if (b?.mode === 'shot') {
      const side = p.id % 3 === 1 ? -1 : 1
      this.seek(p, { x: side * (p.id % 3 === 0 ? 2 : 1), z: p.team ? 2.89 : 3.3 }, speed * 0.85, dt)
      return
    }
    if (this.owner === p) {
      this.offense(p, dt, speed)
      return
    }
    if (b?.receiver === p) {
      this.run(p, { x: 0, z: 0 }, 0, dt)
      return
    }
    if (p.team === this.side) {
      // Fill the opposite wing or cut when the ball moves out of the lane.
      if (p.decision <= 0) {
        const others = this.players.filter((q) => q.team === p.team && q !== this.owner && q !== b?.receiver)
        const sign = others[0] === p ? -1 : 1
        const f = Math.sin(this.total * 1.47 + p.id * 4)
        const t = this.sinceCheck
        const cut = p.a.power >= 78 && Math.sin(this.total * 0.87 + p.id) > 0.06 && dist(focus, hoop) > 3.35
        p.target =
          t < 1
            ? { x: p.x, z: p.z }
            : this.clear
              ? { x: sign * 6.43, z: 5.95 + 0.85 * f }
              : cut
                ? { x: sign * (1.61 + f * 0.64), z: 2.89 + 0.82 * f }
                : { x: sign * (5.17 + f * 1.05), z: (focus.z > 6.5 ? 4.41 : 6.77) + 1.53 * f }
        if (dist(p.target, focus) < 2.6) p.target.z = focus.z > 5 ? 2.63 : 8.5
        p.decision = 0.38
      }
      this.seek(p, p.target, speed * 0.76, dt)
    } else {
      const q = this.players[(p.id % 3) + (this.side ? 3 : 0)]
      if (p.decision <= 0) {
        p.target = this.guardTarget(p, q)
        p.decision = p.team ? [0.34, 0.21, 0.13][this.level] : 0.2
        if (q === this.owner) {
          const d = dist(p, q)
          if (
            ((q.action === 'load' && q.t > 0.23) || q.action === 'dunk' || q.action === 'layup') &&
            d < 1.67 &&
            p.guardCD <= 0
          ) {
            if (this.random() < (p.team ? [0.12, 0.34, 0.56][this.level] : 0.34)) this.jump(p)
          } else if (
            d < 1.4 &&
            q.held > 1.4 &&
            p.guardCD <= 0 &&
            this.random() < (p.team ? [0.055, 0.091, 0.12][this.level] : 0.071)
          ) {
            this.steal(p)
          }
        }
      }
      this.seek(p, p.target, speed, dt)
    }
  }
  private updatePlayer(p: Player, dt: number) {
    p.dodgeCD = Math.max(0, p.dodgeCD - dt)
    p.recoverCD = Math.max(0, p.recoverCD - dt)
    p.guardCD = Math.max(0, p.guardCD - dt)
    p.catchBoost = Math.max(0, p.catchBoost - dt)
    p.decision -= dt
    if (this.owner === p) {
      p.held += dt
      if (p.dodging) {
        if (p.t < 0.5 && p.t + dt / p.duration >= 0.5) this.play('bounce')
        p.dribble = p.t
      } else if (p.action === 'idle') {
        const prev = p.dribble
        p.dribble += dt * (1.75 + 0.16 * Math.hypot(p.vx, p.vz))
        // Change to the outside hand on the next bounce when running across the key.
        if (Math.floor(prev + 0.73) !== Math.floor(p.dribble + 0.73)) {
          const lateral = p.vx * (hoop.z - p.z) + p.vz * p.x
          if (Math.abs(lateral) > 2.4 * dist(p, hoop)) p.hand = Math.sign(lateral)
        }
        if (Math.floor(prev + 0.5) !== Math.floor(p.dribble + 0.5)) this.play('bounce')
      } else p.dribble = 0
    }
    p.remain = Math.max(0, p.remain - dt * (p.earlyRelease ? 3.5 : 1))
    if (p.action === 'load' && this.owner === p) {
      p.vx *= Math.exp(-25 * dt)
      p.vz *= Math.exp(-25 * dt)
      if (!p.team && !p.earlyRelease) this.charge = clamp(p.t * 1.2)
      if (p.jumpType === 'fade' && p.t > 0.32) {
        const back = norm(p.start.x, p.start.z - hoop.z),
          d = 0.57 * smooth(clamp((p.t - 0.32) / 0.48))
        p.x = p.start.x + back.x * d
        p.z = p.start.z + back.z * d
      }
      if (!p.team && dist(p, hoop) < 1.64 && p.jumpType === 'normal' && !p.stepShot && p.t > 0.16)
        this.drive(p, false)
      else if (!p.remain || (p.earlyRelease && p.t >= 0.57)) this.release(p)
    } else if (p.dodging || p.action === 'recover') {
      const r = smooth(p.t)
      p.x = p.start.x + p.dash.x * r
      p.z = p.start.z + p.dash.z * r
      p.vx = (p.dash.x * p.t * (1 - p.t) * 6) / p.duration
      p.vz = (p.dash.z * p.t * (1 - p.t) * 6) / p.duration
    } else if (p.action === 'pass') {
      this.run(p, { x: 0, z: 0 }, 0, dt)
      if (this.owner === p && p.t >= 0.27) this.sendPass(p)
    } else if (p.finishing) {
      const t = smooth(clamp(p.t * 1.76))
      p.x = lerp(p.start.x, p.dash.x, t)
      p.z = lerp(p.start.z, p.dash.z, t)
      if (p.clutch) {
        const side = norm(hoop.z - p.start.z, p.start.x)
        const drift = 0.28 * smooth(p.clutchProgress)
        p.x += drift * side.x
        p.z += drift * side.z
      }
      p.vx = p.vz = 0
      if (p.t >= p.finishAt && this.owner === p) this.release(p)
    } else if (
      p.action === 'stun' ||
      p.action === 'release' ||
      p.action === 'block' ||
      p.action === 'swipe'
    ) {
      this.run(p, { x: 0, z: 0 }, 0, dt)
    } else if (p === this.me) this.human(p, dt)
    else this.bot(p, dt)
    if (!p.remain && p.action !== 'idle') {
      const chain = p === this.me && p === this.owner && p.dodging
      if (chain && p.action === 'step') this.stepShotUntil = this.total + 0.22
      p.act('idle', 0)
      if (chain && this.bufferedShot) {
        const next = this.bufferedShot
        this.bufferedShot = undefined
        this.beginShot(p, next)
        if (next.double) this.changeHands(p)
        if (next.released) this.finishInput(p)
      }
    }
  }
  private separate() {
    for (const p of this.players) {
      for (let j = p.id + 1; j < this.players.length; j++) {
        const q = this.players[j]
        if (q.dodging || p.dodging || p.attacking || q.attacking) continue
        const d = dist(p, q)
        const r =
          0.4 * (q.a.size + p.a.size) +
          (this.stance && (p === this.me || q === this.me) && this.ball?.mode === 'rebound' ? 0.25 : 0)
        if (d >= r) continue
        const ux = (q.x - p.x) / (d || 1) || (!d ? 1 : 0),
          uz = (q.z - p.z) / (d || 1)
        const w = (r - d) * 0.46
        p.x -= ux * w
        p.z -= uz * w
        q.x += ux * w
        q.z += uz * w
      }
      p.x = clamp(p.x, -7.13, 7.13)
      p.z = clamp(p.z, 0.44, 11.11)
    }
  }
  tick(dt: number) {
    if (this.over) return
    this.total += dt
    this.net = Math.max(0, this.net - dt)
    this.shake = Math.max(0, this.shake - dt)
    this.flash = Math.max(0, this.flash - dt)
    this.bannerTime = Math.max(0, this.bannerTime - dt)
    for (const l of this.labels) l.time -= dt
    this.labels = this.labels.filter((l) => l.time > 0)
    if (this.resetIn > 0) {
      if (this.ball) this.advanceBall(dt)
      // Finish jump and landing animations during the check-ball break.
      for (const p of this.players) if (p.remain > 0) p.remain = Math.max(0, p.remain - dt)
      for (const p of this.players) p.rig.step(this, p, dt)
      this.resetIn = Math.max(0, this.resetIn - dt)
      if (!this.resetIn) {
        if (
          Math.max(...this.score) >= 11 ||
          (this.overtime && this.score[0] !== this.score[1]) ||
          !this.clock
        )
          this.end()
        else this.check(this.afterReset)
      }
      return
    }
    this.sinceCheck += dt
    if (!this.overtime) this.clock = Math.max(0, this.clock - dt)
    if (!this.overtime && this.clock <= 0 && this.ball?.mode !== 'shot') {
      this.afterReset = 1 - this.side
      this.end()
      return
    }
    if (!this.ball || this.ball.mode === 'pass') {
      const prev = this.shotClock
      this.shotClock = Math.max(0, this.shotClock - dt)
      if (Math.ceil(this.shotClock) < Math.ceil(prev) && this.shotClock <= 4) this.play('clock')
      if (this.shotClock <= 0) {
        this.stop(1 - this.side, '进攻超时 · 交换球权')
        return
      }
    }
    for (const p of this.players) this.updatePlayer(p, dt)
    this.separate()
    if (this.ball) this.advanceBall(dt)
    for (const p of this.players) p.rig.step(this, p, dt)
    if (this.owner && this.clear && three(this.owner)) {
      this.clear = false
      this.announce('可以进攻', 0.66, colors[this.side])
    }
  }
}
