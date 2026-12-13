// Deterministic dry-brush silhouettes for the poster edge, label and CTA.
import fs from 'node:fs'
let seed = 169
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const n = (x) => Math.round(x * 10) / 10
function brush(w, h, shapes, id) {
  fs.writeFileSync(
    'assets/' + id + '.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" preserveAspectRatio="none">' +
      shapes.join('') +
      '</svg>',
  )
}
let shapes = ['<path d="M380 -10L113 1010H1100V-10Z"/>']
for (let i = 0; i < 190; i++) {
  const y = n(random() * 1300 - 150),
    x = n(380 - y * 0.263 - random() * 34),
    length = n(20 + random() * 230)
  const wide = n(2 + random() * 25)
  shapes.push(
    '<path d="M' +
      x +
      ' ' +
      y +
      'l' +
      n(-0.3 * length) +
      ' ' +
      length +
      ' ' +
      wide +
      ' ' +
      n(-length * 0.2) +
      ' ' +
      n(length * 0.45) +
      ' ' +
      n(-length * 1.32) +
      'Z"/>',
  )
}
for (let i = 0; i < 130; i++) {
  const y = n(random() * 1200 - 50),
    x = n(380 - y * 0.263 - random() * 75),
    l = n(25 + random() * 175)
  shapes.push(
    '<path d="M' +
      x +
      ' ' +
      y +
      'l' +
      n(-l * 0.32) +
      ' ' +
      l +
      ' ' +
      n(2 + random() * 10) +
      ' ' +
      n(-0.16 * l) +
      ' ' +
      n(l * 0.28) +
      ' ' +
      n(-l) +
      'Z"/>',
  )
}
for (let i = 0; i < 430; i++) {
  const y = n(random() * 1000),
    x = n(380 - y * 0.263 - 42 - random() ** 3 * 112)
  shapes.push(
    '<ellipse cx="' +
      x +
      '" cy="' +
      y +
      '" rx="' +
      n(random() ** 3 * 5 + 0.3) +
      '" ry="' +
      n(random() ** 3 * 6 + 1) +
      '"/>',
  )
}
brush(1000, 1000, shapes, 'ink')
shapes = ['<path d="M34 8L583 4L561 113L15 115Z"/>']
for (let i = 0; i < 165; i++) {
  const x = n(34 + random() * 535),
    y = n(i % 2 === 0 ? 3 + random() * 9 : 105 + random() * 10)
  shapes.push(
    '<path d="M' +
      x +
      ' ' +
      y +
      'l' +
      n(random() * 100 - 50) +
      ' ' +
      n(random() * 2) +
      ' 10 ' +
      n(random() * 6) +
      ' -12 -2Z"/>',
  )
}
for (let i = 0; i < 155; i++) {
  const y = n(random() * 103 + 7),
    x = n(26 - y * 0.19 + random() * 23)
  shapes.push(
    '<path d="M' +
      x +
      ' ' +
      y +
      'l' +
      n(-random() * 24) +
      ' 3 ' +
      n(38 + random() * 56) +
      ' 1 2 -4ZM' +
      n(x + 535) +
      ' ' +
      y +
      'l' +
      n(random() * 24) +
      ' -4 -52 3 -2 4Z"/>',
  )
}
brush(600, 120, shapes, 'swipe')
