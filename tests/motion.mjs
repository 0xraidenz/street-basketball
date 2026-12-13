import { openGame } from './browser.mjs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const { page, browser, errors } = await openGame(1440, 900)
try {
  const { outputFiles } = await build({
    stdin: {
      contents: `
 import {Match} from './src/match'
 import {Renderer} from './src/renderer'
 document.querySelector('#home').hidden=true
 document.querySelector('#arena').hidden=false
 const renderer=new Renderer()
 let m
 window.preview={
  reset(){
    let seed=7309
    m=new Match({level:0,player:0,deck:[0,1,2],random:()=>((seed=seed*16807%2147483647)/2147483647)})
    this.step(150)
  },
  step(n,down,up){
   if(up)m.up(up)
   if(down)m.down(down)
   for(let i=0;i<n;i++)m.tick(1/120)
   renderer.draw(m)
  },
  reel(type){
   this.reset()
   const cols=5,rows=2,w=254,h=353
   const sheet=document.createElement('canvas')
   sheet.width=w*cols;sheet.height=h*rows
   const c=sheet.getContext('2d')
   const player=m.me
   if(['dunk','clutch','ds','float'].includes(type)){
     player.x=type==='dunk'?-1.1:-1.65;player.z=type==='dunk'?2.25:2.8
     player.rig.step(m,player,1/120,true)
     m.down(type==='float'?'ArrowLeft':'ArrowRight')
   }
   if(type==='fade')m.down('ArrowDown')
   if(type==='step')m.down('KeyA')
   if(type==='moves'){
     m.down('ArrowRight')
     m.down('KeyA')
   }
   for(let i=0;i<10;i++){
     if(type==='run'){
       if(i===0)m.down('ArrowRight')
       if(i===5){m.up('ArrowRight');m.down('ArrowLeft')}
       this.step(14)
     }else if(type==='moves'){
       if(i===3)m.up('ArrowRight')
       if(i===4)m.down('KeyD')
       if(i===5)m.up('KeyD')
       if(i===8)m.down('KeyS')
       this.step(10)
     }else if(['dunk','clutch','ds'].includes(type)){
       if(i===0||i===3&&type==='clutch')m.down('KeyD')
       if(i===1||i===4)m.up('KeyD')
       if(i===3&&type==='ds')m.down('KeyS')
       this.step(9)
       if(i===3&&type==='clutch'&&!player.clutch)throw Error('missed double clutch')
     }else if(['shoot','fade','float','step'].includes(type)){
       this.step(13,i===0?'KeyD':undefined,i===7?'KeyD':undefined)
     }else if(type==='back'){
       this.step(12,i===0?'KeyW':undefined,i===6?'KeyW':undefined)
     }
     const [x,y]=renderer.field.project(player)
     c.drawImage(renderer.canvas,x*.9-w/2,y*.9-h+74,w,h,i%cols*w,Math.floor(i/cols)*h,w,h)
   }
   document.getElementById('reel')?.remove()
   Object.assign(sheet.style,{position:'fixed',top:0,left:0,zIndex:9999})
   sheet.id='reel'
   document.body.append(sheet)
  }
 }
 `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: 'iife',
  })
  if (process.argv.includes('--cpu'))
    await page.evaluate(() => {
      const fn = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type === 'webgl2' ? null : fn.call(this, type, ...rest)
      }
    })
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.waitForTimeout(220)
  await page.evaluate(() => window.preview.reset())
  const prefix = process.argv.includes('--cpu') ? 'software-' : 'rig-'
  await page.screenshot({ path: '.test-output/' + prefix + 'match.png' })
  for (const type of ['clutch', 'ds', 'fade', 'float', 'step', 'run', 'shoot', 'dunk', 'moves', 'back']) {
    await page.evaluate((t) => window.preview.reel(t), type)
    await page.locator('#reel').screenshot({ path: '.test-output/' + prefix + type + '.png' })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
