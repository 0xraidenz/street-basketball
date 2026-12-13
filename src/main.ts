import { gameKeys } from './controls'
import edge from '../assets/ink.svg'
import swipe from '../assets/swipe.svg'
import * as menu from './menu'
document.documentElement.style.setProperty('--edge', `url("data:image/svg+xml;base64,${btoa(edge)}")`)
document.documentElement.style.setProperty('--swipe', `url("data:image/svg+xml;base64,${btoa(swipe)}")`)
menu.renderHeader()
menu.renderPlayers()
menu.renderSetup()

import { Match } from './match'
import { Renderer } from './renderer'
import { sound } from './audio'
import { Showcase } from './showcase'
sound.onTrack = menu.nowPlaying
import { profile as p, purchase, save, skills, athletes, combos, buyBundle, bundlePrice } from './data'
const { overlay, el } = menu
const stage = new Showcase(el('showcase') as HTMLCanvasElement, el('poster'))
let lobbyAnimation = 0,
  uniform = 0
function lobbyFrame(now: number) {
  if (el('home').hidden) return
  if (!overlay.open && !document.hidden) stage.draw(now, p.selected, sound.position)
  if (page === 'details' && uniform !== 3 && !document.hidden)
    stage.inspect(el('turntable') as HTMLCanvasElement, p.selected, uniform, now)
  lobbyAnimation = requestAnimationFrame(lobbyFrame)
}
lobbyAnimation = requestAnimationFrame(lobbyFrame)
type WindowName =
  | 'guide'
  | 'settings'
  | 'shop'
  | 'manage'
  | 'bundles'
  | 'details'
  | 'pause'
  | 'quit'
  | 'replace'
  | 'result'
let match: Match | undefined, renderer: Renderer | undefined
let page: WindowName | '' = '',
  pending = -1,
  slot = -1,
  returnShop: WindowName = 'shop',
  bonus = 0
let previous = 0,
  accumulator = 0,
  anim = 0,
  toastTimer = 0
