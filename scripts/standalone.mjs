import { copyFileSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
const base64 = (path) => readFileSync(path).toString('base64')
const files = {}
for (const file of readdirSync('assets')) {
  if (file.endsWith('.webp') && file !== 'heads.webp') files[file.slice(0, -5)] = base64('assets/' + file)
}
const css = readFileSync('styles.css', 'utf8')
const js = readFileSync('game.js', 'utf8').replace(/<\/script/gi, '<\\/script')
const html = readFileSync('index.html', 'utf8')
  .replace('assets/ball.svg', 'data:image/svg+xml;base64,' + base64('assets/ball.svg'))
  .replace(/ *<link rel="preload".*?>\n/g, '')
  .replace('<link rel="stylesheet" href="styles.css">', () => '<style>' + css + '</style>')
  .replace('<script src="game.js" defer></script>', '')
  .replace(
    '</body>',
    () =>
      '<script type="application/json" id="embedded-art">' +
      JSON.stringify(files) +
      '</script>\n<script>' +
      js +
      '</script>\n</body>',
  )
writeFileSync('街球热浪.html', html)

// The hosted game loads its images separately so browsers can cache them.
mkdirSync('dist/assets', { recursive: true })
for (const file of ['index.html', 'styles.css', 'game.js', 'assets/ball.svg']) {
  copyFileSync(file, 'dist/' + file)
}
for (const id of Object.keys(files)) {
  copyFileSync('assets/' + id + '.webp', 'dist/assets/' + id + '.webp')
}
