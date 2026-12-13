// Court coordinates in metres. Y is height, positive Z is towards the camera.
export type V = [number, number, number]
export const up: V = [0, 1, 0],
  front: V = [0, 0, 1],
  side: V = [1, 0, 0]
export const v = (x = 0, y = 0, z = 0): V => [x, y, z]
export const mul = (a: V, t: number): V => [a[0] * t, a[1] * t, a[2] * t]
export const add = (a: V, b: V, t = 1): V => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const blend = (a: V, b: V, t: number): V => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const length = (a: V) => Math.sqrt(dot(a, a))
export function unit(a: V, fallback: V = front): V {
  const l = length(a)
  return l < 1e-6 ? fallback : mul(a, 1 / l)
}
export const forward = (angle: number): V => [Math.sin(angle), 0, Math.cos(angle)]
export const right = (angle: number): V => [Math.cos(angle), 0, -Math.sin(angle)]
export function local(p: V, yaw: number, x: number, y: number, z: number): V {
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  return [p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c]
}
export const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export function joint(a: V, b: V, pole: V, upper: number, lower: number): V {
  const diff = sub(b, a),
    axis = unit(diff),
    d = Math.max(0.02, length(diff))
  const arm = (upper * upper - lower * lower + d * d) / (2 * d)
  const bend = unit(add(pole, axis, -dot(axis, pole)), side)
  return add(add(a, axis, arm), bend, Math.sqrt(Math.max(0.0001, upper * upper - arm * arm)))
}
export function reach(root: V, end: V, max: number) {
  const diff = sub(end, root),
    d = length(diff)
  return d > max ? add(root, diff, max / d) : end
}