const dt = 1 / 120
const toastNode = el('toast')
function toast(text: string) {
  clearTimeout(toastTimer)
  ;(overlay.open ? overlay : el('app')).append(toastNode)
  toastNode.textContent = text
  toastNode.classList.add('visible')
  toastTimer = window.setTimeout(() => toastNode.classList.remove('visible'), 1600)
}
function persist() {
  if (!save()) toast('浏览器禁止了存储，进度仅保留到关闭网页。')
}
function drawModal(next: WindowName, keep = false) {
  const pos = keep ? overlay.scrollTop : 0
  if (page !== 'details') uniform = 0
  page = next
  let html = ''
  switch (next) {
    case 'guide':
      html = menu.guide()
      break
    case 'settings':
      html = menu.settings()
      break
    case 'details':
      html = menu.details(uniform)
      break
    case 'shop':
    case 'manage':
    case 'bundles':
      html = menu.storeView(next === 'manage', slot, next === 'bundles')
      break
    case 'replace':
      html = menu.replacement(pending)
      break
    case 'pause':
      html = menu.pauseView()
      break
    case 'quit':
      html = menu.quitView()
      break
    case 'result': {
      const m = match!
      html = menu.resultView(m.score, bonus, m.stats.shots, m.stats.made, m.stats.steals)
      break
    }
  }
  overlay.className = next
  overlay.innerHTML = '<div class="modal-body">' + html + '</div>'
  if (next === 'settings') menu.nowPlaying()
  if (!overlay.open) overlay.showModal()
  overlay.scrollTop = pos
}
function close() {
  page = ''
  slot = -1
  pending = -1
  if (overlay.open) overlay.close()
  toastNode.classList.remove('visible')
  if (!toastNode.isConnected || toastNode.parentElement !== el('app')) el('app').append(toastNode)
  ;(document.activeElement as HTMLElement)?.blur()
}
function back() {
  if (page === 'result') {
    home()
    return
  }
  if (page === 'replace') {
    drawModal(returnShop)
    return
  }
  if (match && page !== 'pause') {
    drawModal('pause')
    return
  }
  close()
  if (match) {
    sound.paused = false
    sound.update()
    previous = performance.now()
    anim = requestAnimationFrame(frame)
  }
}
function pause() {
  if (!match || match.over || page) return
  cancelAnimationFrame(anim)
  match.clearInput()
  resetTouch()
  sound.paused = true
  sound.update()
  drawModal('pause')
}
function home() {
  cancelAnimationFrame(anim)
  if (el('home').hidden) lobbyAnimation = requestAnimationFrame(lobbyFrame)
  match = undefined
  close()
  sound.game = false
  sound.paused = false
  sound.update()
  el('arena').hidden = true
  el('home').hidden = false
  menu.renderHeader()
  menu.renderPlayers()
  menu.renderSetup()
}
function start() {
  cancelAnimationFrame(anim)
  cancelAnimationFrame(lobbyAnimation)
  close()
  sound.game = true
  if (p.shuffle && (sound.position ?? 0) > 16) sound.skip()
  sound.paused = false
  sound.update()
  sound.play('start')
  el('home').hidden = true
  el('arena').hidden = false
  match = new Match({ player: p.selected, level: p.difficulty, deck: [...p.deck], play: sound.play })
  renderer ??= new Renderer()
  renderer.resize()
  renderer.hud = ''
  renderer.mode = ''
  renderer.draw(match)
  resetTouch()
  previous = performance.now()
  accumulator = 0
  anim = requestAnimationFrame(frame)
}
function frame(now: number) {
  const m = match
  if (!m || page) return
  accumulator += Math.max(0, Math.min(0.1, (now - previous) / 1000))
  previous = now
  while (accumulator >= dt && !m.over) {
    m.tick(dt)
    accumulator -= dt
  }
  renderer!.draw(m)
  if (m.over) {
    const win = m.score[0] > m.score[1]
    bonus = 100 + 50 * p.difficulty + (win ? 150 : 0) + m.score[0] * 10
    p.games++
    p.wins += Number(win)
    p.coins += bonus
    persist()
    sound.game = false
    drawModal('result')
  } else anim = requestAnimationFrame(frame)
}
function choose(i: number) {
  p.selected = (i + athletes.length) % athletes.length
  menu.renderPlayers()
  if (page === 'details') drawModal('details')
  persist()
}
function mute() {
  p.muted = !p.muted
  sound.update()
  persist()
  menu.renderHeader()
  if (page === 'settings') drawModal('settings')
  if (match) toast(p.muted ? '已静音' : '已开启声音')
}
function refreshLoadout() {
  persist()
  menu.renderHeader()
  menu.renderSetup()
  drawModal(page === 'shop' || page === 'bundles' ? page : 'manage', true)
}
function action(type: string, id: number) {
  sound.start()
  if (type === 'skip') {
    sound.skip()
    ;(document.activeElement as HTMLElement)?.blur()
    return
  }
  if (type !== 'start' && type !== 'buy') sound.play('click')
  switch (type) {
    case 'uniform':
      uniform = id
      overlay.querySelector<HTMLElement>('.preview')!.dataset.styleId = String(id)
      overlay
        .querySelectorAll('[data-action="uniform"]')
        .forEach((b, i) => b.setAttribute('aria-pressed', String(i === id)))
      break
    case 'choose':
      choose(id)
      break
    case 'prev':
    case 'next':
      choose(p.selected + (type === 'prev' ? -1 : 1))
      break
    case 'difficulty':
      p.difficulty = id
      menu.renderSetup()
      persist()
      break
    case 'sound':
      mute()
      break
    case 'guide':
    case 'settings':
    case 'details':
    case 'quit':
      drawModal(type)
      break
    case 'shop':
    case 'manage':
    case 'bundles':
      slot = -1
      drawModal(type)
      break
    case 'slot':
      slot = id
      drawModal('manage')
      break
    case 'buy':
      if (!purchase(id)) {
        toast('金币不足，完成比赛即可获得金币')
        break
      }
      sound.play('buy')
      refreshLoadout()
      toast('已获得「' + skills[id].name + '」，点击装备')
      break
    case 'buyBundle':
      if (!buyBundle(id)) {
        toast('金币不足，完成比赛即可获得金币')
        break
      }
      sound.play('buy')
      refreshLoadout()
      toast('已获得「' + combos[id].name + '」，可一键装备')
      break
    case 'equipBundle':
      if (!combos[id] || bundlePrice(id)) break
      p.deck = [...combos[id].cards]
      refreshLoadout()
      toast('已激活「' + combos[id].name + '」')
      break
    case 'unequip':
      p.deck = p.deck.filter((s) => s !== id)
      slot = -1
      refreshLoadout()
      break
    case 'equip':
      if (!p.owned.includes(id) || p.deck.includes(id)) break
      if (p.deck.length >= 3) {
        returnShop = page === 'manage' ? 'manage' : 'shop'
        pending = id
        drawModal('replace')
      } else {
        p.deck.push(id)
        refreshLoadout()
      }
      break
    case 'replace':
      if (pending < 0 || !p.owned.includes(pending) || p.deck.includes(pending)) break
      p.deck[id] = pending
      pending = -1
      page = returnShop
      refreshLoadout()
      toast('已更新技能组合')
      break
    case 'swap':
      if (slot < 0 || !p.owned.includes(id) || p.deck.includes(id)) break
      p.deck[slot] = id
      slot = -1
      refreshLoadout()
      toast('已更新技能组合')
      break
    case 'home':
      home()
      break
    case 'back':
      back()
      break
    case 'pause':
      pause()
      break
    case 'start':
      start()
      break
  }
}
document.addEventListener('pointerdown', () => sound.start(), { once: true })
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]')
  if (btn) action(btn.dataset.action!, Number(btn.dataset.id))
})
overlay.addEventListener('click', (e) => {
  if (e.target !== overlay) return
  const r = overlay.getBoundingClientRect()
  if (
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) &&
    page !== 'result'
  )
    back()
})
overlay.addEventListener('cancel', (e) => {
  e.preventDefault()
  back()
})
overlay.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement
  const volume = t.dataset.volume as 'music' | 'fx'
  const key = t.dataset.param as 'muted' | 'shake' | 'shuffle'
  if (volume) {
    p[volume] = Number(t.value)
    t.nextElementSibling!.textContent = t.value + '%'
  }
  if (key) p[key] = t.checked
  sound.start()
  sound.update()
  menu.renderHeader()
  persist()
})
overlay.addEventListener('change', (e) => {
  if ((e.target as HTMLInputElement).dataset.volume === 'fx') sound.play('bounce')
})

