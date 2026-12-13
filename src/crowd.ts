import { Player, type Match, clamp, lerp, smooth } from './match'
import { type Actor } from './team'
import { Bone, head } from './model'
import { MeshBuilder } from './mesh'
import { type Ctx, ellipse, line } from './field'
import { v, add, local, forward, right, unit, joint, blend, reach } from './vec'
import { sound } from './audio'

const { sin, cos, PI } = Math
const white = 0xfff8e6,
  ink = 0x151725
// Each spectator has an outfit, a seat or standing spot, and a different reaction delay.
// Player mesh colours are reserved for active players, so the crowd wears street clothes.
const looks = [
  [3, 0xd58046, 0x302124, white, 0x453742, 0xff5939],
  [1, 0xffb27a, 0x281d26, 0xd92c48, 0x242733, white],
  [5, 0xf2ae72, 0xdda44e, 0x292733, 0xd9b585, 0xfba83a],
  [2, 0xa65432, 0x211e26, 0x22968b, 0x222839, white],
  [4, 0xd57645, 0x311f2a, 0xededfa, 0x633d7f, 0xf9ae29],
  [1, 0xffbc7d, 0x50281f, 0xffca34, 0x263048, white],
  [3, 0xffb277, 0xa03424, 0x212537, 0xa4b8d7, 0xfd6249],
  [2, 0x9d5134, 0x2f202a, white, 0x242638, 0xff6749],
  [1, 0xffc08a, 0x352031, 0x6ebeab, 0x433e4d, 0xffecbc],
  [5, 0xda7945, 0x30202b, 0x963d5c, 0x202538, 0xffcf42],
]
function spectator(i: number) {
  const [style, skin, hair, shirt, pants, accent] = looks[i]
  const g = new MeshBuilder()
  const slim = style === 1 || style === 4
  const b = slim ? 0.9 : 1.04
  const long = i % 3 === 1 || i === 5
  head(g, style, skin, skin, hair)
  g.bone = Bone.Head
  if (i === 0 || i === 6 || i === 8) {
    const cap = i === 8 ? white : i === 0 ? 0x29263b : 0xba3c21
    g.oval(v(0, 0.113, -0.016), 0.15, 0.131, 0.164, cap, 14)
    g.oval(v(0, 0.055, 0.149), 0.128, 0.015, 0.108, cap, 14)
    g.oval(v(0, 0.109, 0.144), 0.029, 0.03, 0.012, accent)
  }
  if (i === 3 || i === 7 || i === 2) {
    g.tube(v(-0.107, -0.008, 0.107), v(0.107, -0.008, 0.107), 0.01, 0.01, ink)
    for (const k of [-1, 1]) g.oval(v(0.052 * k, -0.01, 0.114), 0.048, 0.033, 0.021, 0x1a1825)
  }
  g.bone = Bone.Neck
  g.rings(
    [
      [0, 0.08],
      [0.19, 0.085],
    ],
    skin,
    8,
  )
  g.bone = Bone.Body
  g.rings(
    [
      [-0.095, 0.224 * b, 0.17],
      [0, 0.239 * b, 0.176],
      [0.09, 0.222 * b, 0.163],
      [0.137, 0.226 * b, 0.171],
      [0.39, 0.237 * b, 0.179],
      [0.505, 0.268 * b, 0.145],
      [0.554, 0.195 * b, 0.114],
      [0.566, 0.098, 0.09],
      [0.565, 0.01],
    ],
    [shirt, shirt, shirt, shirt, shirt, shirt, shirt, accent, accent],
    14,
  )
  g.tube(v(-0.109, 0.374, 0.161), v(0.098, 0.402, 0.168), 0.02, 0.02, accent)
  g.tube(v(-0.079, 0.326, 0.169), v(0.056, 0.348, 0.177), 0.011, 0.011, accent)
  if (long) {
    g.oval(v(0, 0.502, -0.093), 0.236, 0.146, 0.146, shirt, 12)
    for (const k of [-1, 1]) g.tube(v(0.054 * k, 0.55, 0.101), v(0.043 * k, 0.37, 0.192), 0.009, 0.009, white)
  }
  g.bone = Bone.Hips
  g.oval(v(0, -0.031, 0), 0.227 * b, 0.145, 0.176, pants, 12)
  for (let j = 0; j < 2; j++) {
    const k = j * 2 - 1,
      offset = j * Bone.Second
    g.bone = Bone.Thigh + offset
    g.rings(
      [
        [-0.073, 0.098],
        [0.05, 0.134 * b, 0.148],
        [0.18, 0.141 * b, 0.157],
        [0.38, 0.125 * b, 0.146],
        [0.485, 0.117 * b, 0.113],
        [0.536, 0.094 * b, 0.08],
      ],
      pants,
      10,
    )
    g.tube(v(0.113 * k * b, 0.05, 0), v(0.118 * k * b, 0.472, 0), 0.013, 0.01, i % 2 === 0 ? accent : pants)
    g.bone = Bone.Calf + offset
    g.rings(
      [
        [-0.072, 0.082],
        [0.018, 0.116 * b, 0.117],
        [0.227, 0.099 * b, 0.113],
        [0.294, 0.108 * b, 0.102],
        [0.372, 0.09 * b, 0.089],
        [0.392, 0.101 * b, 0.093],
        [0.43, 0.079, 0.078],
        [0.468, 0.063],
      ],
      pants,
      10,
    )
    g.bone = Bone.Shoe + offset
    g.rings(
      [
        [-0.09, 0.068, 0.165, 0.077],
        [-0.066, 0.094, 0.19, 0.076],
        [-0.04, 0.093, 0.184, 0.076],
        [0.012, 0.079, 0.149, 0.055],
        [0.071, 0.079, 0.094],
        [0.085, 0.062, 0.075],
      ],
      [ink, white, white, accent, white, white],
      10,
    )
    g.tube(v(-0.056, 0.029, 0.123), v(0.056, 0.029, 0.123), 0.01, 0.01, white)
    g.bone = Bone.Arm + offset
    g.rings(
      [
        [-0.095, 0.045],
        [-0.034, 0.11],
        [0.047, 0.119],
        [0.192, 0.114],
        [0.224, 0.116],
        [0.23, 0.073],
        [0.326, 0.072],
        [0.386, 0.049],
      ],
      [shirt, shirt, shirt, shirt, accent, long ? shirt : skin, long ? shirt : skin, long ? shirt : skin],
      10,
    )
    g.bone = Bone.Forearm + offset
    g.rings(
      [
        [-0.049, 0.055],
        [0.014, 0.081],
        [0.085, 0.085],
        [0.228, long ? 0.073 : 0.056],
        [0.265, long ? 0.081 : 0.05],
        [0.302, 0.05],
        [0.34, 0.041],
      ],
      long ? [shirt, shirt, shirt, shirt, shirt, accent, skin] : skin,
      9,
    )
    g.bone = Bone.Hand + offset
    g.oval(v(0, 0.044, 0), 0.047, 0.076, 0.043, skin)
    g.tube(v(-k * 0.027, 0.027, 0.012), v(-k * 0.069, 0.103, -0.017), 0.023, 0.014, skin)
    g.bone = Bone.Fingers + offset
    g.oval(v(0, 0.038, 0), 0.047, 0.061, 0.025, skin)
  }
  return g.finish()
}
function actor(i: number): Actor {
  const person = new Player(10 + i, looks[i][0], 2)
  return { person, at: [0, 0, 0, -5], key: 20 + i, mesh: () => spectator(i) }
}
function pose(
  p: Player,
  i: number,
  t: number,
  beat: number,
  seated: boolean,
  base: number,
  yaw: number,
  watch: number,
  rise: number,
  cheer: number,
) {
  const g = p.rig,
    phase = 1.17 * i + 0.34
  const cycle = 2 * PI * beat * (i % 3 === 0 ? 0.5 : 1) + 0.73 * sin(i * 31)
  const sway = sin(t * (1.62 + 0.058 * i) + phase),
    nod = sin(cycle),
    wave = sin(t * 4.7 + phase)
  const jumping = !seated && i % 3 !== 0 ? cheer * Math.max(0, sin(t * 11 + i)) ** 2 : 0
  const lean = (seated ? 0.29 : 0.082) + 0.035 * nod + 0.085 * rise - 0.23 * cheer
  const rock = 0.055 * sway + 0.032 * cos(cycle * 0.5)
  g.hips = yaw + rock
  g.ribs = yaw + 0.24 * rock + 0.095 * sin(t * 1.5 + i)
  const glance = smooth(clamp((cos(t * 0.8 + i * 3.34) - 0.78) * 5)) * (1 - rise) * (1 - cheer)
  g.look = yaw + watch + 0.072 * sin(t * 1.21 + phase) + (i % 2 ? 0.41 : -0.46) * glance
  g.pitch = 0.055 + 0.064 * nod + rise * 0.33 + cheer * 0.12
  g.nod = 0.041 * sway
  g.cycle = beat
  g.pace = 0.094 + 0.36 * cheer
  const hipHeight = seated ? base : 0.964 - 0.023 * nod - 0.032 * rise + 0.21 * jumping
  g.waist = local(v(), yaw, rock, hipHeight, 0)
  g.chest = local(g.waist, g.ribs, 0.047 * sway + 0.024 * nod, 0.54 * cos(lean), 0.54 * sin(lean))
  g.head = local(g.chest, g.look, 0.018 * wave, 0.199, 0.051)
  const clap = i === 1 || i === 3 || i === 5 || i === 9
  const groove = clap ? smooth(clamp((sin(t * 0.99 + 1.76 * i) - 0.19) * 2.1)) : 0
  const palms = Math.max(clap ? cheer : 0, groove)
  const applaud = 0.5 + 0.5 * cos(cycle * (1.06 + i * 0.009))
  for (let j = 0; j < 2; j++) {
    const k = 2 * j - 1,
      l = g.limbs[j]
    l.hip = local(g.waist, g.hips, k * 0.107, 0, 0)
    if (seated) {
      const angle = 0.18 + 0.25 * sin(t * 3.24 + i + j * 4)
      l.knee = local(l.hip, yaw, k * (0.085 + 0.032 * nod), -0.051 + 0.03 * wave, 0.47)
      l.ankle = local(l.knee, yaw, -k * 0.042, -0.476 * cos(angle), 0.476 * sin(angle))
    } else {
      l.ankle = local(v(), yaw, k * (0.207 + 0.04 * cos(i)), 0.09 + 0.21 * jumping, 0.11 * k)
      l.ankle = reach(l.hip, l.ankle, 0.953)
      l.knee = joint(l.hip, l.ankle, add(forward(yaw), right(yaw), 0.2 * k), 0.489, 0.476)
    }
    l.footYaw = yaw + k * 0.19
    l.toe = unit(add(forward(l.footYaw), v(0, -1, 0), seated ? 0.59 + 0.2 * sway : 0.37 * jumping))
    l.shoulder = local(g.chest, g.ribs, k * (looks[i][0] === 1 ? 0.19 : 0.217), k * 0.023 * sway, 0)
    let wrist = seated
      ? local(l.knee, yaw, -k * 0.084, 0.134, 0.045)
      : local(l.shoulder, g.ribs, k * 0.083, -0.562 + 0.036 * nod, 0.19 + 0.084 * sway)
    if (seated && i === 2 && k === 1) wrist = local(g.head, g.look, 0.13, -0.093 + 0.031 * nod, 0.124)
    if (seated && i === 4) wrist = local(g.chest, g.ribs, k * 0.32, -0.49, 0.046)
    if (seated && i === 6 && k === -1) wrist = local(l.shoulder, g.ribs, -0.09, 0.162 + 0.15 * wave, 0.41)
    if (!seated && i % 2 === 0) {
      const leanIn = 0.43 + 0.35 * sin(t * 2 + phase)
      wrist = blend(wrist, local(g.chest, g.ribs, k * 0.181, -0.354, 0.218), leanIn)
    }
    const pump = i % 3 === 1 || k === (i % 2 ? 1 : -1)
    if (!clap)
      wrist = blend(
        wrist,
        local(l.shoulder, g.ribs, k * (0.212 + 0.131 * wave), 0.55 + 0.093 * nod, 0.1),
        pump ? cheer : 0.04,
      )
    const clapping = local(
      g.chest,
      g.ribs,
      k * (0.045 + 0.187 * applaud),
      -0.075 + 0.091 * nod + 0.52 * cheer,
      0.41,
    )
    wrist = blend(wrist, clapping, palms)
    if (i === 8)
      wrist = blend(
        wrist,
        local(g.head, g.look, k * 0.145, -0.043, 0.163),
        (0.68 + 0.19 * wave) * (1 - cheer),
      )
    const pole = local(v(), g.ribs, 0.51 * k, -0.82, -0.79)
    l.wrist = reach(l.shoulder, wrist, 0.655)
    l.elbow = joint(l.shoulder, l.wrist, pole, 0.349, 0.32)
    const relaxed = local(v(), g.ribs, -k * 0.19, -0.94, 0.21)
    const lifted = local(v(), g.ribs, -k * 0.23, 0.82, 0.48)
    l.palm = unit(blend(relaxed, lifted, Math.max(palms, pump ? cheer : 0)))
    l.open = 0.54 + 0.45 * palms
  }
}
const spots = [
  [61, 97, 0],
  [160, 86, 1],
  [253, 92, 1],
  [355, 91, 0],
  [468, 86, 1],
  [1434, 87, 1],
  [1336, 89, 1],
  [1537, 99, 0],
  [1225, 89, 0],
  [1118, 86, 1],
]
export class Crowd {
  actors = spots.map((_, i) => actor(i))
  private excitement = 0
  private previous = 0
  private following = 0
  private scored = -20
  private lastNet = 0
  courtside(c: Ctx, y: number, m: Match) {
    const t = m.total,
      dt = Math.max(0, t - this.previous)
    if (t < this.previous) {
      this.scored = -20
      this.following = this.excitement = this.lastNet = 0
    }
    this.previous = t
    const b = m.ball
    if (m.net > this.lastNet) this.scored = t
    this.lastNet = m.net
    this.following = lerp(this.following, (b ?? m.owner)?.x ?? 0, 1 - Math.exp(-dt * 9))
    const air = b?.mode === 'shot' || m.owner?.finishing
    this.excitement = lerp(this.excitement, air ? 1 : 0, 1 - Math.exp(-dt * 6))
    const beat = sound.position ?? t * 1.55
    for (let i = 0; i < spots.length; i++) {
      const [x, u, sitting] = spots[i],
        a = this.actors[i]
      const scale = u / a.person.a.size
      a.at = [x, y - 16, scale, sitting ? -5 : -4]
      const age = t - this.scored - 0.046 * (i % 4)
      const cheer = smooth(clamp(age / 0.22)) * (1 - smooth(clamp((age - 0.77) / 0.66)))
      const dir = Math.atan2(800 + this.following * 75 - x, 510)
      const yaw = (x < 800 ? 1 : -1) * (sitting ? 0.22 : 0.54)
      pose(
        a.person,
        i,
        t,
        beat,
        !!sitting,
        113 / u,
        yaw,
        clamp(dir - yaw, -0.56, 0.56),
        this.excitement,
        cheer,
      )
      ellipse(c, x + 24, y - 15, 49, 8, '#11162755')
      if (sitting) ellipse(c, x + 12, y - 116, 39, 7, '#15193077')
    }
    boombox(c, 204, y - 14, 1, beat)
    boombox(c, 1373, y - 14, 0.8, beat)
  }
  lobby(t: number, beat: number, focus: number, floor: number, width: number) {
    const seats = [0, 1, 2, 3, 5, 7]
    return seats.map((i, n) => {
      const a = this.actors[i],
        sitting = n === 1 || n === 2 || n === 4
      const x = width * [0.049, 0.152, 0.242, 0.35, 0.756, 0.852][n],
        size = [91, 81, 85, 87, 80, 90][n] * Math.min(1.13, width / 985)
      a.at = [x, floor, size / a.person.a.size, -4]
      pose(a.person, i, t, beat, sitting, 98 / size, x < focus ? 0.52 : -0.55, x < focus ? 0.22 : -0.22, 0, 0)
      return a
    })
  }
}
export function boombox(c: Ctx, x: number, y: number, scale: number, beat: number) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.fillStyle = '#242433'
  c.fillRect(-51, -46, 102, 46)
  line(c, [-32, -44, -32, -56, 32, -56, 32, -44], '#101626', 5)
  c.fillStyle = '#9ba1ac'
  c.fillRect(-49, -44, 98, 41)
  c.fillStyle = '#37394a'
  c.fillRect(-47, -41, 94, 13)
  c.fillStyle = '#131827'
  c.fillRect(-14, -25, 28, 18)
  c.fillStyle = '#d89343'
  c.fillRect(-12, -22, 24, 9)
  for (const k of [-1, 1]) {
    ellipse(c, k * 32, -19, 14, 14, '#111522', '#4e535e', 2)
    ellipse(
      c,
      k * 32,
      -19,
      9 + 1.6 * cos(beat * PI * 2),
      9 + 1.6 * cos(beat * PI * 2),
      '#313842',
      '#151521',
      1,
    )
    ellipse(c, k * 32, -19, 4, 4, '#676775')
  }
  c.fillStyle = '#ffbe35'
  for (let j = 0; j < 13; j++) {
    const h = 2 + 6 * (0.5 + 0.5 * sin(beat * PI * 3 + j * 2))
    c.fillRect(-25 + j * 4, -32 - h, 2, h)
  }
  c.restore()
}
