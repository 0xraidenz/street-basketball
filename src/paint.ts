// Original uniform and portrait artwork. Coordinates are in the 1024-square UV atlas.
// Eye poses occupy separate cells, allowing the model to blink without changing meshes.
import type { Player } from './match'

type Ctx = CanvasRenderingContext2D
type Color = string | CanvasGradient
export const hex = (rgb: number) => '#' + rgb.toString(16).padStart(6, '0')
export const mix = (a: number, b: number, t: number) => {
  const channel = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t)
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}
const ink = '#181724',
  ivory = '#fff7e1'
function flat(c: Ctx, path: string, color: Color) {
  c.fillStyle = color
  c.fill(new Path2D(path))
}
function stroke(c: Ctx, d: string, color: Color, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(new Path2D(d))
}
function oval(c: Ctx, x: number, y: number, w: number, h: number, color: Color) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
}
function ramp(c: Ctx, x: number, y: number, x2: number, y2: number, ...stops: string[]) {
  const g = c.createLinearGradient(x, y, x2, y2)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
function cell(c: Ctx, x: number, y: number, w: number, h: number, paint: () => void) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  paint()
  c.restore()
}

function portrait(c: Ctx, i: number, skin: number, closed: boolean, extra: boolean) {
  const woman = i === 1 || i === 4
  const warm = hex(mix(skin, 0x912d22, 0.33))
  const face = hex(skin)
  const highlight = hex(mix(skin, 0xffefe3, 0.25))
  const iris = ['#aa491a', '#ec6d24', '#ec9829', '#32a2d7', '#ae72e9', '#f86713'][i]
  const brow = ['#1a1420', '#761639', '#190d16', '#413241', '#361329', '#722318'][i]
  const deep = hex(mix(skin, 0x591630, 0.47))
  c.fillStyle = ramp(c, 0, 73, 0, 247, warm, face, highlight, face, warm)
  c.fillRect(0, 0, 256, 256)
  // Temple shadow, planes of the cheek and a warm bounce under the eyelid.
  for (const k of [-1, 1]) {
    c.save()
    c.translate(128, 0)
    c.scale(k, 1)
    flat(c, 'M61 43L108 126L85 124L102 152L73 198L37 230L80 248L142 213V26Z', '#812b3529')
    flat(c, 'M21 146Q44 152 90 131L86 154L57 163Z', '#b52d311d')
    const blush = c.createRadialGradient(68, 157, 0, 68, 157, 40)
    blush.addColorStop(0, woman ? '#ec504753' : '#fa613926')
    blush.addColorStop(1, '#eb4e4000')
    oval(c, 68, 157, 44, 18, blush)
    if (woman) for (let h = 0; h < 3; h++) stroke(c, 'M' + (57 + 8 * h) + ' 160l4 -5', '#81232950', 1.4)
    c.translate(0, i === 3 ? -2 : i === 5 ? 3 : 0)
    const lid = woman ? 'M17 134Q44 108 85 118Q64 153 31 140Z' : 'M18 134Q47 120 85 122Q65 147 30 139Z'
    flat(c, 'M9 104Q52 87 97 102L82 126L39 130L21 138Z', '#63304733')
    stroke(c, 'M26 119Q55 105 82 113', deep, 1.8)
    if (!closed) {
      flat(c, lid, ramp(c, 0, 119, 0, 136, '#a591a5', '#fcf6ed'))
      c.save()
      c.clip(new Path2D(lid))
      const r = woman ? 14.4 : 11.8
      oval(c, 47, 129, r + 0.9, r + 1.5, ink)
      oval(c, 47, 129, r - 1.2, r, ramp(c, 0, 126, 0, 141, '#291529', iris))
      oval(c, 46, 128, woman ? 6.4 : 5.6, 9, ink)
      oval(c, 47 + k * 6, 126, 3.9, 3.3, 'white')
      oval(c, 47 - k * 5, 136, 2.1, 1.8, ivory)
      c.restore()
      flat(
        c,
        woman
          ? 'M14 136Q41 106 82 115L97 108L87 123Q60 114 31 130Z'
          : 'M14 136Q45 115 91 119L82 125Q55 123 34 132Z',
        '#1c1120',
      )
      if (woman) flat(c, 'M73 120L90 109L86 118L99 116L76 131Z', '#251023')
      stroke(c, 'M44 142Q61 145 77 134', '#652c2dbd', 1.9)
      stroke(c, 'M28 145L42 147', '#fff1d996', 2)
    } else {
      stroke(c, 'M17 134Q51 149 87 123', ink, woman ? 6 : 4)
    }
    if (woman) {
      flat(c, i === 4 ? 'M9 116L63 91L92 98L64 98L17 120Z' : 'M10 115Q60 86 91 102Q64 94 15 120Z', brow)
    } else {
      flat(
        c,
        i === 5 ? 'M8 110L74 89L98 99L75 98L18 121Z' : 'M10 106Q66 86 95 95L77 96L94 99Q61 98 16 118Z',
        brow,
      )
      if ((i === 3 || i === 5) && k === 1) flat(c, 'M60 88L67 88L57 109L53 110Z', face)
    }
    c.restore()
  }
  // The nose bridge and chin are sculpted, only the small accent shadows are inked.
  flat(c, 'M130 119L145 167L128 181L120 175L132 168Z', '#732b333e')
  flat(c, 'M125 140L129 164L120 166Z', '#fff1d1ae')
  stroke(c, 'M112 172l7 3M137 175l6 -2', deep, 2.2)
  if (i === 2 || i === 5) {
    flat(
      c,
      i === 2
        ? 'M4 158L62 205L95 214L108 210L128 217L149 210L197 201L252 144V258H0Z'
        : 'M5 148L56 207L123 237L214 195L252 152V256H5Z',
      i === 2 ? '#25141ebd' : '#53192240',
    )
    if (i === 2)
      flat(c, 'M72 206L88 186L124 183L130 188L135 183L168 185L185 203L167 196L128 193L84 200Z', '#261420')
  }
  const lips = woman ? '#922338' : '#551d28'
  const smile = [0, 1, 5].includes(i)
  if (smile) {
    const grin =
      i === 5
        ? 'M70 181Q132 203 187 177Q135 233 70 181Z'
        : i === 1
          ? 'M84 193Q134 202 174 185Q133 224 84 193Z'
          : 'M87 195Q130 201 172 187Q136 215 87 195Z'
    flat(c, grin, lips)
    c.save()
    c.clip(new Path2D(grin))
    flat(
      c,
      i === 5 ? 'M78 184Q130 207 181 181Q131 219 78 184Z' : 'M91 195Q132 205 170 187Q143 204 92 200Z',
      '#fff8e8',
    )
    c.restore()
    if (i !== 5) stroke(c, 'M86 193Q129 201 171 187', lips, 1.55)
  } else {
    flat(c, 'M90 197Q113 190 137 193L169 191Q148 198 133 197L113 196Z', lips)
    if (woman) flat(c, 'M93 196Q130 199 166 193Q130 210 93 196Z', '#d8404c')
  }
  stroke(c, 'M117 211Q130 214 143 209', deep, 2.8)
  stroke(c, 'M121 206L132 205', '#ffddaf94', 2)
  if (i === 0 && !extra) {
    flat(c, 'M181 165L224 150L225 167L183 181Z', '#63202a9c')
    flat(c, 'M177 161L221 147L225 163L181 177Z', '#fff2dc')
    stroke(c, 'M186 161L190 174M210 151L214 166', '#c495818c', 1.3)
    for (let j = 0; j < 4; j++) oval(c, 191 + j * 5, 166 - j * 1.6, 0.85, 0.85, '#b78970')
  }
}

