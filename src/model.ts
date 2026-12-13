import { MeshBuilder, type Section, type Mesh } from './mesh'
import { v } from './vec'
import type { Player } from './match'
import { head } from './sculpt'
import { Bone } from './bones'
import { mix, paintAtlas, wardrobe, yoke, shirtY, type Outfit } from './paint'
export { Bone, head }

const ink = 0x16192a,
  cream = 0xfff9ed,
  white = 0xffffff
const { sin, cos, PI, max, abs } = Math
function fabric(g: MeshBuilder, rows: Section[], tile: [number, number], sides = 20) {
  g.surface(
    sides,
    rows.length - 1,
    (u, _, j) => {
      const [y, rx, rz = rx, z = 0, x = 0] = rows[j]
      const a = (u - 0.5) * 2 * PI
      const r = 1 + 0.018 * sin(a * 7 + y * 18) + 0.012 * cos(a * 4 - y * 12)
      return {
        pos: v(x + rx * sin(a) * r, y, z + rz * cos(a) * r),
        color: white,
        uv: [
          tile[0] + 4 + u * 504,
          tile[1] + 4 + (248 * (y - rows[0][0])) / (rows[rows.length - 1][0] - rows[0][0]),
        ],
      }
    },
    true,
  )
}

function singlet(g: MeshBuilder, o: Outfit, size: number, slim: boolean, style: number) {
  const { skin, shorts } = o
  const warm = mix(skin, 0x712331, 0.34)
  g.bone = Bone.Hips
  g.rings(
    [
      [-0.144, 0.079, 0.09],
      [-0.106, 0.16, 0.131],
      [-0.061, 0.19, 0.146],
      [0, 0.198, 0.14],
      [0.045, 0.174, 0.129],
    ],
    [ink, shorts, shorts, shorts, ink],
    18,
  )
  const belt = slim ? 0.182 : 0.206
  g.rings(
    [
      [-0.026, belt, 0.151],
      [0.013, belt, 0.153],
      [0.022, belt, 0.155],
      [0.033, belt, 0.157],
      [0.055, belt * 0.96, 0.15],
      [0.061, belt * 0.82, 0.118],
    ],
    [shorts, shorts, o.accent, ink, shorts, ink],
    24,
  )
  for (const k of [-1, 1]) {
    const knot = v(0, 0.035, 0.158)
    const end = v(k * 0.022, -0.023 + 0.012 * k, 0.173)
    const loop = v(k * 0.009, 0.017, 0.163)
    g.tube(knot, loop, 0.003, 0.003, cream)
    g.tube(loop, end, 0.003, 0.002, cream)
    g.tube(end, v(k * 0.023, end[1] - 0.011, 0.174), 0.003, 0.0028, o.accent)
  }
  g.bone = Bone.Body
  // Underlying chest and trapezius continue through the open armholes.
  g.rings(
    [
      [0.283, 0.14 * size, 0.096],
      [0.367, 0.16 * size, 0.103],
      [0.45, 0.177 * size, 0.111],
      [0.504, 0.17 * size, 0.096],
      [0.539, 0.142 * size, 0.077],
      [0.558, 0.104 * size, 0.064],
      [0.576, 0.061, 0.052],
      [0.578, 0.006],
    ],
    [warm, warm, skin, skin, skin, skin, warm, warm],
    24,
  )
  // Real cloth silhouette with asymmetrical wrinkles at the waist. Each half
  // has a dedicated UV chart and follows the same boundary as its printed tape.
  const hem = (u: number, t: number, back: boolean) => {
    const a = (u - 0.5) * PI + (back ? PI : 0)
    const bottom = 0.036 + 0.009 * sin(4 * a + style) + 0.005 * sin(9 * a)
    const height = bottom + (yoke(u, back) - bottom) * t
    const y = height
    const waist = Math.exp(-(((y - 0.168) / 0.113) ** 2))
    const upper = Math.min(1, max(0, (y - 0.415) / 0.17))
    const fold = max(0, 1 - y * 3.25) * (0.007 * sin(40 * y + 5 * a) + 0.004 * cos(72 * y - 3 * a))
    const ripples = 0.005 * sin(a * 10 + 2 * t) + 0.004 * sin(a * 7 - 3 * t)
    const drape = fold + ripples * (0.33 + abs(sin(a)))
    const rx = (0.2 - (slim ? 0.038 : 0.022) * waist - 0.016 * upper) * size + drape
    const rz = (0.141 - 0.018 * waist - 0.051 * upper * upper) * (slim ? 0.95 : 1) + drape
    const y0 = y - 0.006 * cos(a * 4) * max(0, 1 - t * 4)
    const tone = Math.min(0.33, max(0, 0.1 - drape * 11 + abs(sin(a)) ** 8 * 0.07))
    return {
      pos: v(sin(a) * rx, y0, cos(a) * rz),
      color: mix(white, 0xaf9caf, tone),
      uv: [(back ? 512 : 0) + 3 + u * 506, 256 + shirtY(y)] as [number, number],
    }
  }
  for (const back of [false, true]) {
    g.surface(40, 18, (u, t) => hem(u, t, back))
  }
  // Continuous shoulder straps between the front and rear panels.
  for (const k of [-1, 1]) {
    g.surface(9, 10, (u, t) => {
      const a = 0.5 + k * 0.125 + (k < 0 ? u - 1 : u) * 0.225
      const front = hem(a, 1, false).pos,
        back = hem(1 - a, 1, true).pos
      const top = 0.592 - (0.058 * (abs(a - 0.5) - 0.125)) / 0.225
      const z = front[2] * (1 - t) + back[2] * t
      const y = front[1] * (1 - t) + back[1] * t
      const color = u < 0.105 || u > 0.895 ? o.edge : u < 0.22 || u > 0.78 ? o.accent : o.shirt
      return { pos: v(front[0] * (1 - t) + back[0] * t, y + (top - y) * sin(PI * t) ** 0.68, z), color }
    })
  }
  g.bone = Bone.Neck
  g.rings(
    [
      [-0.05, 0.068 * size],
      [0, 0.075 * size],
      [0.04, 0.059 * size],
      [0.087, 0.055 * size],
      [0.133, 0.065 * size],
      [0.16, 0.056 * size],
    ],
    [warm, skin, skin, warm, warm, warm],
    16,
  )
  if (style === 0 || style === 2 || style === 4) {
    const gold = style === 0 ? 0xe7e6eb : 0xffc246
    g.bone = Bone.Body
    const link = (t: number) => v(0.086 * size * sin(t), 0.578 - 0.16 * cos(t) ** 3, 0.024 + 0.129 * cos(t))
    for (let k = -13; k < 13; k++)
      g.tube(link(k * 0.117), link((k + 1) * 0.117), 0.005, 0.005, k % 2 ? gold : cream, 5)
    g.oval(v(0, 0.418, 0.152), 0.012, 0.018, 0.006, gold)
  }
}

