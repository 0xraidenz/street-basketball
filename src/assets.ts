// The standalone edition embeds image bytes once. Both CSS and canvas share each URL.
const urls = new Map<string, string>()
const pack = document.getElementById('embedded-art')
if (pack) {
  const files: Record<string, string> = JSON.parse(pack.textContent!)
  for (const [name, data] of Object.entries(files)) {
    const binary = atob(data)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    urls.set(name, URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })))
  }
  pack.remove()
}
export const artSrc = (id: string) => urls.get(id) ?? 'assets/' + id + '.webp'
for (const key of ['wall', 'skill', 'type']) {
  document.documentElement.style.setProperty('--art-' + key, 'url("' + artSrc(key) + '")')
}
