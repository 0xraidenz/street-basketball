import { v, type V, up, side, front, add, sub, unit, cross, mul, length } from './vec'

// Cross-sections along a bone. The last two coordinates offset its centre.
export type Section = [height: number, radiusX: number, radiusZ?: number, offsetZ?: number, offsetX?: number]
export type UV = [x: number, y: number]
export type Texture = () => HTMLCanvasElement
export type Mesh = { data: Float32Array; indices: Uint16Array; texture?: Texture }
type SurfacePoint = { pos: V; color: number; uv?: UV }
export type Basis = [right: V, up: V, forward: V]
export const stride = 12
export function axes(y: V, zHint: V): Basis {
  const j = unit(y, up)
  const i = unit(cross(j, zHint), side)
  return [i, j, unit(cross(i, j))]
}
export function orient(a: Basis, p: V): V {
  return add(add(mul(a[0], p[0]), a[1], p[1]), a[2], p[2])
}
export class MeshBuilder {
  vertices: number[] = []
  indices: number[] = []
  bone = 0
  texture?: Texture
  finish(): Mesh {
    if (this.vertices.length / stride >= 65536) throw new Error('Too many mesh vertices')
    return {
      data: new Float32Array(this.vertices),
      indices: new Uint16Array(this.indices),
      texture: this.texture,
    }
  }
  vertex(p: V, n: V, color: number, uv?: UV) {
    const i = this.vertices.length / stride
    this.vertices.push(
      ...p,
      ...n,
      (color >> 16) / 255,
      ((color >> 8) & 255) / 255,
      (color & 255) / 255,
      this.bone,
      uv ? uv[0] / 1024 : -1,
      uv ? uv[1] / 1024 : -1,
    )
    return i
  }
  // A curved, UV-mapped patch. Sample shared vertices once and differentiate
  // along the two surface tangents, including across the seam of a closed tube.
  surface(
    cols: number,
    rows: number,
    point: (u: number, t: number, j: number) => SurfacePoint,
    closed = false,
  ) {
    const start = this.vertices.length / stride,
      row = cols + 1,
      grid: SurfacePoint[] = []
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) grid.push(point(x / cols, y / rows, y))
    for (let y = 0; y <= rows; y++)
      for (let x = 0; x <= cols; x++) {
        const i = y * row + x,
          { pos, color, uv } = grid[i]
        const a = x ? i - 1 : closed ? i + cols - 1 : i
        const b = x < cols ? i + 1 : closed ? i - cols + 1 : i
        const du = sub(grid[b].pos, grid[a].pos)
        const dv = sub(grid[y < rows ? i + row : i].pos, grid[y ? i - row : i].pos)
        this.vertex(pos, unit(cross(du, dv)), color, uv)
        if (x < cols && y < rows) {
          const k = start + i
          this.indices.push(k, k + 1, k + row, k + 1, k + row + 1, k + row)
        }
      }
  }
  quad(a: V, b: V, c: V, d: V, color: number) {
    const n = unit(cross(sub(b, a), sub(c, a)))
    const k = this.vertex(a, n, color)
    this.vertex(b, n, color)
    this.vertex(c, n, color)
    this.vertex(d, n, color)
    this.indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  rings(profiles: Section[], color: number | number[], sides = 12, origin = v(), basis?: Basis) {
    const pt = (r: Section, t: number) =>
      v((r[4] ?? 0) + Math.sin(t) * r[1], r[0], (r[3] ?? 0) + Math.cos(t) * (r[2] ?? r[1]))
    const base = this.vertices.length / stride
    for (let i = 0; i < profiles.length; i++)
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * Math.PI * 2,
          section = profiles[i],
          p = pt(section, t)
        const dv = sub(
          pt(profiles[Math.min(i + 1, profiles.length - 1)], t),
          pt(profiles[Math.max(0, i - 1)], t),
        )
        const tangent = v(Math.cos(t) * section[1], 0, -Math.sin(t) * (section[2] ?? section[1]))
        const normal = unit(cross(tangent, dv))
        this.vertex(
          add(origin, basis ? orient(basis, p) : p),
          basis ? orient(basis, normal) : normal,
          typeof color === 'number' ? color : color[i],
        )
        if (i > 0) {
          const a = base + (i - 1) * sides + k,
            b = base + (i - 1) * sides + ((k + 1) % sides)
          this.indices.push(a, b, a + sides, b, b + sides, a + sides)
        }
      }
  }
  oval(p: V, rx: number, ry: number, rz: number, color: number, n = 9) {
    this.rings(
      [
        [-ry, 0.0001],
        [-ry * 0.71, 0.71 * rx, 0.71 * rz],
        [0, rx, rz],
        [ry * 0.71, 0.71 * rx, 0.71 * rz],
        [ry, 0.0001],
      ],
      color,
      n,
      p,
    )
  }
  tube(a: V, b: V, ra: number, rb: number, color: number, sides = 6) {
    const axis = sub(b, a)
    this.rings(
      [
        [0, ra],
        [length(axis), rb],
      ],
      color,
      sides,
      a,
      axes(axis, Math.abs(unit(axis)[2]) > 0.93 ? up : front),
    )
  }
}
