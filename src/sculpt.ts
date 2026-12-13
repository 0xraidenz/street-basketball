import { MeshBuilder, axes, orient, type Section } from './mesh'
import { v, add, sub, unit, blend, forward, front, up, type V } from './vec'
import { mix, audienceAtlas } from './paint'
import { Bone } from './bones'

const { PI, sin, cos, abs, max, exp } = Math
const white = 0xfff4d9,
  gold = 0xffc43c
const hairColors = [0x19192e, 0xc80d55, 0x261a21, 0xc2c8e1, 0x35213f, 0xbc2419]
const lights = [0x97a5d6, 0xffb0c8, 0x976753, 0xffffff, 0xb66bdd, 0xffb04b]

// Taper a flattened lock along a quadratic curve. Transport its frame so a
// strand that curls past the forehead doesn't flip over at the bend.
function lock(
  g: MeshBuilder,
  root: V,
  bend: V,
  end: V,
  r: number,
  tone: number,
  gloss: number,
  tip = 0,
  depth = 0.68,
  steps = 6,
) {
  let hint: V = abs(unit(sub(bend, root))[2]) > 0.83 ? up : front
  const path = Array.from({ length: steps + 1 }, (_, j) => {
    const t = j / steps
    const a = blend(root, bend, t),
      b = blend(bend, end, t)
    const frame = axes(sub(b, a), hint)
    hint = frame[2]
    return { pos: blend(a, b, t), frame }
  })
  const sides = steps < 5 ? 5 : 7
  g.surface(
    sides,
    steps,
    (u, t, j) => {
      const { pos, frame } = path[j]
      const radius = r * (0.46 + 0.68 * sin(t * PI) - 0.452 * t * t) * (1 - tip) + r * tip
      const x = u * PI * 2
      const shine = (0.035 + 0.64 * max(0, cos(x - 0.9)) ** 9) * (0.12 + 0.88 * sin(t * PI) ** 5)
      const color = mix(tone, gloss, shine)
      return { pos: add(pos, orient(frame, v(radius * sin(x), 0, radius * depth * cos(x)))), color }
    },
    true,
  )
}

