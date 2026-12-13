import { guideRows } from './controls'
import { artSrc } from './assets'
import { athletes, difficulties, skills, profile as p, fmt, combos, bundlePrice } from './data'
import { icon } from './icons'
import { sound } from './audio'

export const el = (id: string) => document.getElementById(id)!
export const overlay = el('overlay') as HTMLDialogElement
export const coin = (n: number) => `<span class="coins">${icon('coin')}${fmt(n)}</span>`
const level = (i: number) =>
  `<span class="bars">${[0, 1, 2].map((j) => `<i class="${j <= i ? 'lit' : ''}"></i>`).join('')}</span>`
const tile = (id: number) =>
  `<i class="skill-art" style="background-position:${(id % 3) * 50}% ${Math.floor(id / 3) * 50}%"></i>`
export const portrait = (i: number) =>
  `<i class="portrait" style="background-image:url(${artSrc(athletes[i].file)});--pos:${(athletes[i].focus - 16) / 0.68}%"></i>`
const radio = () => `<button class="radio" data-action="skip" title="随机换一首 (N)" aria-label="随机切歌">
<i class="eq"><i></i><i></i><i></i><i></i></i><span data-song></span>${icon('skip')}</button>`
export function nowPlaying() {
  document.querySelectorAll('[data-song]').forEach((n) => (n.textContent = sound.track.name))
  document
    .querySelectorAll('[data-style]')
    .forEach((n) => (n.textContent = sound.track.style + ' · ' + sound.track.bpm + ' BPM'))
  document.body.classList.toggle('playing', !!sound.ctx && !p.muted && !!p.music)
  document.body.style.setProperty('--beat', 60 / sound.track.bpm + 's')
}
export function renderHeader() {
  el('header').innerHTML = `<div class="brand" role="img" aria-label="街球热浪"></div>
    <nav>
     <button data-action="home" class="current">${icon('hall')}比赛大厅</button>
     <button data-action="shop">${icon('shop')}技能商店</button>
     <button data-action="guide">${icon('guide')}操作指南</button>
    </nav>
    <div class="tools">
      ${radio()}
      ${coin(p.coins)}
      <span class="divider"></span>
      <button class="tool" data-action="sound" title="${p.muted ? '开启声音' : '静音'} (M)" aria-label="${p.muted ? '开启声音' : '静音'}">${icon(p.muted ? 'muted' : 'loud')}</button>
      <button class="tool" data-action="settings" aria-label="游戏设置" title="游戏设置">${icon('settings')}</button>
    </div>`
  el('court-radio').innerHTML = radio()
  nowPlaying()
}
export function renderPlayers() {
  const a = athletes[p.selected]
  const poster = el('poster')
  if (!poster.children.length)
    poster.innerHTML = athletes
      .map((h) => `<div style="background-image:url(${artSrc(h.file)})"></div>`)
      .join('')
  Array.from(poster.children).forEach((node, i) => node.classList.toggle('show', p.selected === i))
  el('lineup').innerHTML = `
    <button data-action="details" class="nameplate" aria-label="${a.name} 球员详情">
      <strong>${a.name}</strong><b>${a.role}</b><span>${a.position}</span>${icon('info')}
    </button>
    <div class="faces">
      ${athletes
        .map(
          (
            h,
            i,
          ) => `<button class="face ${i === p.selected ? 'picked' : ''}" aria-pressed="${i === p.selected}" aria-label="${h.name} ${h.position}" data-action="choose" data-id="${i}" title="${h.name} · ${h.position}">
        ${portrait(i)}${i === p.selected ? icon('check') : ''}</button>`,
        )
        .join('')}
    </div>`
}
export function renderSetup() {
  el('setup').innerHTML = `
    <div class="match-intro">
      <h1 aria-label="3V3 街头对决"></h1>
      <div class="rules"><span>${icon('hoop')}半场</span><em></em><span>${icon('time')}3 分钟</span><em></em><span>${icon('trophy')}先得 11 分</span></div>
    </div>
    <div class="difficulty">
      <h2>电脑难度</h2>
      <div class="levels">${difficulties.map((name, i) => `<button data-action="difficulty" data-id="${i}" class="${i === p.difficulty ? 'active' : ''}" aria-pressed="${i === p.difficulty}">${level(i)}${name}</button>`).join('')}</div>
    </div>
    <div class="loadout">
      <h2>技能组合<button data-action="manage">更换${icon('next')}</button></h2>
      <div class="slots">${[0, 1, 2]
        .map((j) => {
          const id = p.deck[j],
            s = skills[id]
          return s
            ? `<button data-action="slot" data-id="${j}" class="slot" style="--accent:${s.color}" title="${s.text}">${tile(id)}<b>${s.name}</b></button>`
            : `<button data-action="manage" class="slot empty" aria-label="装备技能">${icon('add')}</button>`
        })
        .join('')}</div>
    </div>
    <button class="start" data-action="start" title="按 Enter 开始比赛"><strong>开始比赛</strong>${icon('go')}</button>`
}
function head(name: string, extra = '') {
  return `<div class="modal-head"><h2 id="dialog-title">${name}</h2>${extra}<button class="tool" aria-label="关闭" data-action="back">${icon('close')}</button></div>`
}
export function details(style = 0) {
  const a = athletes[p.selected]
  return (
    head('球员档案') +
    `<div class="player-details">
   <div class="outfits">
     <div class="preview" style="--shade:${a.color};--portrait:url(${artSrc(a.file)});background-position:${a.focus}% 50%" data-style-id="${style}">
       <b aria-hidden="true">${a.number}</b>
       <canvas id="turntable" aria-label="${a.name} 三维近景，可拖动或按 Q 和 E 旋转"></canvas>
       <span>↔　拖动旋转　Q / E</span>
     </div>
     <div class="outfit-options" aria-label="球员外观">${['热身装', '橙队', '蓝队', '立绘'].map((name, i) => `<button data-action="uniform" data-id="${i}" aria-pressed="${i === style}">${name}</button>`).join('')}</div>
   </div>
   <div><h3>${a.name} <small>${a.role} · ${a.position}</small></h3>
   <p>${a.intro}</p>
   ${(['move', 'shot', 'power', 'guard'] as const).map((stat, i) => `<div class="stat">${['速度', '投射', '力量', '防守'][i]}<meter min="0" max="100" value="${a[stat]}"></meter><b>${a[stat]}</b></div>`).join('')}
   <div class="cycle"><button data-action="prev">${icon('prev')}上一位</button><button data-action="next">下一位${icon('next')}</button></div></div></div>`
  )
}
export function storeView(manage: boolean, slot: number, bundles = false) {
  const activeSet = combos.find((s) => s.cards.every((id) => p.deck.includes(id)))
  return (
    head(manage ? '技能组合' : '技能商店', coin(p.coins)) +
    `
 <div class="shop-note"><div class="switch"><button class="${manage || bundles ? '' : 'on'}" data-action="shop">全部技能</button><button class="${bundles ? 'on' : ''}" data-action="bundles">组合套卡</button><button class="${manage ? 'on' : ''}" data-action="manage">我的技能</button></div>
 <span>${slot >= 0 ? '选择一张卡替换「' + skills[p.deck[slot]].name + '」' : (activeSet ? activeSet.name + ' · ' : '') + '已装备 ' + p.deck.length + ' / 3'}</span></div>
 <div class="shop-grid ${bundles ? 'packs' : ''}">
 ${
   bundles
     ? combos
         .map((s, i) => {
           const price = bundlePrice(i)
           return `<article><h3>${s.name}</h3><div class="pack-art">${s.cards.map((id) => tile(id)).join('')}</div>
    <small>${s.cards.map((id) => skills[id].name).join(' · ')}</small><p>${s.effect}</p>
    <button class="${price ? 'price' : s === activeSet ? 'equipped' : ''}" data-action="${price ? 'buyBundle' : 'equipBundle'}" data-id="${i}" ${s === activeSet ? 'disabled' : ''}>
    ${price ? coin(price) + ' 购买套卡' : s === activeSet ? icon('check') + '组合生效中' : '一键装备'}</button></article>`
         })
         .join('')
     : skills
         .map((s, i) => {
           const owned = p.owned.includes(i),
             active = p.deck.includes(i)
           if (manage && !owned) return ''
           const action = owned ? (active ? 'unequip' : slot >= 0 ? 'swap' : 'equip') : 'buy'
           return `<article style="--accent:${s.color}">
     <div>${tile(i)}<h3>${s.name}<small>${s.type}</small></h3></div>
     <p>${s.text}</p>
     <button class="${active ? 'equipped' : !owned ? 'price' : ''}" data-action="${action}" data-id="${i}">
     ${active ? icon('check') + '已装备 · 卸下' : owned ? (slot >= 0 ? '替换' : '装备') : coin(s.price) + ' 购买'}</button>
   </article>`
         })
         .join('')
 }</div>
 <p class="note">${bundles ? '套卡只收未拥有卡牌总价的 80%。集齐并装备三张卡，可激活额外加成。' : manage ? '<button data-action="shop">去技能商店 ' + icon('next') + '</button> 技能装备后自动生效。' : '完成比赛赢取金币，胜利可获得额外奖励。技能装备后自动生效。'}</p>`
  )
}
export function replacement(id: number) {
  return (
    head('替换技能') +
    `<p>已装备 3 张卡。选择要换成「${skills[id].name}」的技能。</p><div class="swap">${p.deck.map((s, j) => `<button data-action="replace" data-id="${j}">${tile(s)}${skills[s].name}</button>`).join('')}</div>`
  )
}
export function settings() {
  return (
    head('游戏设置') +
    `<div class="music-panel">${radio()}<span data-style>${sound.track.style} · ${sound.track.bpm} BPM</span><small>N 切歌</small></div>
    <div class="settings">
 ${(['music', 'fx'] as const).map((key, i) => `<label>${['背景音乐', '比赛音效'][i]}<input type="range" value="${p[key]}" min="0" max="100" data-volume="${key}"><output>${p[key]}%</output></label>`).join('')}
 <label>静音<input type="checkbox" data-param="muted" ${p.muted ? 'checked' : ''}></label>
 <label>随机连播<input type="checkbox" data-param="shuffle" ${p.shuffle ? 'checked' : ''}></label>
 <label>扣篮镜头震动<input type="checkbox" data-param="shake" ${p.shake ? 'checked' : ''}></label></div>
 <p class="note">本机战绩　${p.games} 场 · ${p.wins} 胜　　设置和进度自动保存到此浏览器。</p>`
  )
}
export function guide() {
  const rows = guideRows
  return (
    head('操作指南') +
    `<div class="table"><div><b>按键</b><b>进攻</b><b>防守</b></div>${rows
      .map(
        ([key, a, b]) =>
          `<div><span>${key
            .split(' ')
            .map((k) => (['+', '→', '/'].includes(k) && key[0] !== '↑' ? k : '<kbd>' + k + '</kbd>'))
            .join(' ')}</span><span>${a}</span><span>${b}</span></div>`,
      )
      .join('')}</div>
 <p>弧顶按 ↓ + D 后仰，左翼按 ← + D，右翼按 → + D。也可以先按 A 后撤，再按 D 投篮。按住 D 蓄力，指针进入绿色区时松开。拉杆要松开 D 再按一次。</p>
 <p>黄色光圈标记当前球员，传球后自动切换到接球人。抢断或抢下防守篮板后要先出三分线。</p>
 <p>半场 3 对 3，进攻限时 18 秒。先得 11 分或 3 分钟后领先即获胜，平分加时至下一次得分。</p>
 <p class="note">大厅用 A / D 选人，I 查看造型，Enter 开赛。Esc 暂停或返回，N 随机切歌，M 静音。</p>`
  )
}
export function pauseView() {
  return (
    head('比赛暂停') +
    `<div class="pause-list">
 <button class="primary" data-action="back">继续比赛</button>
 <button data-action="guide">操作指南</button><button data-action="settings">游戏设置</button>
 <button data-action="quit">退出比赛</button></div>`
  )
}
export function quitView() {
  return (
    head('退出比赛') +
    `<p>当前比分将丢失，本局不会获得金币。</p><div class="row-actions"><button data-action="back">取消</button><button class="primary" data-action="home">返回大厅</button></div>`
  )
}
export function resultView(score: number[], bonus: number, shots: number, made: number, steals: number) {
  const win = score[0] > score[1]
  return `<h2 id="dialog-title">${win ? '比赛胜利' : '惜败收场'}</h2>
 <div class="final-score"><span>我方</span>${score[0]} <i>:</i> ${score[1]}<span>对手</span></div>
 <p>我方命中 ${made} / ${shots}　·　抢断 ${steals} 次　·　获得 ${coin(bonus)}</p>
 <div class="row-actions"><button data-action="home">返回大厅</button><button class="primary" data-action="start">再来一局</button></div>`
}