window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const k = e.code
  if (!e.repeat) sound.start()
  if (k === 'KeyN') {
    e.preventDefault()
    if (!e.repeat) sound.skip()
    return
  }
  if (k === 'Escape') {
    e.preventDefault()
    if (!e.repeat) {
      if (page) back()
      else pause()
    }
    return
  }
  if (k === 'KeyM' && !e.repeat) {
    mute()
    return
  }
  if (page && page !== 'details') {
    if (page === 'result' && k === 'Enter' && !e.repeat) {
      e.preventDefault()
      start()
    }
    return
  }
  if (page === 'details' && (k === 'KeyQ' || k === 'KeyE')) {
    stage.spin(k === 'KeyQ' ? -0.24 : 0.24)
    e.preventDefault()
    return
  }
  if (match) {
    if (gameKeys.has(k)) {
      e.preventDefault()
      if (!e.repeat) match.down(k)
    }
    return
  }
  if (e.repeat) return
  if (['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(k)) {
    e.preventDefault()
    action(k === 'ArrowLeft' || k === 'KeyA' ? 'prev' : 'next', 0)
  } else if (k === 'Enter' && !page && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    start()
  } else if (k === 'KeyI' && !page) drawModal('details')
})
window.addEventListener('keyup', (e) => {
  if (match && !page) match.up(e.code)
})
window.addEventListener('resize', () => {
  if (match) {
    renderer?.resize()
    renderer?.draw(match)
  }
})
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause()
    void sound.ctx?.suspend().catch(() => {})
  } else if (sound.ctx) void sound.ctx.resume().catch(() => {})
})

// Pointer capture keeps a held shot or the virtual stick active until release.
const touches = new Map<number, string>()
const controls = el('touch')
let stick = -1
function resetTouch() {
  touches.clear()
  stick = -1
  for (const n of controls.querySelectorAll('.pressed')) n.classList.remove('pressed')
  const dot = controls.querySelector<HTMLElement>('#stick div')
  if (dot) dot.style.transform = ''
}
function moveStick(e: PointerEvent) {
  if (!match || page || e.pointerId !== stick) return
  const r = el('stick').getBoundingClientRect()
  let x = ((e.clientX - r.left) / r.width) * 2 - 1,
    y = ((e.clientY - r.top) / r.height) * 2 - 1
  const n = Math.max(1, Math.hypot(x, y))
  x /= n
  y /= n
  el('stick').children[0].setAttribute('style', 'transform:translate(' + x * 63 + '%,' + y * 63 + '%)')
  for (const [key, val] of Object.entries({ ArrowUp: -y, ArrowLeft: -x, ArrowDown: y, ArrowRight: x }))
    if (val > 0.29) match.down(key)
    else match.up(key)
}
controls.addEventListener('pointerdown', (e) => {
  if (!match || page) return
  const n = (e.target as HTMLElement).closest<HTMLElement>('button,#stick')
  if (!n) return
  n.setPointerCapture(e.pointerId)
  if (n.id === 'stick') {
    stick = e.pointerId
    moveStick(e)
  } else if (n.dataset.key) {
    touches.set(e.pointerId, n.dataset.key)
    match.down(n.dataset.key)
    n.classList.add('pressed')
  }
})
controls.addEventListener('pointermove', moveStick)
function release(e: PointerEvent) {
  if (stick === e.pointerId) {
    stick = -1
    el('stick').children[0].removeAttribute('style')
    for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) match?.up(k)
  }
  const key = touches.get(e.pointerId)
  if (key) {
    controls.querySelector('[data-key="' + key + '"]')?.classList.remove('pressed')
    match?.up(key)
    touches.delete(e.pointerId)
  }
}
controls.addEventListener('pointerup', release)
controls.addEventListener('pointercancel', release)