export function head(g: MeshBuilder, i: number, skin: number, shade: number, casual?: number) {
  const female = i === 1 || i === 4,
    extra = casual !== undefined
  const hair = casual ?? hairColors[i],
    high = extra ? mix(hair, white, 0.28) : lights[i]
  const broad = i === 2 || i === 5
  const jaw = female ? 0.061 : broad ? 0.087 : 0.074
  const face: Section[] = [
    [-0.122, 0.013, 0.024, 0.059],
    [-0.114, 0.038, 0.05, 0.047],
    [-0.099, jaw * 0.86, 0.081, 0.021],
    [-0.081, jaw, 0.097, 0.011],
    [-0.067, jaw + 0.008, 0.103, 0.008],
    [-0.05, 0.093, 0.111, 0.003],
    [-0.039, 0.098, 0.115, 0],
    [-0.029, 0.102, 0.116, 0],
    [-0.013, 0.104, 0.115, 0],
    [0.004, 0.105, 0.112, 0],
    [0.022, 0.106, 0.116, -0.001],
    [0.056, 0.107, 0.119, -0.004],
    [0.089, 0.102, 0.113, -0.009],
    [0.118, 0.072, 0.089, -0.011],
    [0.133, 0.007, 0.005, -0.013],
  ]
  if (extra) g.texture = () => audienceAtlas(i, skin)
  g.bone = Bone.Head
  // The eye sockets and nose are part of a continuous face surface, with
  // planar UVs on its front and an unpainted cranium behind the ears.
  for (const back of [false, true]) {
    g.surface(back ? 12 : extra ? 16 : 36, face.length - 1, (u, _, j) => {
      const [y, w, depth = w, z = 0] = face[j]
      const a = (u - 0.5) * PI + (back ? PI : 0),
        x = sin(a) * w
      const bridge = back
        ? 0
        : exp(-((x / 0.016) ** 2)) *
          (0.019 * exp(-(((y + 0.042) / 0.015) ** 2)) + 0.016 * exp(-(((y + 0.019) / 0.033) ** 2)))
      const brow = back ? 0 : 0.004 * exp(-(((abs(x) - 0.047) / 0.026) ** 2) - (y / 0.015) ** 2)
      const pos = v(x * (female ? 0.955 : broad ? 1.032 : 1), y, z + cos(a) * depth + bridge - brow)
      return {
        pos,
        color: back ? skin : 0xffffff,
        uv: back ? undefined : [128 + x * 1060, max(2, 128 - y * 988)],
      }
    })
  }
  for (const s of [-1, 1]) {
    const x = s * (female ? 0.103 : 0.111)
    g.oval(v(x, -0.011, -0.001), 0.018, 0.032, 0.021, skin)
    g.oval(v(1.064 * x, -0.009, 0.012), 0.009, 0.022, 0.009, shade)
    g.oval(v(x, -0.016, 0.02), 0.006, 0.011, 0.005, skin, 6)
    g.oval(v(x, -0.034, 0.012), 0.008, 0.009, 0.007, i === 2 || female ? gold : white, 7)
    if (female && !extra) {
      for (let j = 0; j < 12; j++) {
        const point = (k: number) =>
          v(
            x + 0.014 * sin((k * PI) / 6),
            -0.056 + 0.025 * cos((k * PI) / 6),
            0.012 + s * 0.013 * sin((k * PI) / 6),
          )
        g.tube(point(j), point(j + 1), 0.0031, 0.0032, j < 7 ? gold : white, 5)
      }
    }
  }
  if (i === 2) {
    g.rings(
      [
        [-0.145, 0.012, 0.018, 0.049],
        [-0.137, 0.048, 0.049, 0.054],
        [-0.112, 0.071, 0.069, 0.034],
        [-0.1, 0.067, 0.059, 0.024],
      ],
      hair,
    )
  }
  // Hairline rises above the eyes and extends down the nape.
  const rootColor = mix(hair, 0x090919, 0.23)
  g.surface(
    28,
    9,
    (u, t) => {
      const a = u * 2 * PI
      const v0 = -0.08 + 0.148 * (0.5 + 0.5 * cos(a)) ** 2
      const y = v0 + (0.16 - v0) * t
      const r = Math.sqrt(max(0.001, 1 - ((y - 0.04) / 0.121) ** 2))
      return { pos: v(0.117 * r * sin(a), y, 0.14 * r * cos(a) - 0.013), color: mix(rootColor, hair, t) }
    },
    true,
  )
  if (!extra && (i === 0 || i === 4)) {
    const ribbon = i === 0 ? 0xff5014 : 0xfff6db
    g.surface(
      28,
      6,
      (u, t) => {
        const a = 2 * PI * u,
          w = 0.12 + 0.003 * sin(PI * t)
        const y = 0.029 + 0.045 * t + 0.01 * cos(a) + 0.007 * sin(a)
        const color =
          t === 0
            ? mix(ribbon, 0x24152b, 0.52)
            : t < 0.25
              ? mix(ribbon, 0xb02318, 0.28)
              : t > 0.8
                ? mix(ribbon, white, 0.22)
                : ribbon
        return { pos: v(w * sin(a), y, (w + 0.022) * cos(a) - 0.01), color }
      },
      true,
    )
    if (i === 4)
      for (let k = 0; k < 3; k++) {
        const x = 0.012 * k + 0.021
        g.tube(v(x, 0.049, 0.13), v(x + 0.009, 0.074, 0.125), 0.004, 0.004, 0x7047ab)
      }
  }
  const count = extra ? 9 : 18,
    detail = extra ? 3 : 8
  if (female) {
    for (let j = 0; j < count; j++) {
      const a = (2 * PI * j) / count,
        curly = i === 4
      const start = v(0.113 * sin(a), 0.005 + 0.064 * cos(a), 0.14 * cos(a) - 0.016)
      const bend = v(0.139 * sin(a), 0.154 + 0.056 * cos(a), 0.086 * cos(a) - 0.031)
      const end = v(0.019 * sin(a), 0.158, -0.135)
      lock(
        g,
        start,
        bend,
        end,
        curly ? 0.021 : 0.036,
        hair,
        j % 2 ? high : mix(high, hair, 0.46),
        curly ? 0.8 : 0.32,
        0.98,
        detail,
      )
      if (curly && !extra && j % 3 === 1) g.oval(blend(start, bend, 0.46), 0.012, 0.012, 0.012, gold, 6)
    }
    if (i === 1) {
      for (const k of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          lock(
            g,
            v(0.049, 0.142, 0.02),
            v(k * (0.012 + j * 0.029), 0.126, 0.187),
            v(k * (0.036 + 0.031 * j), 0.047 - 0.019 * j + 0.026 * cos(j * 2), 0.14 - (0.049 * j) / 3),
            0.025 + 0.004 * j,
            hair,
            high,
            0,
            0.58,
            detail,
          )
        }
        lock(
          g,
          v(k * 0.095, 0.086, 0.052),
          v(k * 0.144, -0.009, 0.047),
          v(k * 0.086, -0.118, 0.07),
          0.02,
          hair,
          high,
        )
      }
      for (let j = 0; j < 2; j++)
        g.tube(v(0.053, 0.058 + j * 0.017, 0.153), v(0.113, 0.104 + j * 0.011, 0.107), 0.004, 0.0045, gold)
    }
    g.oval(v(0, 0.158, -0.125), 0.065, 0.06, 0.054, hair)
    g.oval(v(0, 0.164, -0.15), 0.061, 0.042, 0.054, gold)
    g.bone = Bone.Hair
    const tails = extra ? 4 : i === 4 ? 9 : 7
    for (let j = 0; j < tails; j++) {
      const a = (2 * PI * j) / tails
      const start = v(0.036 * sin(a), 0.021 * cos(a), 0)
      const middle = v(0.132 * sin(a) + 0.076, 0.157 + 0.088 * cos(a), -0.24)
      const end = v(
        0.087 * sin(a) + 0.143,
        -0.328 + 0.094 * cos(a) - 0.068 * sin(3 * a),
        -0.273 + 0.086 * cos(a),
      )
      const tone = j % 2 ? hair : mix(hair, high, 0.24)
      if (i === 4) {
        const strand = (t: number) => blend(blend(start, middle, t), blend(middle, end, t), t)
        for (let k = 0; k < 12; k++) {
          const p = strand(k / 12),
            q = strand((k + 1) / 12)
          const r = 0.021 - (0.008 * k) / 12
          g.tube(p, q, r, r * 0.98, k === 10 && j % 2 ? gold : tone, 6)
          g.oval(q, r * 1.06, r * 1.22, r * 1.06, k === 9 && j % 2 ? gold : tone, 5)
        }
      } else {
        lock(g, start, middle, end, 0.048, tone, high, 0.02, 0.92, 11)
        if (!extra)
          lock(
            g,
            start,
            add(middle, v(0.066 * sin(a), 0.071, 0.049)),
            add(end, v(-0.053, -0.018, 0.024)),
            0.014,
            hair,
            high,
            0.01,
            0.52,
            10,
          )
      }
    }
  } else if (i === 2) {
    for (let j = 0; j < count; j++) {
      const a = (j * 2 * PI) / count
      const root = v(0.043 * sin(a), 0.15, -0.034)
      const bend = v(
        0.181 * sin(a) - 0.014,
        0.258 + 0.066 * cos(a) + 0.067 * sin(j * 3),
        0.185 * cos(a) - 0.059,
      )
      const end = v(
        0.156 * sin(a + 0.34),
        0.076 + 0.071 * cos(a) + 0.063 * sin(j * 2.2),
        0.16 * cos(a + 0.34) - 0.032,
      )
      lock(g, root, bend, end, 0.025, hair, high, 0.79, 0.94, detail)
      if (j % 3 === 2) g.tube(blend(end, bend, 0.04), blend(end, bend, 0.24), 0.026, 0.025, 0xf2ae3e)
      g.oval(end, 0.021, 0.022, 0.019, j % 4 === 1 ? 0xc67730 : hair, 6)
    }
  } else {
    // Three distinct silhouettes: windblown fringe, swept silver hair and a
    // cropped fade with a red crest. Shorter, darker locks frame the temples.
    const silver = i === 3,
      red = i === 5
    for (const k of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const tone = red ? 0x571d21 : rootColor
        lock(
          g,
          v(k * 0.095, 0.095, 0.055 - j * 0.032),
          v(k * 0.128, 0.055, 0.051 - j * 0.036),
          v(k * (0.102 + 0.015 * sin(j)), 0.002 - 0.015 * j + 0.013 * cos(j * 3), 0.032 - j * 0.038),
          0.026,
          tone,
          high,
          0.01,
          0.56,
          detail,
        )
      }
      if (red && !extra)
        for (let j = 0; j < 2; j++)
          g.tube(
            v(k * 0.123, 0.046 - j * 0.016, 0.009),
            v(k * 0.11, 0.014 - j * 0.016, -0.077),
            0.003,
            0.004,
            skin,
          )
    }
    const layers = extra ? 10 : 38
    for (let j = 0; j < layers; j++) {
      const a = 2.4 * j,
        r = 0.092 * Math.sqrt((j + 0.5) / layers)
      const x = r * sin(a),
        z = r * cos(a) - 0.016
      const lift = 0.223 + 0.037 * cos(j * 2.13) - r * 0.65
      const dir = silver ? -1 : red ? 1 : sin(j * 2.8) > 0.39 ? 1 : -1
      const root = v(x * 0.88, 0.094, z)
      const bend = v(1.33 * x - dir * 0.015, 0.171 + 0.042 * sin(j), z * 1.5)
      const tip = v((red ? 1.09 : 1.62) * x + dir * 0.051, lift + 0.021 * sin(j * 13), 1.99 * z - 0.063)
      const color = j % 5 === 0 ? mix(hair, high, 0.24) : hair
      lock(g, root, bend, tip, red ? 0.028 : 0.034, color, high, 0.01, 0.68, detail)
      if (!extra && j % 3 === 1)
        lock(g, root, bend, add(tip, v(dir * 0.026, 0.019, -0.012)), 0.011, color, high, 0.01, 0.55, detail)
    }
    for (let j = -6; j <= 6; j++) {
      const k = j / 6,
        style = red ? 0.095 : silver ? 0.018 : 0.04
      const root = v(k * 0.05 + (silver ? 0.056 : 0), 0.145, 0.036)
      const bend = v(0.113 * k + (silver ? 0.049 : 0.03), 0.155 + 0.015 * cos(3 * j), 0.186 - 0.061 * k * k)
      const end = v(
        0.125 * k - (silver ? 0.034 : 0.009),
        style + 0.024 * sin(j * 4.1) + 0.029 * (1 - abs(k)),
        0.151 - 0.062 * k * k,
      )
      lock(
        g,
        root,
        bend,
        end,
        red ? 0.021 : 0.024,
        j % 4 === 0 ? mix(high, hair, 0.81) : hair,
        high,
        0,
        0.54,
        detail,
      )
      if (!extra && j % 2 === 0)
        lock(
          g,
          root,
          add(bend, v(0.017, 0.01, 0.012)),
          add(end, v(-0.026, -0.043, 0.001)),
          0.007,
          hair,
          high,
          0,
          0.54,
          8,
        )
    }
    if (!extra && i === 0) {
      g.bone = Bone.Hair
      for (const s of [-1, 1]) {
        const path = [
          v(0, 0, 0),
          v(0.06 * s, 0.035, -0.07),
          v(0.116 * s, 0.007, -0.135),
          v(0.15 * s, 0.018 * s - 0.047, -0.19),
          v(0.205 * s, 0.038 * s - 0.055, -0.241),
        ]
        for (let j = 0; j < path.length - 1; j++)
          g.tube(path[j], path[j + 1], 0.018, 0.017 - (j === 3 ? 0.016 : 0), j === 1 ? 0xff8e17 : 0xff5614, 5)
      }
    }
  }
}