function trainer(g: MeshBuilder, o: Outfit, k: number, i: number) {
  const accent = o.accent,
    sole = 0xd0d3df
  const panel = i === 0 || i === 3 ? o.edge : o.shirt
  const top = i === 2 || i === 4 ? ink : cream
  // Rounded toe cap, raised heel counter and sculpted two-layer sole.
  const sections: Section[] = [
    [-0.09, 0.01, 0.03, 0.079],
    [-0.089, 0.069, 0.163, 0.078],
    [-0.082, 0.075, 0.172, 0.078],
    [-0.062, 0.077, 0.177, 0.079],
    [-0.052, 0.077, 0.177, 0.079],
    [-0.046, 0.075, 0.176, 0.079],
    [-0.036, 0.074, 0.172, 0.077],
    [-0.024, 0.073, 0.172, 0.077],
    [-0.009, 0.071, 0.164, 0.073],
    [0.004, 0.069, 0.142, 0.055],
    [0.025, 0.063, 0.116, 0.033],
    [0.05, 0.061, 0.091, 0.01],
    [0.072, 0.063, 0.083, -0.001],
    [0.087, 0.064, 0.083, -0.002],
    [0.098, 0.061, 0.078, -0.002],
    [0.099, 0.02, 0.038, -0.002],
  ]
  g.rings(
    sections,
    [ink, ink, accent, sole, cream, cream, panel, panel, top, top, panel, panel, accent, ink, top, ink],
    20,
  )
  g.oval(v(0, -0.002, 0.162), 0.063, 0.018, 0.076, top, 14)
  g.tube(v(0, 0.006, 0.165), v(0, 0.087, 0.072), 0.037, 0.039, panel, 10)
  for (let n = 0; n < 5; n++) {
    const z = 0.193 - 0.021 * n,
      y = 0.027 + 0.017 * n
    const knot = v(0, y + 0.013, z + 0.004)
    for (const s of [-1, 1]) g.tube(v(0.047 * s, y, z - 0.039), knot, 0.006, 0.005, cream)
  }
  for (const side of [-1, 1]) {
    const x = 0.055 * side
    g.tube(v(x, -0.035, -0.037), v(0.06 * side, 0.055, 0.048), 0.012, 0.012, accent)
    g.tube(v(0.06 * side, 0.055, 0.048), v(0.069 * side, -0.022, 0.128), 0.012, 0.008, accent)
    g.tube(v(0.067 * side, 0.014, 0.035), v(0.058 * side, -0.022, 0.157), 0.008, 0.004, top)
    g.tube(v(0.058 * side, 0.063, -0.032), v(0.053 * side, 0.076, -0.043), 0.011, 0.009, panel)
  }
  g.tube(v(0, 0.039, -0.066), v(0.01 * k, 0.106, -0.074), 0.017, 0.012, accent)
}

