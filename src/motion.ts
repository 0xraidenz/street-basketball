import { type Match, type Player, clamp, lerp, smooth, hoop } from './match'
import {
  v,
  up,
  add,
  sub,
  unit,
  blend,
  mul,
  length,
  local,
  forward,
  right,
  joint,
  reach,
  angleDelta,
  dot,
} from './vec'

const { sin, cos, PI, atan2, exp, abs, max, min } = Math
const ease = (x: number, a = 0, b = 1) => smooth(clamp((x - a) / (b - a)))
const pulse = (x: number, a: number, b: number, end: number) => ease(x, a, b) * (1 - ease(x, b, end))
// Two ballistic arcs meet at the floor; vertical speed peaks just before contact.
const bounce = (phase: number) => 1 - (1 - abs(phase * 2 - 1)) ** 2
function chaseAngle(a: number, b: number, speed: number, dt: number) {
  const delta = angleDelta(a, b)
  return a + clamp(delta * (1 - exp(-speed * dt)), -dt * 17, dt * 17)
}
export class Limb {
  hip = v()
  knee = v()
  ankle = v()
  toe = v()
  shoulder = v()
  elbow = v()
  wrist = v()
  palm = v()
  // World-space contact is carried between steps instead of following the pelvis.
  anchor = v()
  swingStart = v()
  planted = false
  footYaw = 0
  open = 0
  lift = 0
}
export class Rig {
  limbs = [new Limb(), new Limb()]
  waist = v()
  chest = v()
  neck = v()
  head = v()
  ball = v()
  gather = v()
  lastAction = ''
  yaw = 0
  hips = 0
  ribs = 0
  look = 0
  pitch = 0
  nod = 0
  cycle = 0
  pace = 0
  guard = 0
  post = 0
  driving = 0
  momentum = v()
  cut = 0
  sink = 0
  hand = -1
  lean = 0
  rise = 0
  lastX = 0
  lastZ = 0
  plant = 0
  // The same ball centre drives the hand IK, the mesh and the first frame of a pass or shot.
  contact(p: Player) {
    const s = p.a.size
    return { x: p.x + this.ball[0] * s, y: this.ball[1] * s, z: p.z + this.ball[2] * s }
  }
  receive(p: Player, b: { x: number; y: number; z: number }) {
    const s = p.a.size
    const point = v((b.x - p.x) / s, b.y / s, (b.z - p.z) / s)
    this.ball = reach(this.chest, point, 0.61)
    this.lastAction = ''
  }
  step(m: Match, p: Player, dt: number, reset = false, warmup = false) {
    const s = p.a.size,
      owner = m.owner === p,
      t = p.t,
      a = p.action,
      ctrl = m.me === p
    const isShot = a === 'load' || a === 'release',
      drive = p.finishing
    const block = a === 'block',
      fake = a === 'fake',
      pass = a === 'pass',
      caught = a === 'catch'
    const defense = m.side !== p.team && m.ball?.mode !== 'rebound'
    const isPost = owner && ctrl && m.stance && !fake
    const filter = (rate: number) => (reset ? 1 : 1 - exp(-dt * rate))
    if (reset) {
      this.pace = 0
      this.lastX = p.x
      this.lastZ = p.z
      this.cycle = p.id * 0.21
      this.post = 0
      this.driving = 0
      this.lastAction = ''
      this.plant = 0
      this.momentum = v()
    }
    const dx = (p.x - this.lastX) / (dt * s),
      dz = (p.z - this.lastZ) / (dt * s)
    this.lastX = p.x
    this.lastZ = p.z
    const speed = Math.hypot(dx, dz)
    const velocity = mul(v(dx, 0, dz), min(1, 6.25 / (speed || 1)))
    const moving = clamp(speed / 3.9)
    const rhythm = m.total * (1.45 + 0.036 * p.skin) + p.skin * 1.72
    const toRim = warmup ? -0.08 + 0.18 * sin(rhythm) + 0.14 * this.hand : atan2(-p.x, hoop.z - p.z)
    const focus = m.owner ?? m.ball ?? hoop
    const face = owner || isShot || drive ? toRim : atan2(focus.x - p.x, focus.z - p.z)
    const travel = speed > 0.1 ? atan2(dx, dz) : this.yaw
    const receiver = m.players[p.passTo]
    const passAim = pass && receiver ? atan2(receiver.x - p.x, receiver.z - p.z) : face
    let target = face
    if (isPost) target = face + 2.56 * p.hand
    else if (pass) target = passAim
    else if (!isShot && !drive && !block && !fake) {
      const stride =
        a === 'recover'
          ? 0.83
          : defense
            ? ctrl && m.stance
              ? 0.08
              : 0.33
            : a === 'step'
              ? 0.06
              : owner
                ? 0.8
                : 0.92
      target = face + angleDelta(face, travel) * stride * moving
    }
    this.yaw = reset ? target : chaseAngle(this.yaw, target, 15, dt)
    const f = forward(this.yaw),
      r = right(this.yaw)
    const push = sub(velocity, this.momentum)
    this.momentum = blend(this.momentum, velocity, filter(8))
    this.cut = lerp(this.cut, clamp(dot(push, r) * 0.041, -0.16, 0.16), filter(14))
    const carry = warmup && a === 'cross' ? lerp(p.crossFrom, p.hand, ease(t, 0.25, 0.78)) : p.hand
    this.hand = lerp(this.hand, carry, filter(12))
    const gaze = warmup
      ? 0.1 * sin(rhythm * 1.32) - 0.11 + 0.14 * this.hand
      : this.yaw + clamp(angleDelta(this.yaw, passAim), -0.9, 0.9)
    this.look = reset ? target : chaseAngle(this.look, gaze, 19, dt)
    this.pace = lerp(this.pace, isShot || drive || block ? 0 : moving, filter(17))
    this.post = lerp(this.post, isPost ? 1 : 0, filter(14))
    this.driving = lerp(this.driving, owner && !isShot && !drive && !fake ? 1 : 0, filter(19))
    this.guard = lerp(
      this.guard,
      defense && !block && !p.high && a !== 'recover' ? (ctrl && m.stance ? 1 : 0.77) : 0,
      filter(19),
    )
    const shuffle = this.guard * (1 - clamp(speed - 4.6))
    const cadence = 1.22 + 0.156 * min(6.3, speed) + 0.43 * shuffle
    const active = speed > 0.24 || this.pace > 0.17
    if (active) this.cycle += dt * cadence
    const phase = this.cycle % 1,
      wave = sin(2 * PI * (phase + 0.09)),
      gait = this.pace * (1 - 0.45 * shuffle)
    const breathe = sin(m.total * 3.2 + p.id * 1.43)
    const cross = a === 'cross' ? sin(t * PI) : 0,
      step = a === 'step' ? sin(t * PI) : 0
    const stumble = a === 'stun' ? sin(t * PI) : 0,
      swat = a === 'swipe' ? sin(t * PI) : 0
    const handsUp = a === 'contest' ? pulse(t, 0, 0.34, 1) : 0
    const wind = a === 'load' ? pulse(t, 0, 0.23, 0.49) : fake ? 0.55 * pulse(t, 0.38, 0.78, 1) : 0
    const squat =
      drive || block
        ? pulse(t, 0, 0.12, 0.28) + 0.86 * pulse(t, 0.77, 0.925, 1)
        : a === 'release'
          ? pulse(t, 0.62, 0.825, 1)
          : 0
    const reachUp = drive || block ? ease(t, 0.09, 0.46) * (1 - ease(t, p.clutch ? 0.76 : 0.63, 1)) : 0
    // A second D changes the active take-off. Tuck under the block, transfer
    // through two hands and reach across with the opposite shoulder and knee.
    const changeHand = p.clutchProgress
    const transfer = ease(changeHand, 0.26, 0.67)
    const tuck = pulse(changeHand, 0.03, 0.44, 0.96)
    const extendOther = ease(changeHand, 0.42, 0.98)
    const follow = a === 'release' ? 1 - ease(t, 0.43, 1) : 0
    const shotLift = a === 'load' ? ease(t, 0.16, p.team ? 0.94 : 0.61) : follow
    const dribblePhase = p.dribble % 1
    const breathing = 0.012 * breathe * (1 - this.pace)
    const dip =
      0.11 * this.guard +
      0.078 * this.driving +
      0.06 * gait +
      0.115 * cross +
      0.08 * step +
      0.18 * wind +
      0.17 * squat +
      0.12 * stumble +
      0.11 * swat +
      0.065 * this.post
    this.sink = lerp(this.sink, dip + clamp(length(push) * 0.01, 0, 0.055), filter(43))
    const drop =
      this.sink + (warmup ? 0.019 + 0.037 * sin(rhythm * 1.53) + 0.029 * (1 - bounce(dribblePhase)) : 0)
    this.rise = p.elevation / s
    const height =
      0.966 +
      this.rise +
      breathing -
      drop +
      0.031 * (1 - cos(phase * PI * 4)) * gait +
      0.035 * this.driving * bounce(dribblePhase) +
      0.032 * reachUp
    const shift = warmup ? 0.073 * this.hand + 0.045 * sin(m.total * 3.4) : 0
    const lateral = wave * gait * 0.046 - 0.051 * cross * p.hand + 0.039 * stumble + this.cut * 0.36 + shift
    const twist = sin(2 * PI * (phase + 0.02)) * gait
    const pelvis = this.yaw + 0.19 * twist + 0.12 * this.driving * this.hand + tuck * 0.29
    const thorax =
      this.yaw -
      0.28 * wave * gait +
      (warmup ? 0.32 : 0.19) * this.driving * this.hand -
      0.52 * cross * p.hand -
      0.13 * shotLift +
      0.32 * swat +
      0.31 * this.post * this.hand +
      0.51 * tuck -
      0.38 * extendOther * reachUp
    this.hips = reset ? pelvis : chaseAngle(this.hips, pelvis, 31, dt)
    this.ribs = reset ? thorax : chaseAngle(this.ribs, thorax, 48, dt)
    const lean =
      0.14 +
      drop * 1.35 +
      0.16 * gait +
      0.14 * cross +
      0.14 * swat -
      0.32 * stumble -
      0.13 * reachUp -
      0.13 * shotLift -
      (p.jumpType === 'fade' ? 0.36 : 0) * shotLift -
      0.31 * tuck
    this.lean = lerp(this.lean, lean, filter(23))
    this.waist = local(v(), this.yaw, lateral, height, -0.045 - drop * 0.45 + stumble * 0.14)
    this.chest = local(
      this.waist,
      this.ribs,
      0.046 * wave * gait -
        0.09 * p.hand * cross +
        this.cut +
        0.103 * extendOther * reachUp +
        (warmup ? 0.052 * this.hand * (1 - bounce(dribblePhase)) : 0),
      0.54 * cos(this.lean),
      0.54 * sin(this.lean),
    )
    this.chest = add(this.chest, this.momentum, 0.01 * gait)
    this.neck = local(this.chest, this.ribs, 0, 0.052, 0.024)
    this.pitch = lerp(
      this.pitch,
      (warmup ? 0.183 + 0.054 * cos(rhythm * 1.44) : 0.12) +
        0.14 * shotLift +
        0.22 * reachUp -
        0.18 * cross -
        0.065 * this.driving,
      filter(16),
    )
    this.head = local(this.neck, this.look, 0, 0.17, 0.026 + 0.038 * gait)
    this.nod = wave * gait * 0.042 + 0.08 * cross * p.hand + 0.04 * breathe

    // Gather, raise, extend and release. A crossover changes hands on its single floor contact.
    const change = reset || a !== this.lastAction
    if (change) this.gather = this.ball
    const floor = 0.145 / s
    let ball = local(
      v(),
      this.ribs,
      this.hand * (0.455 + 0.049 * gait + 0.052 * this.post + (warmup ? 0.034 + 0.047 * sin(rhythm) : 0)),
      floor + (1.005 - 0.2 * this.post - 0.105 * gait - floor) * bounce(dribblePhase),
      0.224 + 0.18 * gait + 0.03 * breathe,
    )
    if (a === 'cross') {
      const lateral =
        lerp(p.crossFrom, p.hand, ease(t, 0.08, 0.87)) - 0.64 * p.hand * cross * +(p.hand === p.crossFrom)
      ball = local(v(), this.yaw, lateral * 0.51, floor + 0.635 * bounce(t), 0.46 + 0.135 * cross)
      ball = blend(this.gather, ball, ease(t, 0, 0.24))
    } else if (pass) {
      const push = local(this.chest, passAim, 0, -0.089, 0.51)
      ball = blend(this.gather, push, ease(t, 0, 0.266))
    } else if (isShot || fake || drive || caught) {
      const set = local(this.chest, this.ribs, -0.04, -0.19, 0.34)
      const above = local(this.neck, this.look, -0.088, 0.25, 0.265)
      const extend =
        p.jumpType === 'float'
          ? local(this.chest, this.look, -0.24, 0.58, 0.44)
          : local(this.chest, this.look, -0.152, 0.685, 0.29)
      if (caught) {
        const grip = blend(this.gather, local(this.chest, this.ribs, 0, -0.17, 0.32), ease(t, 0, 0.5))
        ball = blend(grip, ball, ease(t, 0.31, 1))
      } else if (drive) {
        ball = blend(this.gather, set, ease(t, 0, 0.16))
        ball = blend(
          ball,
          local(this.chest, this.ribs, -0.24, 0.65, a === 'dunk' ? 0.22 : 0.405),
          ease(t, 0.12, 0.5),
        )
        if (p.clutch) {
          const across = local(this.chest, this.ribs, lerp(-0.3, 0.32, transfer), -0.17, 0.374)
          const finish = local(this.chest, this.ribs, 0.4, 0.618, 0.273)
          ball = blend(ball, across, ease(changeHand, 0.03, 0.45))
          ball = blend(ball, finish, extendOther)
        }
      } else if (fake) {
        ball = blend(this.gather, above, ease(t, 0, 0.38))
        ball = blend(ball, set, ease(t, 0.38, 0.95))
      } else {
        ball = blend(this.gather, set, ease(t, 0, 0.18))
        ball = blend(ball, above, ease(t, 0.18, p.team ? 0.7 : 0.41))
        ball = blend(ball, extend, ease(t, p.team ? 0.7 : 0.4, p.team ? 1 : 0.63))
      }
    } else if (a === 'step') {
      ball = local(v(), this.ribs, p.hand * 0.42, floor + 0.63 * bounce(t), 0.29)
      ball = blend(this.gather, ball, ease(t, 0, 0.26))
    }
    if (owner && change && a === 'idle' && !reset) this.plant = 0.1
    this.plant = max(0, this.plant - dt)
    this.ball =
      this.plant > 0 && a === 'idle' ? blend(this.gather, ball, ease(0.1 - this.plant, 0, 0.1)) : ball
    if (reset) this.ball = ball
    const base = v(p.x / s, 0, p.z / s)
    for (let i = 0; i < 2; i++) {
      const limb = this.limbs[i],
        sign = i * 2 - 1
      const footPhase = (phase + i * 0.5) % 1
      const contactTime = lerp(0.49, 0.29, gait) + 0.08 * shuffle
      const swing = clamp((footPhase - contactTime) / (1 - contactTime))
      const stepLift = sin(PI * swing)
      const stance = local(
        base,
        this.hips,
        sign * (0.178 + 0.13 * this.guard + (warmup ? 0.099 : 0.067) * this.driving + 0.09 * stumble),
        0.092,
        sign * 0.09,
      )
      const airborne = drive || block || isShot || p.elevation > 0.01
      if (reset) {
        limb.planted = true
        limb.anchor = limb.swingStart = stance
        limb.footYaw = this.hips + sign * 0.16
      }
      if (active && !airborne) {
        const lead = blend(this.momentum, velocity, 0.66)
        const place = add(
          local(base, this.hips, sign * (0.112 + 0.141 * shuffle), 0.092, sign * 0.025),
          lead,
          (0.48 * contactTime) / cadence,
        )
        if (footPhase <= contactTime) {
          // While this foot bears weight it stays fixed on the floor.
          if (!limb.planted) {
            limb.planted = true
            limb.anchor = place
          }
          limb.swingStart = limb.anchor
        } else {
          if (limb.planted) limb.swingStart = limb.anchor
          limb.planted = false
          const target = add(place, lead, (1 - footPhase) / cadence)
          limb.anchor = blend(limb.swingStart, target, ease(swing))
          limb.anchor[1] = 0.092 + (0.057 + 0.206 * gait) * stepLift ** 1.35 * (1 - 0.32 * shuffle)
          limb.footYaw = chaseAngle(limb.footYaw, this.hips + sign * 0.1, 18, dt)
        }
      } else {
        const delta = length(sub(stance, limb.anchor))
        if (delta > 0.12 || !limb.planted || airborne) {
          limb.anchor = blend(limb.anchor, stance, filter(17))
          limb.planted = delta < 0.014
        }
        limb.footYaw = chaseAngle(limb.footYaw, this.hips + sign * 0.19, 12, dt)
      }
      const ankle = sub(limb.anchor, base)
      const kneeDrive = drive ? (sign === 1 ? 1 - transfer : transfer) : 0
      const airborneLift = reachUp * lerp(0.1, 0.45, kneeDrive) + follow * 0.038
      ankle[1] += this.rise + airborneLift + 0.06 * step
      let targetFoot = add(ankle, f, reachUp * lerp(-0.27, 0.34, kneeDrive) + follow * 0.1)
      if (drive) targetFoot = add(targetFoot, r, sign * reachUp * 0.132)
      limb.hip = local(this.waist, this.hips, sign * 0.095, 0, 0)
      const centre = v(limb.hip[0], targetFoot[1], limb.hip[2])
      if (!limb.planted || speed > 5.7) {
        targetFoot = reach(centre, targetFoot, 0.48 + 0.055 * gait)
      }
      // Limit leg extension during sharp cuts, and lead the turn with the knee.
      limb.ankle = reach(limb.hip, targetFoot, 0.957)
      const roll = stepLift * (1.28 - 1.26 * swing) * gait
      limb.lift = lerp(limb.lift, active && !airborne ? roll : reachUp * 0.73, filter(30))
      limb.toe = unit(add(forward(limb.footYaw), up, -0.88 * limb.lift))
      limb.knee = joint(limb.hip, limb.ankle, add(f, r, sign * (0.23 + 0.32 * this.guard)), 0.489, 0.476)
      const bulk = p.skin === 1 || p.skin === 4 ? 0.89 : p.skin === 2 || p.skin === 5 ? 1.1 : 1
      limb.shoulder = local(
        this.chest,
        this.ribs,
        0.194 * sign * bulk,
        sign *
          (0.03 * wave * gait -
            0.063 * this.cut -
            0.055 * p.hand * cross -
            (warmup ? 0.035 * this.hand * (1 - bounce(dribblePhase)) : 0)) +
          0.033 * shotLift -
          0.042,
        0,
      )
      const ready = sin(m.total * 3.3 + p.id + sign * 0.8)
      let wrist = local(
        limb.shoulder,
        this.ribs,
        sign * (0.096 + 0.031 * ready),
        -0.455 + 0.069 * ready,
        0.223 + 0.053 * ready,
      )
      const swingArm = sign * wave
      const runWrist = local(
        limb.shoulder,
        this.ribs,
        sign * 0.075,
        -0.272 + 0.23 * swingArm,
        0.108 + 0.334 * swingArm,
      )
      wrist = blend(wrist, runWrist, gait)
      wrist = blend(
        wrist,
        local(
          limb.shoulder,
          this.ribs,
          sign * (0.47 + 0.068 * wave * gait),
          -0.08 + 0.138 * sign + 0.093 * breathe + 0.14 * sign * gait * wave,
          0.255 + 0.056 * cos(m.total * 4 + p.id),
        ),
        this.guard,
      )
      let open = max(this.guard, handsUp, reachUp, follow)
      let palm = local(v(), this.ribs, sign * 0.11, -0.94 + 1.1 * gait, 0.45 + 0.4 * gait)
      palm = blend(palm, local(v(), this.ribs, sign * 0.86, 0.43, 0.23), this.guard)
      let ballWeight = 0
      if (owner) {
        const gripSide = a === 'cross' ? lerp(p.crossFrom, p.hand, ease(t, 0.27, 0.72)) : this.hand
        const sideMix = (sign * gripSide + 1) * 0.5
        const offset = local(this.ball, this.ribs, sign * 0.035, 0.143, -0.076)
        offset[1] = max(offset[1], this.waist[1] - 0.16 + 0.08 * bounce(dribblePhase))
        const relax = warmup ? (0.58 + 0.35 * sin(rhythm * 1.25)) * (1 - cross) : 0
        const other = local(
          limb.shoulder,
          this.ribs,
          sign * (0.184 + 0.05 * this.post + (warmup ? 0.071 * ready - 0.121 * relax : 0)),
          -0.303 + 0.21 * swingArm * gait + 0.028 * breathe - 0.235 * relax,
          0.344 + 0.265 * swingArm * gait + (warmup ? 0.077 * ready - 0.156 * relax : 0),
        )
        wrist = blend(other, offset, sideMix)
        palm = local(v(), this.ribs, -0.32 * sign, -0.3 + 0.53 * cos(2 * PI * (dribblePhase + 0.16)), 0.86)
        if (warmup)
          palm = blend(palm, local(v(), this.ribs, -0.29 * sign, -0.86, 0.42), relax * (1 - sideMix))
        open = 1
        if (isShot || drive || fake || caught || pass) {
          ballWeight = 1
          const releaseGrip = local(this.ball, this.look, sign * 0.09, -0.103, -0.054)
          wrist = blend(local(this.ball, this.ribs, sign * 0.125, -0.04, -0.071), releaseGrip, shotLift)
          palm = unit(sub(this.ball, wrist))
          if (drive || (p.jumpType === 'float' && !pass)) {
            const high = drive ? reachUp * (1 - tuck) : shotLift
            const guide = i === 1 ? 1 - transfer : transfer
            const free = local(limb.shoulder, this.ribs, sign * 0.325, -0.32, 0.15)
            const grip = add(this.ball, up, -0.127)
            wrist = blend(wrist, blend(grip, free, guide), high)
            palm = blend(palm, local(v(), this.ribs, sign * 0.6, -0.52, 0.56), guide * high)
          }
        }
      } else if (pass) {
        const shove = pulse(t, 0, 0.38, 1)
        wrist = blend(wrist, local(this.chest, this.ribs, sign * 0.127, -0.07, 0.615), shove)
        palm = forward(passAim)
        open = shove
      } else if (m.ball?.receiver === p) {
        const incoming = ease(m.ball.elapsed / m.ball.duration, 0.26, 0.95)
        wrist = blend(wrist, local(this.chest, this.ribs, sign * 0.16, -0.19, 0.39), incoming)
        palm = forward(this.ribs)
        open = incoming
      } else if (a === 'release' || drive) {
        const high = drive ? reachUp : follow
        const guide = p.clutch ? i === 0 : i === 1
        const lift = guide && (drive || p.jumpType === 'float') ? 0 : guide ? 0.41 : 0.645
        wrist = blend(
          wrist,
          local(
            limb.shoulder,
            this.ribs,
            guide ? sign * 0.13 : p.clutch ? 0.17 : 0,
            lift,
            guide ? 0.3 : 0.289,
          ),
          high,
        )
        palm = local(v(), this.ribs, 0, guide ? 0.45 : -0.52, 0.8)
        if (a === 'dunk' && !guide && !p.clutch) {
          const hook = 1 - ease(t, 0.68, 0.86)
          wrist = blend(wrist, v(-p.x / s, 3.11 / s, (hoop.z + 0.14 - p.z) / s), hook)
          palm = blend(palm, local(v(), this.ribs, 0, -0.73, 0.55), hook)
        }
      } else if (block || handsUp) {
        const amount = max(handsUp, ease(reachUp, 0, 0.85))
        wrist = blend(wrist, local(limb.shoulder, this.ribs, sign * 0.097, 0.62, 0.214), amount)
        palm = up
        open = 1
      } else if (swat && i === 0) {
        wrist = blend(wrist, local(limb.shoulder, this.ribs, 0.135, -0.23, 0.591), swat)
        palm = f
        open = 1
      }
      if (stumble) wrist = blend(wrist, local(limb.shoulder, this.ribs, sign * 0.51, -0.07, -0.21), stumble)
      const aim = reach(limb.shoulder, wrist, 0.662)
      limb.wrist = reach(limb.shoulder, blend(limb.wrist, aim, filter(ballWeight || owner ? 65 : 32)), 0.664)
      const pole = local(v(), this.ribs, 0.39 * sign, -0.95, -0.76)
      limb.elbow = joint(limb.shoulder, limb.wrist, pole, 0.349, 0.32)
      limb.palm = unit(blend(limb.palm, palm, filter(23)))
      limb.open = lerp(limb.open, open, filter(27))
    }
    this.lastAction = a
  }
}