export type Outfit = {
  shirt: number
  shade: number
  shorts: number
  accent: number
  edge: number
  print: number
  skin: number
}
export function wardrobe(p: Player, personal: boolean, dark: boolean): Outfit {
  const i = p.skin
  const skin = [0xf6ad78, 0xffc9aa, 0x9f5032, 0xffc8a0, 0xd88657, 0xe69864][i]
  // Signature warm-up colours and two high-contrast court uniforms.
  const kits = [
    [0xfff5e0, 0xd3c0ac, 0x202333, 0xff580c, 0x141824, 0xff550b],
    [0xff2c74, 0xb71861, 0x27233c, 0xffde59, 0x281630, 0xfff8e9],
    [0x24263e, 0x121425, 0x141424, 0xffba26, 0xff9d0d, 0xffe598],
    [0xf2f8ff, 0xacc5df, 0x14263f, 0x15d7ed, 0x162137, 0x152443],
    [0x7144cc, 0x46248e, 0x281645, 0xffcb46, 0x211731, 0xfffbee],
    [0xec3824, 0xa31623, 0x211926, 0xffb71b, 0x221425, 0xfff2dd],
  ]
  const [shirt, shade, shorts, accent, edge, print] = personal
    ? kits[i]
    : dark
      ? [0x2052b0, 0x142f77, 0x12224c, 0x45e7ef, 0x0d1831, 0xf3fdff]
      : [0xff6015, 0xda2c0c, 0x301e29, 0xffc249, 0x1c1b28, 0xfffbec]
  return { skin, shirt, shade, shorts, accent, edge, print }
}

