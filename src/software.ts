// CPU depth buffer for devices where WebGL is disabled. Uses the same meshes and pose matrices.
import { type Ctx, type Field } from './field'
import { type Player } from './match'
import { type Mesh, stride } from './mesh'
import type { Placement } from './team'
export class Software {
  private canvas = document.createElement('canvas')
  private ctx = this.canvas.getContext('2d')!
  private image!: ImageData
  private pixels!: Uint32Array
  private depth!: Float32Array
  private field!: Field
  private proj = new Float32Array(0)
  private colors = new Uint32Array(0)
  private textures = new WeakMap<Mesh, ImageData>()
  start(f: Field) {
    this.field = f
    const h = Math.ceil(f.h)
    if (!this.image || this.image.height !== h) {
      this.canvas.width = 1600
      this.canvas.height = h
      this.image = this.ctx.createImageData(1600, h)
      this.pixels = new Uint32Array(this.image.data.buffer)
      this.depth = new Float32Array(1600 * h)
    }
    this.pixels.fill(0)
    this.depth.fill(-10)
  }
  submit(p: Player, m: Mesh, b: Float32Array, at?: Placement, blink = 0) {
    let atlas = this.textures.get(m)
    if (m.texture && !atlas) {
      const texture = m.texture()
      atlas = texture.getContext('2d')!.getImageData(0, 0, texture.width, texture.height)
      this.textures.set(m, atlas)
    }
    const count = m.data.length / stride
    if (this.colors.length < count) {
      this.proj = new Float32Array(count * 3)
      this.colors = new Uint32Array(count)
    }
    const d = m.data,
      w = this.proj,
      colors = this.colors,
      f = this.field
    for (let i = 0, j = 0; i < count; i++, j += stride) {
      const id = d[j + 9] * 16,
        x = d[j],
        y = d[j + 1],
        z = d[j + 2],
        s = p.a.size
      const px = p.x + (b[id] * x + b[id + 4] * y + b[id + 8] * z + b[id + 12]) * s
      const py = (b[id + 1] * x + b[id + 5] * y + b[id + 9] * z + b[id + 13]) * s
      const pz = p.z + (b[id + 2] * x + b[id + 6] * y + b[id + 10] * z + b[id + 14]) * s
      w[i * 3] = at ? at[0] + px * at[2] : f.x(px, pz)
      w[i * 3 + 1] = at ? at[1] + (pz * 0.16 - py) * at[2] : f.y(pz) - py * f.size(pz)
      w[i * 3 + 2] = at ? at[3] + pz + 0.16 * py : pz + 0.41 * py
      const nx = b[id] * d[j + 3] + b[id + 4] * d[j + 4] + b[id + 8] * d[j + 5]
      const ny = b[id + 1] * d[j + 3] + b[id + 5] * d[j + 4] + b[id + 9] * d[j + 5]
      const light = 232 + (ny * 0.75 - nx * 0.65) * 68
      colors[i] =
        0xff000000 |
        Math.min(255, d[j + 6] * light) |
        (Math.min(255, d[j + 7] * light) << 8) |
        (Math.min(255, d[j + 8] * light + 7) << 16)
    }
    const tri = m.indices,
      depth = this.depth,
      pix = this.pixels,
      h = this.image.height - 1
    for (let j = 0; j < tri.length; j += 3) {
      const a = tri[j] * 3,
        b = tri[j + 1] * 3,
        c = tri[j + 2] * 3
      const x = w[a],
        y = w[a + 1],
        ax = w[b] - x,
        ay = w[b + 1] - y,
        bx = w[c] - x,
        by = w[c + 1] - y
      const area = ay * bx - ax * by
      if (area <= 0.005) continue
      const x0 = Math.max(0, Math.ceil(Math.min(x, w[b], w[c]))),
        x1 = Math.min(1599, Math.max(x, w[b], w[c]))
      const y0 = Math.max(0, Math.ceil(Math.min(y, w[b + 1], w[c + 1]))),
        y1 = Math.min(h, Math.max(y, w[b + 1], w[c + 1]))
      const ca = colors[tri[j]],
        cb = colors[tri[j + 1]],
        cc = colors[tri[j + 2]]
      const red = ca & 255,
        green = (ca >> 8) & 255,
        blue = (ca >> 16) & 255
      const dr1 = (cb & 255) - red,
        dr2 = (cc & 255) - red
      const dg1 = ((cb >> 8) & 255) - green,
        dg2 = ((cc >> 8) & 255) - green
      const db1 = ((cb >> 16) & 255) - blue,
        db2 = ((cc >> 16) & 255) - blue
      const ia = tri[j] * stride + 10,
        ib = tri[j + 1] * stride + 10,
        ic = tri[j + 2] * stride + 10
      const tex = atlas && d[ia] >= 0 ? atlas : undefined
      const eye = blink > 0.5 && d[ia] < 0.25 && d[ia + 1] < 0.25
      for (let row = y0; row <= y1; row++) {
        const dy = row - y
        for (let col = x0; col <= x1; col++) {
          const dx = col - x,
            l = bx * dy - by * dx,
            r = ay * dx - ax * dy
          if (l < 0 || r < 0 || l + r > area) continue
          const idx = 1600 * row + col,
            z = w[a + 2] + (l * (w[b + 2] - w[a + 2]) + r * (w[c + 2] - w[a + 2])) / area
          if (z >= depth[idx]) {
            depth[idx] = z
            const t1 = l / area,
              t2 = r / area
            let rr = red + t1 * dr1 + t2 * dr2,
              gg = green + t1 * dg1 + t2 * dg2,
              bb = blue + t1 * db1 + t2 * db2
            if (tex) {
              const u = d[ia] + t1 * (d[ib] - d[ia]) + t2 * (d[ic] - d[ia]) + (eye ? 0.25 : 0)
              const v = d[ia + 1] + t1 * (d[ib + 1] - d[ia + 1]) + t2 * (d[ic + 1] - d[ia + 1])
              const k = 4 * (Math.floor(u * tex.width) + Math.floor(v * tex.height) * tex.width)
              const rgb = tex.data
              rr *= rgb[k] / 255
              gg *= rgb[k + 1] / 255
              bb *= rgb[k + 2] / 255
            }
            pix[idx] = 0xff000000 | rr | (gg << 8) | (bb << 16)
          }
        }
      }
    }
  }
  finish(c: Ctx) {
    const pixels = this.pixels,
      depth = this.depth
    for (let i = 1600; i < pixels.length - 1600; i++) {
      if (
        !pixels[i] &&
        (depth[i - 1] > -10 || depth[i + 1] > -10 || depth[i - 1600] > -10 || depth[i + 1600] > -10)
      )
        pixels[i] = 0xff201815
    }
    this.ctx.putImageData(this.image, 0, 0)
    c.drawImage(this.canvas, 0, 0, 1600, this.field.h)
  }
}
