import { type Match, type Player } from './match'
import { v, type V, up, add, sub, unit, mul, length, forward, right, cross } from './vec'
import { axes, orient, type Basis } from './mesh'
import { Bone } from './model'

// Pack the 20 local frames once for the entire player's mesh.
export function skeleton(p: Player, m: Pick<Match, 'total' | 'owner'>, mat: Float32Array) {
  const g = p.rig
  const set = (id: number, base: V, axes: Basis, scale = 1) => {
    const offset = 16 * id
    for (let k = 0; k < 3; k++) {
      mat[offset + k] = axes[0][k]
      mat[offset + 4 + k] = axes[1][k] * scale
      mat[offset + 8 + k] = axes[2][k]
      mat[offset + 12 + k] = base[k]
    }
    mat[offset + 15] = 1
  }
  const bone = (id: number, a: V, b: V, hint: V, len: number) => {
    const delta = sub(b, a)
    set(id, a, axes(delta, hint), length(delta) / len)
  }
  bone(Bone.Body, g.waist, g.chest, forward(g.ribs), 0.54)
  set(Bone.Hips, g.waist, axes(up, forward(g.hips)))
  bone(Bone.Neck, g.chest, g.head, forward(g.look), 0.19)
  const headBasis = axes(add(add(up, forward(g.look), -g.pitch), right(g.look), g.nod), forward(g.look))
  set(Bone.Head, g.head, headBasis)
  const sway = Math.sin(g.cycle * Math.PI * 2) * 0.35 * g.pace
  const origin = add(g.head, orient(headBasis, p.skin === 0 ? v(0, 0.061, -0.138) : v(0, 0.159, -0.153)))
  set(
    Bone.Hair,
    origin,
    axes(
      add(up, forward(g.look), 0.24 * g.pace + Math.sin(m.total * 5 + p.id) * 0.096),
      forward(g.look + sway + 0.12 * Math.sin(m.total * 3.5 + p.id)),
    ),
  )
  for (let i = 0; i < 2; i++) {
    const a = g.limbs[i],
      j = i * Bone.Second,
      dir = forward(g.hips),
      r = right(g.ribs)
    bone(Bone.Thigh + j, a.hip, a.knee, dir, 0.489)
    bone(Bone.Calf + j, a.knee, a.ankle, dir, 0.476)
    const lat = right(a.footYaw)
    set(Bone.Shoe + j, a.ankle, [lat, unit(cross(a.toe, lat)), a.toe])
    bone(Bone.Arm + j, a.shoulder, a.elbow, forward(g.ribs), 0.349)
    bone(Bone.Forearm + j, a.elbow, a.wrist, forward(g.ribs), 0.32)
    const palm = axes(a.palm, cross(r, a.palm))
    set(Bone.Hand + j, a.wrist, palm)
    const finger = unit(add(a.palm, palm[2], 1.46 * (1 - a.open)))
    set(Bone.Fingers + j, add(a.wrist, a.palm, 0.09), axes(finger, palm[2]))
  }
  const spin = p.dribble * 2.4
  const ballAxes: Basis = [
    v(Math.cos(spin), Math.sin(spin), 0),
    v(-Math.sin(spin), Math.cos(spin), 0),
    v(0, 0, 1),
  ]
  set(
    Bone.Ball,
    p === m.owner ? g.ball : v(0, -150, 0),
    ballAxes.map((axis) => mul(axis, 1 / p.a.size)) as Basis,
  )
}