// Shared by the mesh and the painted piping. The neckline drops independently
// from the armholes, so skin is visible inside the collar even from the side.
export function yoke(u: number, back: boolean) {
  const t = Math.abs(u - 0.5)
  const neck = Math.max(0, 1 - t / 0.158)
  const shoulder = Math.max(0, Math.min(1, (t - 0.235) / 0.224))
  return (
    0.57 -
    (back ? 0.036 : 0.102) * neck ** (back ? 1 : 1.18) -
    0.232 * shoulder * shoulder * (3 - 2 * shoulder)
  )
}
export const shirtY = (h: number) => (0.59 - h) * 784
function stamp(
  c: Ctx,
  label: string,
  x: number,
  y: number,
  size: number,
  width: number,
  color: string,
  outline: string,
  weight: number,
) {
  c.save()
  c.translate(x, y)
  c.transform(1, 0, -0.105, 1, 0, 0)
  c.font = '1000 ' + size + 'px Impact, "Arial Black", Helvetica, sans-serif'
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (weight) {
    c.lineWidth = weight
    c.strokeStyle = outline
    c.strokeText(label, 0, 0, width)
  }
  c.fillStyle = color
  c.fillText(label, 0, 0, width)
  c.restore()
}
function jersey(c: Ctx, i: number, num: string, o: Outfit, back: boolean) {
  const base = hex(o.shirt),
    accent = hex(o.accent),
    edge = hex(o.edge),
    print = hex(o.print)
  c.fillStyle = ramp(c, 42, 0, 410, 430, hex(o.shade), base, base, hex(o.shade))
  c.fillRect(0, 0, 512, 512)
  // Mesh knit, slanting hand-inked panels, seam tape and compression folds.
  for (let y = 0; y < 512; y += 9) {
    for (let x = y % 2 ? 4 : 0; x < 512; x += 8) {
      c.fillStyle = '#14102723'
      c.fillRect(x, y, 2, 3)
    }
  }
  for (const k of [0, 1]) {
    c.save()
    if (k) {
      c.translate(512, 0)
      c.scale(-1, 1)
    }
    flat(c, 'M0 0H111L67 227L164 437L105 398L168 510H0Z', edge)
    flat(c, 'M25 65L108 344L35 289L114 486H63L0 340V168Z', accent)
    flat(c, 'M73 258L153 383L105 347L229 485L116 409L157 452L74 407L124 413Z', accent)
    flat(c, 'M130 158L63 300L112 243L142 175L130 236L172 138Z', '#2f142633')
    flat(c, 'M80 78L159 137L162 100L214 104L158 87L174 77Z', '#ffffff40')
    flat(c, 'M62 438L99 408L121 451L252 484L119 472L139 490L0 476Z', '#0a11334d')
    stroke(c, 'M121 356L143 393L194 427M137 320L109 348', ivory + '99', 3)
    stroke(c, 'M5 207L57 290L26 282L77 411', ivory, 5)
    c.restore()
  }
  const d = Array.from(
    { length: 81 },
    (_, j) => (j ? 'L' : 'M') + j * 6.4 + ' ' + shirtY(yoke(j / 80, back)),
  ).join(' ')
  stroke(c, d, edge, 41)
  stroke(c, d, accent, 22)
  stroke(c, d, edge, 11)
  if (!back) {
    flat(c, 'M156 101L172 110L183 93L186 112L200 101L188 126H157Z', edge)
    flat(c, 'M163 121L180 101L175 114L186 111L167 127L172 117Z', accent)
    stroke(c, 'M339 94l-12 28m23 -28l-12 28m23 -28l-12 28', edge, 6)
    c.save()
    c.translate(256, 180)
    c.rotate(-0.107)
    flat(c, 'M-123 37L126 30L40 48L66 41L-116 45Z', accent)
    const name = ['RUSH', 'FLASH', 'KINGS', 'FROST', 'VOLT', 'BLAZE'][i]
    stamp(c, name, 0, 0, 92, 235, print, i === 3 ? accent : edge, 11)
    stamp(c, name, 0, -2, 92, 235, print, print, 2)
    c.restore()
  } else {
    stamp(c, ['LING', 'YUNA', 'KING', 'BAI', 'NICO', 'KAI'][i], 256, 125, 57, 205, print, edge, 6)
  }
  const y = back ? 290 : 303
  const w = num.length > 1 ? (back ? 237 : 200) : 117
  const h = back ? 253 : 181
  stamp(c, num, 253, y + 6, h, w, print, accent, 24)
  stamp(c, num, 256, y, h, w, print, edge, 17)
  stamp(c, num, 256, y - 1, h, w, print, print, 3)
  flat(c, 'M68 422L238 462L161 430L318 451L429 386L337 447L433 419L328 478L182 470Z', '#1e101e38')
  stroke(c, 'M18 462Q252 500 488 449', '#ffffff5c', 4)
  c.fillStyle = ink
  c.fillRect(305, 430, 58, 31)
  c.fillStyle = accent
  c.fillRect(310, 435, 14, 21)
  stamp(c, '3V3', 339, 447, 14, 24, ivory, ink, 0)
}
function shorts(c: Ctx, i: number, o: Outfit) {
  const base = hex(o.shorts),
    accent = hex(o.accent),
    edge = hex(o.edge),
    stripe = hex(o.shirt)
  c.fillStyle = ramp(c, 0, 0, 42, 238, ink, base, hex(mix(o.shorts, 0x9294b4, 0.16)), base)
  c.fillRect(0, 0, 512, 256)
  for (const s of [0, 1]) {
    c.save()
    if (s) {
      c.translate(512, 0)
      c.scale(-1, 1)
    }
    flat(c, 'M115 0L87 142L57 110L94 223L36 202L22 252H204L150 209L190 149L151 167L175 0Z', stripe)
    flat(c, 'M152 0L83 150L126 139L64 242L175 106L131 120L171 0Z', accent)
    flat(c, 'M138 0L101 88L111 35L85 80L110 0M42 15L97 82L71 88L115 116Z', '#08091e6e')
    flat(c, 'M203 5L171 98L198 62L172 130L230 66L213 79L245 4Z', '#8481a830')
    stroke(c, 'M149 2L117 102L158 82L94 197', edge, 5)
    c.restore()
  }
  for (const [y, w, color] of [
    [238, 30, edge],
    [236, 20, stripe],
    [234, 7, accent],
    [247, 3, ivory],
  ] as const)
    stroke(c, 'M0 ' + y + 'H512', color, w)
  if (i === 1 || i === 4) stroke(c, 'M0 213H512', accent, 5)
  flat(c, 'M269 178L291 160L288 175L303 170L272 205L278 185L265 190Z', ivory)
}
function sleeve(c: Ctx, i: number, o: Outfit) {
  const tattoo = i === 5 || i === 2
  c.fillStyle = tattoo ? hex(o.skin) : ink
  c.fillRect(0, 0, 512, 256)
  for (let j = 0; j < 5; j++) {
    c.save()
    c.translate(j * 130 - 76, 0)
    if (tattoo) {
      flat(
        c,
        'M0 84L63 12L44 64L104 20L71 92L69 58L18 104L28 75ZM60 78L39 125L88 86L100 129L61 108L29 159L103 132L38 194L61 153L8 192L30 110Z',
        '#302034db',
      )
      stroke(c, 'M1 28L33 9L0 71M95 230Q113 144 157 127Q93 191 101 213Z', '#2d1724cf', 8)
    } else {
      flat(c, 'M0 193L65 61L57 105L141 6L49 194L71 129Z', '#484958')
      stroke(c, 'M28 192L62 153L49 198L160 57', hex(o.accent), 4)
    }
    c.restore()
  }
  if (tattoo) stroke(c, 'M0 217H512M0 234H512', '#242132dc', 9)
}
function basketball(c: Ctx) {
  c.fillStyle = '#fb6818'
  c.fillRect(0, 0, 512, 256)
  c.fillStyle = '#cc4813'
  for (let y = 0; y <= 256; y += 4)
    for (let x = 0; x <= 512; x += 4) c.fillRect(x + (y % 8) * 0.5, y, 1.7, 1.5)
  // The seams follow meridians and curved panels on a rotating sphere.
  let seams = 'M0 128H512'
  for (const x of [0, 256, 512]) {
    seams += 'M' + x + ' 0V256'
    for (const k of [-1, 1]) {
      seams += 'M' + (x + k * 129) + ' 42'
      for (let j = 1; j <= 32; j++) {
        const a = (j * Math.PI) / 32
        seams += 'L' + (x + k * (129 - 74 * Math.sin(a))) + ' ' + (128 - 86 * Math.cos(a))
      }
    }
  }
  stroke(c, seams, '#ffab46', 8)
  stroke(c, seams, '#351920', 5.7)
  stamp(c, 'RUSH', 286, 102, 16, 34, '#4b1d17', ink, 0)
  flat(c, 'M270 113L310 108L286 114Z', '#481215')
}
export function paintAtlas(p: Player, o: Outfit, showcase: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = showcase ? 1024 : 512
  const c = canvas.getContext('2d')!,
    s = canvas.width / 1024
  c.scale(s, s)
  c.fillStyle = 'white'
  c.fillRect(0, 0, 1024, 1024)
  for (const side of [0, 1]) {
    cell(c, side * 256, 0, 256, 256, () => portrait(c, p.skin, o.skin, !!side, false))
    cell(c, side * 512, 256, 512, 512, () => jersey(c, p.skin, p.a.number, o, !!side))
  }
  cell(c, 512, 0, 512, 256, () => shorts(c, p.skin, o))
  cell(c, 0, 768, 512, 256, () => sleeve(c, p.skin, o))
  cell(c, 512, 768, 512, 256, () => basketball(c))
  return canvas
}
export function audienceAtlas(i: number, skin: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  c.scale(0.25, 0.25)
  for (const s of [0, 1]) cell(c, s * 256, 0, 256, 256, () => portrait(c, i, skin, !!s, true))
  return canvas
}
