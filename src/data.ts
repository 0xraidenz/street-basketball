export const athletes = [
  {
    file: 'hero',
    name: '凌风',
    role: 'PG',
    position: '控球后卫',
    number: '7',
    color: '#ff7219',
    move: 97,
    shot: 81,
    power: 69,
    guard: 80,
    size: 1,
    skin: '#ffb578',
    shadow: '#bb5e34',
    focus: 61,
    intro: '控球节奏快，能用连续变向撕开防线。吸引包夹后，传给空位队友。',
  },
  {
    file: 'yuna',
    name: '桃乐',
    role: 'SG',
    position: '得分后卫',
    number: '23',
    color: '#ff477f',
    move: 90,
    shot: 98,
    power: 61,
    guard: 72,
    size: 0.96,
    skin: '#ffd2ae',
    shadow: '#cf7855',
    focus: 36,
    intro: '擅长外线急停跳投。接球后立刻起跳，抓住防守球员回位前的空当。',
  },
  {
    file: 'king',
    name: '金刚',
    role: 'C',
    position: '中锋',
    number: '34',
    color: '#ffc438',
    move: 64,
    shot: 59,
    power: 99,
    guard: 95,
    size: 1.15,
    skin: '#ac5633',
    shadow: '#582622',
    focus: 41,
    intro: '篮下对抗和篮板能力出众。站稳内线，利用身高封盖对手或强攻篮筐。',
  },
  {
    file: 'frost',
    name: '白夜',
    role: 'SF',
    position: '小前锋',
    number: '11',
    color: '#44ddfc',
    move: 85,
    shot: 90,
    power: 80,
    guard: 79,
    size: 1.04,
    skin: '#ffcb9b',
    shadow: '#d67b4d',
    focus: 39,
    intro: '内外兼修的得分手。保持中距离威胁，防守贴近时用变向突破。',
  },
  {
    file: 'violet',
    name: '妮可',
    role: 'PG',
    position: '控球后卫',
    number: '09',
    color: '#bb88ff',
    move: 94,
    shot: 76,
    power: 65,
    guard: 96,
    size: 0.99,
    skin: '#df8647',
    shadow: '#853c2b',
    focus: 61,
    intro: '速度快，抢断敏锐。贴近对方控球人找准时机下手，再送出快传。',
  },
  {
    file: 'kai',
    name: '烈焰',
    role: 'PF',
    position: '大前锋',
    number: '88',
    color: '#ff412b',
    move: 79,
    shot: 65,
    power: 97,
    guard: 86,
    size: 1.1,
    skin: '#e99554',
    shadow: '#9e462c',
    focus: 40,
    intro: '擅长持球冲框和暴扣。加速切入，进入篮下后直接起跳终结进攻。',
  },
]
export type Athlete = (typeof athletes)[number]
export const difficulties = ['简单', '普通', '困难']
export const skills = [
  {
    name: '闪电突破',
    price: 0,
    type: '突破',
    color: '#39cfff',
    text: '晃人位移增加 25%，更容易甩开贴身防守。',
  },
  {
    name: '精准投射',
    price: 0,
    type: '投篮',
    color: '#c777ff',
    text: '投篮条绿色区域加宽，完美出手更容易。',
  },
  {
    name: '战斧扣篮',
    price: 0,
    type: '终结',
    color: '#ff792c',
    text: '加速攻筐时，起扣范围扩大，扣篮命中率提升。',
  },
  {
    name: '疾风妙传',
    price: 300,
    type: '传球',
    color: '#77f669',
    text: '传球时间缩短 30%，接球两秒内投篮命中率提升。',
  },
  {
    name: '摘星手',
    price: 450,
    type: '抢断',
    color: '#ffd966',
    text: '主动抢断距离增加，成功率提高 15 个百分点。',
  },
  {
    name: '疾风步',
    price: 500,
    type: '速度',
    color: '#569eff',
    text: '冲刺速度提高 12%，冲刺消耗的体力减少 40%。',
  },
  {
    name: '超远三分',
    price: 700,
    type: '投篮',
    color: '#ff509e',
    text: '三分线外出手时减轻远距离惩罚，命中率额外提高。',
  },
  {
    name: '铜墙铁壁',
    price: 600,
    type: '防守',
    color: '#32e4d8',
    text: '贴防时干扰更强，持球时降低被电脑抢断的概率。',
  },
  {
    name: '禁区封锁',
    price: 650,
    type: '封盖',
    color: '#ff4148',
    text: '封盖范围扩大，争抢篮板时也能从更远处起跳。',
  },
]
export const combos = [
  { name: '外线风暴', cards: [3, 1, 6], effect: '妙传后 3 秒内，接球投篮的命中率加成提高。' },
  { name: '暴扣先锋', cards: [0, 5, 2], effect: '冲刺接变向，再突破扣篮。起扣所需体力减半。' },
  { name: '禁区铁壁', cards: [4, 7, 8], effect: '抢断或封盖后更快恢复，防守动作冷却缩短 20%。' },
]
export interface Profile {
  selected: number
  difficulty: number
  coins: number
  owned: number[]
  deck: number[]
  music: number
  fx: number
  muted: boolean
  shake: boolean
  shuffle: boolean
  games: number
  wins: number
}
const defaults: Profile = {
  selected: 0,
  difficulty: 1,
  coins: 1200,
  owned: [0, 1, 2],
  deck: [0, 1, 2],
  music: 28,
  fx: 65,
  muted: false,
  shake: true,
  shuffle: true,
  games: 0,
  wins: 0,
}
const storageKey = 'street-rush.v1'
function read(): Profile {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}')
    const p = { ...defaults, ...data } as Profile
    const ids = (a: number[]) => Array.from(new Set(a.filter((i) => Number.isInteger(i) && skills[i])))
    p.owned = ids([0, 1, 2, ...p.owned])
    p.deck = ids(p.deck)
      .filter((i) => p.owned.includes(i))
      .slice(0, 3)
    if (
      !Number.isInteger(p.selected) ||
      !athletes[p.selected] ||
      !Number.isInteger(p.difficulty) ||
      !difficulties[p.difficulty]
    )
      return { ...defaults }
    if (![p.coins, p.games, p.wins, p.music, p.fx].every((v) => Number.isSafeInteger(v) && v >= 0))
      return { ...defaults }
    p.music = Math.min(100, p.music)
    p.fx = Math.min(100, p.fx)
    p.muted = !!p.muted
    p.shake = !!p.shake
    p.shuffle = p.shuffle !== false
    return p
  } catch {
    return { ...defaults }
  }
}
export const profile = read()
export function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}
export function purchase(i: number) {
  const item = skills[i]
  if (!item || profile.owned.includes(i) || profile.coins < item.price) return false
  profile.coins -= item.price
  profile.owned.push(i)
  return true
}
export function bundlePrice(i: number) {
  return Math.floor(
    combos[i].cards.reduce((sum, id) => sum + (profile.owned.includes(id) ? 0 : skills[id].price), 0) * 0.8,
  )
}
export function buyBundle(i: number) {
  if (!combos[i]) return false
  const price = bundlePrice(i)
  if (!price || price > profile.coins) return false
  profile.coins -= price
  profile.owned = [...new Set([...profile.owned, ...combos[i].cards])]
  return true
}
export const fmt = (n: number) => n.toLocaleString('en-US')
export const clock = (t: number) =>
  Math.floor(Math.ceil(t) / 60) + ':' + String(Math.ceil(t) % 60).padStart(2, '0')
