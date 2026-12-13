import { artSrc } from './assets'
import { arc, bounds, clamp, hoop, Point } from './match'

export type Ctx = CanvasRenderingContext2D
export type XY = [number, number]
export function line(c: Ctx, pts: number[], color: string, width: number, close = false) {
  c.beginPath()
  c.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  if (close) c.closePath()
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
export function shape(c: Ctx, pts: number[], color: string | CanvasGradient, edge = '', width = 2) {
  c.beginPath()
  c.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke()
  }
}
export function ellipse(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string | CanvasGradient,
  edge = '',
  width = 1,
) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke()
  }
}
export function gradient(c: Ctx, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end)
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
  return g
}
export function text(
  c: Ctx,
  t: string,
  x: number,
  y: number,
  size: number,
  color: string,
  edge = 0,
  italic = false,
) {
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = (italic ? 'italic ' : '') + '900 ' + size + 'px "PingFang SC","Microsoft YaHei",Arial,sans-serif'
  c.lineJoin = 'round'
  if (edge) {
    c.strokeStyle = '#101323'
    c.lineWidth = edge
    c.strokeText(t, x, y)
  }
  c.fillStyle = color
  c.fillText(t, x, y)
  c.restore()
}
export function imageAsset(file: string) {
  const img = new Image()
  img.src = artSrc(file)
  return img
}
const art = { court: imageAsset('court'), type: imageAsset('type') }
// Tile just the empty fence and mural sections behind the live actors.
export function mural(c: Ctx, x: number, y: number, w: number, h: number, top = 0) {
  if (!art.court.naturalWidth) return false
  const texture = art.court
  c.save()
  c.translate(x, y)
  c.scale(w / 2172, h / (724 - top))
  c.translate(0, -top)
  c.beginPath()
  c.rect(0, top, 2172, 724 - top)
  c.clip()
  c.drawImage(texture, 0, 0, 2172, 724)
  for (const [edge, width] of [
    [476, 476],
    [1695, 477],
  ]) {
    c.save()
    c.translate(edge, 0)
    c.scale(-1, 1)
    const start = edge === 476 ? edge : edge - width
    c.drawImage(texture, start, 345, width, 325, start - edge, 345, width, 325)
    c.restore()
    const left = edge === 476 ? 0 : edge
    c.fillStyle = '#29313e'
    c.fillRect(left, 321, width, 26)
    for (let j = 0; j < width - 17; j += 49) {
      const u = left + j
      shape(c, [u, 342, u + 9, 325, u + 17, 325, u + 8, 342], '#ff7c26')
      shape(c, [u + 12, 342, u + 21, 325, u + 29, 325, u + 20, 342], '#ff7c26')
    }
    line(c, [left, 345, left + width, 345], '#b0c5ce', 3)
  }
  c.restore()
  return true
}
export class Field {
  h = 900
  staticLayer = document.createElement('canvas')
  ready = false
  get far() {
    return this.h * 0.371
  }
  get rim() {
    return this.y(hoop.z) - this.size(hoop.z) * 3.05
  }
  size(z: number) {
    return (72 + z * 2.5) * clamp(this.h / 935, 0.85, 1.12)
  }
  x(x: number, z: number) {
    return 800 + x * (72 + z * 2.5)
  }
  y(z: number) {
    const t = z / bounds.z
    return this.far + this.h * 0.519 * t * (0.77 + 0.23 * t)
  }
  project(p: Point, height = 0): XY {
    return [this.x(p.x, p.z), this.y(p.z) - height * this.size(p.z)]
  }
  paint(c: Ctx, h: number, ratio: number) {
    const w = Math.ceil(1600 * ratio)
    if (this.h !== h || this.staticLayer.width !== w || !this.ready) {
      this.h = h
      const layer = this.staticLayer
      layer.width = w
      layer.height = Math.ceil(h * ratio)
      const g = layer.getContext('2d')!
      g.scale(ratio, ratio)
      this.drawGround(g)
      this.ready = art.court.naturalWidth > 0 && art.type.naturalWidth > 0
    }
    c.drawImage(this.staticLayer, 0, 0, 1600, h)
  }
  private drawGround(c: Ctx) {
    const y0 = this.far,
      h = this.h
    c.fillStyle = '#60c5ea'
    c.fillRect(0, 0, 1600, h)
    const sky = Math.max(455, y0 / 0.91)
    mural(c, 0, y0 - 21 - sky * 0.91, 1600, sky)
    c.fillStyle = gradient(c, y0 - 16, h, '#22535b', '#347d85', '#205b71')
    c.fillRect(0, y0 - 13, 1600, h)
    const point = (x: number, z: number) => [this.x(x, z), this.y(z)]
    const rect = (x: number, z: number, x2: number, z2: number) => [
      ...point(x, z),
      ...point(x2, z),
      ...point(x2, z2),
      ...point(x, z2),
    ]
    const circle = (cx: number, cz: number, r: number, a = 0, b = Math.PI * 2) => {
      const points: number[] = []
      for (let i = 0; i <= 120; i++) {
        const rad = a + ((b - a) * i) / 120
        points.push(...point(cx + r * Math.cos(rad), cz + r * Math.sin(rad)))
      }
      return points
    }
    const white = '#fff9e5'
    const court = rect(-7.5, 0, 7.5, 11.5)
    shape(c, court, gradient(c, y0, h, '#7997a8', '#6d889c', '#59738b'))
    const start = Math.acos(6.13 / arc)
    const arcPts = [...point(6.13, 0), ...circle(0, hoop.z, arc, start, Math.PI - start), ...point(-6.13, 0)]
    shape(c, arcPts, gradient(c, y0, this.y(8), '#9caeb5', '#8c9da6', '#7e919c'))
    line(c, arcPts, white, 5)
    const lane = rect(-2.42, 0, 2.42, 5.66)
    shape(c, lane, gradient(c, y0, this.y(5.66), '#af4f35', '#dd6540', '#ef764b'), white, 4)
    line(c, circle(0, 5.66, 1.77, 0, Math.PI), white, 4)
    c.setLineDash([17, 16])
    line(c, circle(0, 5.66, 1.77, Math.PI, Math.PI * 2), white, 3.4)
    c.setLineDash([])
    line(c, circle(0, hoop.z, 1.32, 0, Math.PI), white, 4)
    for (const x of [-1, 1]) {
      line(c, [...point(x * 1.32, hoop.z), ...point(x * 1.32, 0.81)], white, 3)
      for (const z of [1.61, 2.53, 3.48, 4.45])
        line(c, [...point(x * 2.42, z), ...point(x * 2.63, z)], white, 3)
      line(c, [...point(x * 7.5, 7.51), ...point(x * 7.17, 7.51)], white, 3.6)
    }
    line(c, circle(0, 11.5, 1.84, Math.PI, Math.PI * 2), white, 4)
    line(c, court, white, 5, true)
    if (art.type.naturalWidth) {
      c.save()
      c.globalCompositeOperation = 'screen'
      c.globalAlpha = 0.5
      c.drawImage(art.type, 0, 40, 1536, 350, 527, this.y(10.15), 546, 71)
      c.restore()
    }
    let seed = 223
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    // Aggregate and skate marks on the asphalt are baked once on resize.
    const grain = document.createElement('canvas')
    grain.width = 384
    grain.height = 384
    const gc = grain.getContext('2d')!,
      pixels = gc.createImageData(384, 384)
    for (let j = 0; j < pixels.data.length; j += 4) {
      const a = random() > 0.5 ? 255 : 6
      pixels.data[j] = pixels.data[j + 1] = pixels.data[j + 2] = a
      pixels.data[j + 3] = random() ** 2 * 39
    }
    gc.putImageData(pixels, 0, 0)
    c.fillStyle = c.createPattern(grain, 'repeat')!
    c.fillRect(0, y0 - 13, 1600, h - y0 + 14)
    for (let i = 0; i < 3400; i++) {
      const x = random() * 1600,
        y = random() * (h - y0) + y0
      c.fillStyle = i % 2 ? '#1d374328' : '#ffffed36'
      c.fillRect(x, y, random() ** 5 * 6 + 1, random() ** 3 * 2 + 0.3)
    }
    for (let i = 0; i < 40; i++) {
      const x = random() * 1600,
        y = random() * (h - y0) + y0
      c.beginPath()
      c.ellipse(x, y, random() * 40 + 8, random() * 17 + 6, -0.3, random() * 3, Math.PI * 1.4)
      c.strokeStyle = '#2428341a'
      c.lineWidth = random() * 5
      c.stroke()
    }
    shape(c, [0, y0 - 12, 1600, y0 - 12, 1600, y0 + 34, 0, y0 + 14], '#0b202e40')
    // Long late-afternoon chain link shadows spilling over the side of the court.
    c.save()
    shape(c, [0, y0 + 115, 568, h, 0, h], '#14284740')
    c.clip()
    for (let i = -40; i < 40; i++) {
      line(c, [0, y0 + i * 17, 705, y0 + i * 17 + 388], '#1a29431e', 2.1)
      line(c, [0, y0 + i * 17, 705, y0 + i * 17 - 249], '#1a29431e', 1.7)
    }
    c.restore()
    shape(c, [1600, y0 + 104, 1600, h, 1385, h, 1480, h - 146, 1460, h - 164, 1498, h - 175], '#1225452e')
    shape(c, [775, y0 - 5, 821, y0 - 5, 1108, y0 + 104, 1048, y0 + 104], '#18202f49')
    shape(c, [959, y0 + 84, 1133, y0 + 84, 1190, y0 + 109, 1016, y0 + 109], '#19233b4f')
    this.backboard(c)
    c.fillStyle = gradient(c, h * 0.86, h, '#0b101900', '#0b111d9c')
    c.fillRect(0, h * 0.86, 1600, h * 0.14)
  }
  private backboard(c: Ctx) {
    const y0 = this.far,
      r = this.rim
    c.save()
    c.translate(800, 0)
    c.lineJoin = 'round'
    shape(c, [-15, y0 - 5, 15, y0 - 5, 15, r - 58, -15, r - 58], '#2d3d56', '#18213a', 4)
    shape(c, [-11, y0 - 4, -5, y0 - 4, -5, r - 71, -11, r - 71], '#a7b6b1')
    shape(c, [-23, y0, 23, y0, 22, y0 - 108, -22, y0 - 108], '#1a2637', '#121931', 3)
    shape(c, [-20, y0 - 102, -11, y0 - 107, -11, y0, -20, y0], '#465169')
    for (let j = 0; j < 3; j++)
      shape(
        c,
        [-8, y0 - 43 + j * 8, 10, y0 - 49 + j * 8, 10, y0 - 44 + j * 8, -8, y0 - 38 + j * 8],
        '#ff6229',
      )
    c.translate(0, r)
    shape(c, [-83, -79, 83, -79, 81, 3, -81, 3], '#262438', '#141926', 4)
    shape(
      c,
      [-80, -79, 80, -79, 78, -3, -78, -3],
      gradient(c, -75, 0, '#e4faff', '#9bc4d7', '#c6dbdc'),
      '#fbf6dd',
      4,
    )
    shape(c, [-76, -75, -13, -75, -59, -5, -75, -5], '#ffffff53')
    shape(c, [34, -76, 52, -76, 7, -5, -11, -5], '#ffffff62')
    line(c, [-74, -72, 74, -72, 73, -8, -73, -8], '#c24832', 3, true)
    line(c, [-33, -13, -33, -49, 33, -49, 33, -13], '#d84420', 4, true)
    shape(c, [-15, -14, 15, -14, 14, 1, -14, 1], '#9c3424', '#201929', 2)
    for (const x of [-75, 75]) for (const y of [-72, -9]) ellipse(c, x, y, 2, 2, '#333440')
    c.restore()
  }
  rimFront(c: Ctx, net: number, front: boolean) {
    const dy = Math.sin(net * 6) * 16,
      dx = Math.sin(net * 22) * net * 14
    c.save()
    c.translate(800, this.rim)
    if (!front) {
      ellipse(c, 0, 0, 28, 8, '#151b2944', '#361c1c', 6)
      ellipse(c, 0, 0, 28, 8, '#0000', '#ef4e18', 3.5)
    } else {
      const pt = (i: number, j: number) => {
        const t = j / 4,
          angle = (Math.PI * (i + 0.5 * (j % 2))) / 9
        return [Math.cos(angle) * (27 - 11 * t) + dx * t, Math.sin(angle) * (8 - 4 * t) + t * (40 + dy)]
      }
      for (const edge of [true, false]) {
        for (let i = 0; i <= 8; i++)
          for (let j = 0; j < 4; j++) {
            const pts = [...pt(i, j), ...pt(i + (j % 2), j + 1), ...pt(i + 1, j)]
            line(c, pts, edge ? '#1d2839a0' : '#fffbee', edge ? 3.4 : 1.65)
          }
      }
      for (let i = 0; i < 2; i++) {
        c.beginPath()
        c.ellipse(0, 0, 29, 8, 0, 0, Math.PI)
        c.lineWidth = i ? 5 : 8
        c.strokeStyle = i ? '#ff591b' : '#652223'
        c.stroke()
      }
    }
    c.restore()
  }
}
