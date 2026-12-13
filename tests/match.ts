import assert from 'node:assert/strict'
import { Match, three, dist, hoop } from '../src/match'
import { profile, purchase, combos, bundlePrice, buyBundle } from '../src/data'
import { skeleton } from '../src/skeleton'
import { Bone } from '../src/model'
import { length, sub, angleDelta } from '../src/vec'
import { Playlist, cuts } from '../src/beats'
{
  const list = new Playlist()
  for (let i = 0; i < 24; i++) {
    const titles = new Set<number>()
    for (let j = 0; j < cuts.length; j++) {
      const track = list.current
      titles.add(track)
      assert(cuts[track])
      assert.notEqual(list.next(), track)
    }
    assert.equal(titles.size, cuts.length)
  }
}
const dt = 1 / 120
function make(seed = 1, level = 1, deck = [0, 1, 2], player = 0) {
  return new Match({ player, level, deck, random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 })
}
const advance = (m: Match, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) m.tick(dt)
}
function press(m: Match, key: string) {
  m.down(key)
  m.up(key)
}
function shoot(m: Match) {
  m.down('KeyD')
  advance(m, 0.71)
  m.up('KeyD')
}
{
  const m = make()
  assert(three(m.me))
  m.down('ArrowLeft')
  press(m, 'KeyS')
  m.up('ArrowLeft')
  assert.equal(m.me.action, 'pass')
  advance(m, 0.1)
  assert.equal(m.ball?.mode, 'pass')
  advance(m, 0.64)
  assert.equal(m.controlled, 1)
  assert.equal(m.owner, m.me)
  const from = { x: m.me.x, z: m.me.z }
  m.down('ArrowRight')
  press(m, 'KeyA')
  advance(m, 0.34)
  assert(dist(m.me, from) > 2.08)
  assert(m.me.energy < 100)
}
{
  const m = make()
  m.me.x = 0.2
  m.me.z = 3.5
  m.down('ShiftLeft')
  press(m, 'KeyD')
  assert.equal(m.me.action, 'dunk')
  advance(m, 0.68)
  assert.equal(m.score[0], 2)
  advance(m, 1.6)
  assert.equal(m.side, 1)
}
{
  const m = make(2, 0)
  m.score = [10, 9]
  m.clock = 0.8
  shoot(m)
  assert(m.ball?.perfect)
  m.ball!.good = true
  advance(m, 3.6)
  assert(m.over)
  assert.equal(m.score[0], 13)
}
{
  const m = make()
  m.shotClock = 0.1
  advance(m, 1.35)
  assert.equal(m.side, 1)
  m.clock = 0.01
  advance(m, 0.15)
  assert(m.overtime)
  m.score = [0, 2]
  m.resetIn = 0.01
  advance(m, 0.1)
  assert(m.over)
}
{
  const m = make(3, 1, [4, 5, 8])
  m.check(1)
  m.me.x = 0
  m.me.z = 4
  m.owner!.x = 0
  m.owner!.z = 3
  press(m, 'KeyS')
  assert(m.mustClear)
  press(m, 'KeyD')
  assert.equal(m.charge, 0)
  m.me.z = 9
  advance(m, 0.1)
  assert(!m.mustClear)
  assert.equal(m.stats.steals, 1)
}
{
  const m = make(9)
  m.down('KeyD')
  advance(m, 0.26)
  m.clearInput()
  assert.equal(m.charge, 0)
  assert.equal(m.me.action, 'idle')
  const n = make(5, 1, [])
  assert(n.chargeHalf < m.chargeHalf)
  assert(purchase(4))
  assert(!purchase(4))
  assert.equal(profile.coins, 750)
  assert(purchase(8))
  assert(!purchase(6))
  assert.equal(profile.coins, 100)
  assert.equal(bundlePrice(2), 480)
  assert(!buyBundle(2))
  profile.coins += 400
  assert(buyBundle(2))
  assert.equal(profile.coins, 20)
  assert.equal(bundlePrice(2), 0)
  assert(!buyBundle(2))
  assert.equal(new Set(profile.owned).size, profile.owned.length)
}
{
  const m = make(2, 1, combos[0].cards)
  press(m, 'KeyS')
  advance(m, 0.59)
  assert(m.me.catchBoost > 2)
  assert.equal(m.combo, 0)
  const d = make(5, 1, combos[1].cards)
  d.me.x = 0.1
  d.me.z = 3.16
  d.me.energy = 7
  d.down('ShiftRight')
  press(d, 'KeyD')
  assert.equal(d.me.action, 'dunk')
  assert.equal(d.me.energy, 1)
  const b = make(7, 2, combos[2].cards)
  b.check(1)
  press(b, 'KeyD')
  assert(b.me.guardCD < 0.71)
}
{
  const m = make()
  press(m, 'KeyD')
  advance(m, 0.28)
  assert.equal(m.me.action, 'fake')
  assert.equal(m.owner, m.me)
  assert.equal(m.stats.shots, 0)
  m.down('ArrowRight')
  press(m, 'KeyA')
  assert.equal(m.me.action, 'cross')
}
{
  const m = make()
  const start = { x: m.me.x, z: m.me.z }
  m.down('KeyW')
  advance(m, 0.34)
  assert.equal(dist(m.me, start), 0)
  assert(m.me.rig.post > 0.95)
  m.up('KeyW')
  press(m, 'KeyZ')
  press(m, 'KeyX')
  press(m, 'KeyC')
  assert.equal(m.me.jumpType, 'normal')
  press(m, 'KeyA')
  assert.equal(m.me.action, 'step')
  advance(m, 0.38)
  assert(dist(m.me, start) > 1.45)
}
for (const [i, code] of ['KeyQ', 'KeyE'].entries()) {
  const m = make(7, 0)
  // Force the opposite screen order. The badge, not the roster id, picks the receiver.
  m.players[1].x = 4.3
  m.players[2].x = -4
  const target = m.targets()[i]
  assert.equal(target.id, 2 - i)
  press(m, code)
  advance(m, 0.11)
  assert.equal(m.ball?.receiver, target)
  advance(m, 0.65)
  assert.equal(m.me, target)
  assert.equal(m.owner, target)
  m.check(1)
  const defender = m.targets()[i]
  press(m, code)
  assert.equal(m.me, defender)
  m.down('KeyW')
  advance(m, 0.24)
  assert(m.me.rig.guard > 0.95)
  m.up('KeyW')
  press(m, 'KeyA')
  assert.equal(m.me.action, 'contest')
  advance(m, 0.5)
  m.down('ArrowDown')
  press(m, 'KeyX')
  assert.equal(m.me.action, 'recover')
  assert(m.me.recoverCD > 2)
  advance(m, 0.38)
  m.up('ArrowDown')
  press(m, 'KeyX')
  assert.equal(m.me.action, 'idle')
}
function spot(x: number, z: number) {
  const m = make(9, 0)
  const p = m.me
  p.x = x
  p.z = z
  for (const q of m.players.slice(3)) q.act('stun', 2)
  p.rig.step(m, p, dt, true)
  return m
}
// The same arrow reverses meaning on the opposite wing. Releasing it does
// not switch an already loaded fadeaway into a standard jump shot.
for (const [x, z, code, move] of [
  [-4, hoop.z, 'ArrowLeft', 'fade'],
  [4, hoop.z, 'ArrowRight', 'fade'],
  [0, 7, 'ArrowDown', 'fade'],
  [0, 3.6, 'ArrowDown', 'float'],
  [-2, hoop.z, 'ArrowLeft', 'float'],
  [2, hoop.z, 'ArrowRight', 'float'],
] as const) {
  const m = spot(x, z)
  const p = m.me
  const start = { x: p.x, z: p.z }
  m.down(code)
  m.down('KeyD')
  assert.equal(p.jumpType, move)
  m.up(code)
  advance(m, 0.7)
  const hand = p.rig.contact(p)
  m.up('KeyD')
  assert.equal(m.ball?.mode, 'shot')
  assert.equal(m.ball?.startY, hand.y)
  assert.equal(dist(m.ball!, hand), 0)
  assert(m.ball!.startY > 2.3)
  if (move === 'fade') assert(dist(p, hoop) > dist(start, hoop) + 0.29)
  else assert(m.ball!.lift > 1.35)
}
for (const code of ['ArrowDown', '']) {
  const m = spot(0, 5)
  if (code) m.down(code)
  press(m, 'KeyA')
  if (code) m.up(code)
  advance(m, 0.08)
  press(m, 'KeyD')
  assert.equal(m.me.action, 'step')
  advance(m, 0.26)
  assert(m.me.stepShot)
  assert(m.me.z > 6.55)
  advance(m, 0.23)
  assert.equal(m.ball?.mode, 'shot')
  assert.equal(m.stats.shots, 1)
}
{
  const m = spot(0, 5)
  press(m, 'KeyA')
  m.down('KeyD')
  m.clearInput()
  advance(m, 0.75)
  assert.equal(m.me.action, 'idle')
  assert.equal(m.stats.shots, 0)
}
for (const [x, z, code, move] of [
  [-2.15, hoop.z, 'ArrowRight', 'layup'],
  [2.15, hoop.z, 'ArrowLeft', 'layup'],
  [0, 2.75, 'ArrowUp', 'dunk'],
  [0, 3.9, 'ArrowUp', 'layup'],
] as const) {
  for (const delay of [0, 0.18, 0.345]) {
    const m = spot(x, z)
    const p = m.me
    m.down(code)
    press(m, 'KeyD')
    assert.equal(p.action, move)
    m.up(code)
    advance(m, delay)
    const height = p.elevation
    press(m, 'KeyD')
    assert(p.clutch)
    assert(Math.abs(p.elevation - height) < 0.00001)
    const change = p.clutchAt
    press(m, 'KeyD')
    assert.equal(p.clutchAt, change)
    advance(m, 0.43 - delay)
    assert.equal(m.owner, p)
    while (p.t < 0.73) m.tick(dt)
    assert(length(sub(p.rig.ball, p.rig.limbs[1].wrist)) < 0.26)
    assert(length(sub(p.rig.ball, p.rig.limbs[0].wrist)) > 0.48)
    advance(m, 0.05)
    assert.equal(m.ball?.mode, 'shot')
    assert.equal(m.ball?.clutch, true)
    assert.equal(m.ball?.dunk, false)
    assert.equal(m.stats.shots, 1)
  }
}
{
  const m = spot(0, 2.7)
  m.down('ArrowUp')
  m.down('KeyD')
  advance(m, 0.2)
  m.down('KeyD') // repeat without keyup
  assert(!m.me.clutch)
  advance(m, 0.24)
  m.up('KeyD')
  press(m, 'KeyD') // too late to change a released ball
  assert(m.ball?.dunk && !m.ball.clutch)
  assert.equal(m.stats.shots, 1)
}
{
  const m = spot(0, 2.76)
  m.me.energy = 3
  m.down('ArrowUp')
  press(m, 'KeyD')
  assert.equal(m.me.action, 'layup')
  const n = spot(0, 3)
  press(n, 'KeyD')
  advance(n, 0.08)
  press(n, 'KeyD')
  assert(n.me.clutch)
  const far = spot(0, 8)
  press(far, 'KeyD')
  press(far, 'KeyD')
  assert(!far.me.clutch)
}
for (const key of ['KeyS', 'KeyQ', 'KeyE']) {
  const m = spot(0, 2.7)
  m.down('ArrowUp')
  press(m, 'KeyD')
  advance(m, 0.21)
  press(m, key)
  advance(m, 0.13)
  assert.equal(m.ball?.mode, 'pass')
  assert.equal(m.stats.shots, 0)
}
{
  const m = make(8, 0)
  const p = m.me
  m.down('KeyD')
  advance(m, 0.66)
  const y = p.elevation
  press(m, 'KeyS')
  assert.equal(p.elevation, y)
  advance(m, 0.12)
  assert.equal(m.ball?.mode, 'pass')
  assert(p.elevation > 0.15)
  advance(m, 0.32)
  assert.equal(p.elevation, 0)
}
{
  const m = make(5, 0)
  press(m, 'KeyQ')
  m.down('KeyD')
  advance(m, 0.72)
  assert.equal(m.controlled, 1)
  assert.equal(m.me.action, 'load')
  assert(m.charge > 0)
  m.up('KeyD')
  const n = make()
  press(n, 'KeyE')
  press(n, 'KeyD')
  advance(n, 0.78)
  assert.equal(n.stats.shots, 0)
  assert.equal(n.me.action, 'idle')
}
{
  // A planted foot stays in world space. A cut cannot flip the torso in one frame.
  const m = make(19, 0)
  let fixed = 0
  for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowUp']) {
    m.down(key)
    for (let frame = 0; frame < 60; frame++) {
      const p = m.me
      const g = p.rig,
        yaw = g.yaw
      const world = () => g.limbs.map((l) => [l.planted, p.x + l.ankle[0], p.z + l.ankle[2]] as const)
      const before = world()
      m.tick(dt)
      assert(Math.abs(angleDelta(yaw, g.yaw)) <= 17 * dt + 1e-5)
      world().forEach(([plant, x, z], i) => {
        const [last, lx, lz] = before[i]
        if (plant && last && Math.hypot(x - lx, z - lz) < 1e-4) fixed++
      })
      for (const l of g.limbs) {
        assert(Math.abs(length(sub(l.knee, l.hip)) - 0.489) < 0.001)
        assert(Math.abs(length(sub(l.elbow, l.shoulder)) - 0.349) < 0.001)
        assert(length(sub(l.wrist, l.shoulder)) <= 0.665)
      }
    }
    m.up(key)
  }
  assert(fixed > 65)
}
{
  const m = make(6)
  const from = { x: m.me.x, z: m.me.z }
  press(m, 'Space')
  advance(m, 0.35)
  assert(dist(m.me, hoop) > dist(from, hoop) + 1.4)
  m.check(1)
  const old = m.controlled
  press(m, 'Space')
  assert.notEqual(m.controlled, old)
}
const matrices = new Float32Array(16 * Bone.Count)
for (let level = 0; level < 3; level++) {
  let sum = [0, 0],
    wins = 0,
    rebounds = 0,
    shots = 0
  for (let seed = 1; seed <= 30; seed++) {
    const m = make(seed * 117, level, [seed % 9, (seed + 1) % 9, (seed + 2) % 9], seed % 6)
    assert.equal(new Set(m.players.map((p) => p.skin)).size, 6)
    let until = 0
    for (let i = 0; i < 240 * 120 && !m.over; i++) {
      if (m.owner === m.me && m.total > until && m.me.action !== 'pass') {
        if (m.clear) {
          m.down('ArrowDown')
        } else {
          m.up('ArrowDown')
          if (m.me.action === 'load') {
            m.up('KeyD')
            until = m.total + 1
          } else if (m.me.held < 0.05 && m.random() < 0.4) press(m, 'KeyS')
          else if (dist(m.me, hoop) < 2) {
            m.down('ShiftLeft')
            press(m, 'KeyD')
            m.up('ShiftLeft')
            until = m.total + 0.8
          } else {
            m.down('KeyD')
            until = m.total + 0.71
          }
        }
      }
      m.tick(dt)
      if (i % 120 === 0) {
        for (const q of m.players) {
          assert(Number.isFinite(q.x) && Number.isFinite(q.z))
          skeleton(q, m, matrices)
          assert(matrices.every(Number.isFinite))
        }
        assert(m.owner || m.ball || m.resetIn > 0 || m.over)
        assert(!(m.owner && m.ball))
      }
    }
    assert(
      m.over,
      'stalled match ' +
        seed +
        ' ' +
        level +
        ' ' +
        JSON.stringify([m.clock, m.side, m.score, m.owner?.id, m.ball?.mode]),
    )
    wins += +(m.score[0] > m.score[1])
    sum[0] += m.score[0]
    sum[1] += m.score[1]
    shots += m.stats.shots
    rebounds += m.stats.rebounds
  }
  console.log({ level, wins, sum, shots, rebounds })
}
