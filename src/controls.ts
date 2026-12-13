// Directional combinations use the arrow keys relative to the rim.
export const gameKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ArrowUp',
  'ShiftLeft',
  'ShiftRight',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyW',
  'KeyQ',
  'KeyE',
  'KeyX',
  'Space',
])
export const guideRows = [
  ['↑ ← ↓ →', '跑位、瞄准传球', '移动防守'],
  ['Shift', '加速，扩大扣篮范围', '加速回防'],
  ['W', '按住背身护球', '贴身跟防、篮板卡位'],
  ['A', '单按或向后按是后撤，向前或侧向突破', '举手干扰'],
  ['S', '传球，可配合方向键', '贴身抢断'],
  ['D', '轻点假投，按住后松开投篮', '起跳封盖、抢篮板'],
  ['背离篮筐 + D', '中远距离后仰跳投，近筐抛投', '—'],
  ['朝篮筐 + D', '近筐冲入上篮，靠近篮下可扣篮', '—'],
  ['D → D', '上篮或扣篮出手前再按 D，换手拉杆', '—'],
  ['D → S', '起跳后接 S，空中分球', '—'],
  ['Q E', '按队友头顶的字母指定传球', '切换到对应队友'],
  ['X / 空格', '空格也可后撤', 'X 快速回防，空格换防'],
]
export function hints(attack: boolean, rebound: boolean, near: boolean) {
  if (rebound)
    return [
      ['↑←↓→', '跑位'],
      ['Shift', '加速'],
      ['W', '卡位'],
      ['D', '抢篮板'],
    ]
  if (!attack)
    return [
      ['↑←↓→', '移动'],
      ['Shift', '加速'],
      ['A', '干扰'],
      ['S', '抢断'],
      ['D', '盖帽'],
      ['W', '贴防'],
      ['Q/E', '切人'],
      ['X', '回防'],
      ['空格', '换防'],
    ]
  if (near)
    return [
      ['朝筐+D', '上篮 / 扣篮'],
      ['D→D', '拉杆'],
      ['D→S', '分球'],
      ['反向+D', '抛投'],
      ['A', '后撤'],
      ['Q/E', '指定传球'],
      ['W', '背身'],
    ]
  return [
    ['↑←↓→', '移动'],
    ['Shift', '加速'],
    ['A', '后撤'],
    ['方向+A', '突破'],
    ['S', '传球'],
    ['D', '投篮'],
    ['反向+D', '后仰'],
    ['W', '背身'],
    ['Q/E', '指定传球'],
  ]
}
