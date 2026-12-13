import { type Ctx, Field, ellipse, line, shape } from './field'
import { Match } from './match'
const ink = '#171827'
const white = '#fffaf0'
const pi = Math.PI
const sin = Math.sin
const cos = Math.cos
const ballTexture = document.createElement('canvas')
ballTexture.width = ballTexture.height = 128
function makeBall() {
  const c = ballTexture.getContext('2d')!
  c.translate(64, 64)
  const tint = c.createRadialGradient(-24, -30, 5, -10, -17, 70)
  tint.addColorStop(0, '#ffbe4d')
  tint.addColorStop(0.43, '#ff781d')
  tint.addColorStop(0.8, '#ea480f')
  tint.addColorStop(1, '#a52715')
  ellipse(c, 0, 0, 59, 59, tint, '#291828', 7)
  c.clip()
  for (let i = 0; i < 500; i++) {
    ellipse(c, sin(i * 35) * 63, cos(i * 63.2) * 62, 1.18, 1.18, '#8a171649')
  }
  c.strokeStyle = '#431f21'
  c.lineWidth = 5.2
  c.beginPath()
  c.moveTo(-63, -10)
  c.bezierCurveTo(-27, 7, 38, 5, 63, -8)
  c.moveTo(1, -63)
  c.bezierCurveTo(-13, -23, -7, 42, 17, 64)
  c.moveTo(-44, -43)
  c.bezierCurveTo(-17, -24, -18, 23, -48, 44)
  c.moveTo(44, -47)
  c.bezierCurveTo(11, -26, 22, 27, 57, 36)
  c.stroke()
  c.beginPath()
  c.arc(0, 2, 55, pi * 1.07, pi * 1.52)
  c.strokeStyle = '#fff19e'
  c.lineWidth = 3
  c.stroke()
}
makeBall()
export function drawBall(c: Ctx, x: number, y: number, r: number, rotation: number) {
  c.save()
  c.translate(x, y)
  c.rotate(rotation)
  c.drawImage(ballTexture, -r, -r, r * 2, r * 2)
  c.restore()
}

export function meter(c: Ctx, m: Match, f: Field) {
  const p = m.me
  if (p.action === 'load') {
    const [x, y] = f.project(p),
      u = f.size(p.z) * p.a.size
    c.save()
    c.translate(x + (x > 800 ? 1 : -1) * (0.76 * u + 16), y - 1.26 * u)
    c.rotate(-Math.PI / 2)
    const w = 138
    shape(c, [-w / 2 - 4, -10, w / 2 + 4, -10, w / 2 + 4, 10, -w / 2 - 4, 10], '#0d1023', '#fcfaf5', 2.1)
    c.fillStyle = '#6b6c76'
    c.fillRect(-w / 2, -6, w, 12)
    c.fillStyle = '#ffb322'
    c.fillRect(-w / 2, -6, w * m.charge, 12)
    c.fillStyle = '#53fa91'
    c.fillRect(w * (m.chargeCenter - m.chargeHalf - 0.5), -6, m.chargeHalf * 2 * w, 12)
    const xx = (m.charge - 0.5) * w
    line(c, [xx, -11, xx, 10], white, 4)
    shape(c, [xx - 7, -23, xx + 7, -23, xx, -12], white, ink, 1.4)
    shape(c, [xx - 7, 23, xx + 7, 23, xx, 12], white, ink, 1.4)
    c.restore()
  }
}