function limbs(g: MeshBuilder, i: number, o: Outfit, side: number, bulk: number, slim: boolean) {
  const { skin, accent, edge } = o
  const dark = mix(skin, 0x6f2a39, 0.31)
  const sign = side * 2 - 1
  const off = side * Bone.Second
  const tights = i === 2 || i === 4 || (i === 0 && !side) || (i === 3 && side)
  const leg = tights ? 0x24273c : skin
  const low = tights ? 0x131824 : dark
  const width = slim ? 0.91 : i === 2 ? 1.08 : 1
  g.bone = Bone.Thigh + off
  g.rings(
    [
      [0.113, 0.094 * width, 0.102],
      [0.212, 0.099 * width, 0.109],
      [0.309, 0.091 * width, 0.093],
      [0.383, 0.075 * width, 0.081],
      [0.43, 0.064 * width, 0.067],
      [0.477, 0.061 * width, 0.067, 0.007],
      [0.511, 0.054 * width, 0.057],
      [0.538, 0.025, 0.03],
      [0.543, 0.001],
    ],
    [low, leg, leg, leg, leg, leg, leg, low, low],
    14,
  )
  const hem = [0.286, 0.222, 0.33, 0.285, 0.253, 0.314][i]
  const pant = slim ? 0.105 : 0.126 * width
  fabric(
    g,
    [
      [-0.051, 0.094, 0.114],
      [0.005, 0.104, 0.133],
      [0.068, 0.116, 0.138],
      [0.14, pant, 0.136],
      [hem - 0.066, pant * 1.04, 0.137],
      [hem - 0.045, pant, 0.134],
      [hem - 0.023, pant * 1.066, 0.137],
      [hem, pant * 1.055, 0.142],
      [hem + 0.003, pant * 0.83, 0.119],
    ],
    [512, 0],
  )
  if ((i === 0 && side) || i === 5 || i === 3) {
    g.rings(
      [
        [0.401, 0.074, 0.079],
        [0.429, 0.069, 0.075],
        [0.454, 0.066, 0.075],
        [0.464, 0.067, 0.074],
      ],
      [edge, ink, ink, accent],
    )
  }
  g.bone = Bone.Calf + off
  g.rings(
    [
      [-0.046, 0.021],
      [-0.029, 0.05, 0.059],
      [0.004, 0.062 * width, 0.065],
      [0.056, 0.063 * width, 0.067, -0.007],
      [0.131, 0.065 * width, 0.074, -0.015],
      [0.166, 0.063 * width, 0.071, -0.018],
      [0.227, 0.05 * width, 0.057, -0.018],
      [0.312, 0.041 * width, 0.046, -0.014],
      [0.404, 0.033, 0.041],
      [0.477, 0.034, 0.04],
    ],
    [low, leg, leg, leg, leg, leg, leg, leg, leg, leg],
    14,
  )
  if (i === 2 || i === 4) {
    g.rings(
      [
        [-0.053, 0.036],
        [0, 0.066, 0.071, 0.006],
        [0.072, 0.064, 0.071],
        [0.122, 0.069, 0.083, -0.009],
      ],
      [ink, 0x31364b, ink, accent],
    )
  }
  const sock = i === 2 || i === 3 ? ink : cream
  const high = i === 1 || i === 4 ? 0.19 : 0.251
  const lip = high < 0.2 ? 0.07 : 0.058
  g.rings(
    [
      [high, lip, lip + 0.012, -0.013],
      [high + 0.013, lip + 0.001, lip + 0.011, -0.013],
      [high + 0.024, lip, lip + 0.009, -0.013],
      [high + 0.039, lip - 0.004, lip + 0.005, -0.013],
      [high + 0.046, lip - 0.005, lip + 0.004, -0.013],
      [0.349, 0.046, 0.052, -0.008],
      [0.373, 0.049, 0.053, -0.007],
      [0.389, 0.046, 0.049, -0.005],
      [0.405, 0.05, 0.053],
      [0.431, 0.044, 0.048],
      [0.46, 0.047, 0.054],
    ],
    [sock, sock, accent, sock, edge, sock, sock, 0x9797ab, sock, sock, sock],
  )
  g.bone = Bone.Shoe + off
  trainer(g, o, sign, i)

  const sleeve = (!side && [0, 3, 4].includes(i)) || (i === 3 && side === 1)
  const tattoo = (i === 5 && !side) || (i === 2 && side)
  g.bone = Bone.Arm + off
  const r = bulk
  const arm: Section[] = [
    [-0.077, 0.0001],
    [-0.071, 0.03 * r],
    [-0.058, 0.054 * r],
    [-0.025, 0.079 * r],
    [0.022, 0.082 * r],
    [0.071, 0.078 * r],
    [0.108, 0.07 * r],
    [0.139, 0.061 * r],
    [0.18, 0.067 * r, 0.072 * r],
    [0.212, 0.064 * r, 0.073 * r],
    [0.258, 0.057 * r],
    [0.307, 0.048 * r],
    [0.344, 0.047 * r],
    [0.37, 0.032 * r],
    [0.386, 0.003],
  ]
  if (tattoo) fabric(g, arm, [0, 768])
  else {
    // End the visible skin underneath the cuff. No overlapping biceps show
    // through the compression sleeve when the arm is bent or raised.
    g.surface(
      22,
      sleeve ? 7 : arm.length - 1,
      (u, t, j) => {
        const [h, x, z = x] = arm[j]
        const a = u * 2 * PI,
          outer = -sign * sin(a)
        const muscle = max(0, cos(a)) ** 3
        const highlight = max(0, outer * 0.62 + cos(a) * 0.78)
        const deltoid = Math.exp(-(((h - 0.054) / 0.063) ** 2))
        const bicep = Math.exp(-(((h - 0.22) / 0.078) ** 2))
        const shade = (0.21 * deltoid + 0.26 * bicep) * highlight ** 4
        const notch = 0.088 - 0.056 * outer + 0.008 * sin(2 * a)
        const seam = Math.exp(-(((h - notch) / 0.025) ** 2)) * muscle
        const warm = mix(
          skin,
          dark,
          Math.min(
            1,
            0.56 * seam + 0.66 * max(0, -outer) ** 3 + 0.51 * (1 - highlight) * (1 - deltoid) * (1 - bicep),
          ),
        )
        return { pos: v(x * sin(a), h, z * cos(a) + 0.004 * bicep), color: mix(warm, 0xffdfaa, shade) }
      },
      true,
    )
  }
  if (sleeve) {
    fabric(
      g,
      [
        [0.118, 0.071 * r],
        [0.15, 0.069 * r],
        [0.202, 0.072 * r, 0.077 * r],
        [0.26, 0.061 * r],
        [0.31, 0.052 * r],
        [0.343, 0.054 * r],
        [0.368, 0.039 * r],
        [0.381, 0.021 * r],
      ],
      [0, 768],
      14,
    )
  }
  if ((i === 1 && !side) || sleeve || (i === 2 && side === 0)) {
    g.rings(
      [
        [0.103, 0.076 * r],
        [0.111, 0.075 * r],
        [0.123, 0.074 * r],
        [0.143, 0.073 * r],
        [0.147, 0.07 * r],
      ],
      [accent, edge, ink, edge, accent],
    )
  }
  g.bone = Bone.Forearm + off
  const fore: Section[] = [
    [-0.038, 0.021 * r],
    [-0.007, 0.047 * r],
    [0.026, 0.053 * r],
    [0.078, 0.058 * r, 0.061 * r],
    [0.12, 0.055 * r],
    [0.199, 0.043 * r],
    [0.238, 0.036 * r],
    [0.298, 0.031 * r],
    [0.325, 0.032 * r],
    [0.337, 0.023 * r],
  ]
  if (sleeve) fabric(g, fore, [0, 768], 14)
  else g.rings(fore, [dark, skin, skin, skin, skin, skin, skin, skin, skin, skin], 14)
  if (side || sleeve || i === 2) {
    const cuff = i === 1 ? o.shirt : i === 3 ? cream : ink
    g.rings(
      [
        [0.212, 0.047 * r],
        [0.221, 0.048 * r],
        [0.233, 0.047 * r],
        [0.25, 0.046 * r],
        [0.271, 0.042 * r],
        [0.282, 0.042 * r],
      ],
      [ink, cuff, accent, cuff, cuff, edge],
      14,
    )
  }
  g.bone = Bone.Hand + off
  g.rings(
    [
      [-0.023, 0.024, 0.021],
      [0.016, 0.036, 0.027],
      [0.047, 0.041, 0.028],
      [0.079, 0.043, 0.024],
      [0.1, 0.032, 0.019],
      [0.104, 0.018, 0.01],
    ],
    [dark, skin, skin, skin, skin, dark],
  )
  const tap = v(-sign * 0.049, 0.067, 0.018)
  g.tube(v(-sign * 0.021, 0.016, 0.008), tap, 0.019, 0.015, skin)
  g.tube(tap, v(-sign * 0.063, 0.101, 0.032), 0.015, 0.009, skin)
  g.bone = Bone.Fingers + off
  for (let j = 0; j < 4; j++) {
    const x = j - 1.5,
      len = 0.079 - 0.006 * abs(j - 1)
    const knuckle = v(x * 0.021, 0.038, 0.004)
    g.tube(v(x * 0.018, 0, 0), knuckle, 0.011, 0.01, skin, 6)
    const tip = v(x * 0.024, len, 0.016)
    g.tube(knuckle, tip, 0.01, 0.007, skin, 6)
    g.oval(tip, 0.007, 0.009, 0.007, skin, 5)
  }
}

export function model(p: Player, showcase = false, dark = p.team === 1): Mesh {
  const g = new MeshBuilder(),
    i = p.skin,
    kit = wardrobe(p, showcase, dark)
  const slim = i === 1 || i === 4
  const build = [0.99, 0.84, 1.16, 1, 0.89, 1.09][i]
  const bulk = [0.99, 0.8, 1.2, 0.94, 0.88, 1.14][i]
  g.texture = () => paintAtlas(p, kit, showcase)
  singlet(g, kit, build, slim, i)
  head(g, i, kit.skin, mix(kit.skin, 0x622537, 0.38))
  for (const k of [0, 1]) limbs(g, i, kit, k, bulk, slim)
  g.bone = Bone.Ball
  g.surface(
    36,
    22,
    (u, t) => {
      const a = 2 * PI * (u - 0.5),
        h = PI * (t - 0.5)
      const r = 0.148 * max(0.0001, cos(h))
      return {
        pos: v(r * sin(a), 0.148 * sin(h), r * cos(a)),
        color: white,
        uv: [514 + 508 * u, 770 + 252 * (1 - t)],
      }
    },
    true,
  )
  return g.finish()
}
