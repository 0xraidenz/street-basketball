import { openGame } from './browser.mjs'
import { build } from 'esbuild'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const { page, browser, errors } = await openGame(1600, 900, 'about:blank')
const cpu = process.argv.includes('--cpu')
const prefix = cpu ? 'cpu-' : ''
try {
  if (cpu)
    await page.evaluate(() => {
      const old = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (s, ...p) {
        return s === 'webgl2' ? null : old.call(this, s, ...p)
      }
    })
  const { outputFiles } = await build({
    stdin: {
      contents: `
 import {Match} from './src/match'
 import {model} from './src/model'
 import {Field} from './src/field'
 import {TeamLayer} from './src/team'
 const layer=new TeamLayer(),field=new Field()
 const canvas=document.createElement('canvas')
 canvas.width=1600;canvas.height=900
 const c=canvas.getContext('2d')
 window.art=(ids,view)=>{
  const faces=view==='face',rear=view==='back',court=view==='court'
  const actors=ids.map((player,i)=>{
    const m=new Match({player,level:0,deck:[]})
    const p=m.me
    p.x=p.z=0
    p.team=court&&i%2?1:0
    for(let j=0;j<=60;j++){
      m.total=j/120
      p.dribble=.87*j/60
      p.rig.step(m,p,1/120,j===0,true)
    }
    const scale=faces?920:390
    return {person:p,rotation:rear?Math.PI:0,at:[(i+.5)*1600/ids.length+40,faces?1880:840,scale/p.a.size,0],key:player+(court?10:0),mesh:()=>model(p,!court)}
  })
  const g=c.createLinearGradient(0,0,1600,900)
  g.addColorStop(0,'#273347');g.addColorStop(.6,'#6b788c');g.addColorStop(1,'#252e42')
  c.fillStyle=g;c.fillRect(0,0,1600,900)
  for(const a of actors){c.fillStyle='#0b122566';c.beginPath();c.ellipse(a.at[0],840,169,27,0,0,2*Math.PI);c.fill()}
  layer.draw(c,field,{players:[],owner:faces?null:actors[0].person,total:.5},1.55,actors)
  const pixels=c.getImageData(0,0,1600,900).data
  for(const a of actors){
    const x=Math.round(a.at[0])
    let visible=0
    for(let j=80;j<780;j+=2)for(let k=x-100;k<x+100;k+=2){
      const pos=(j*1600+k)*4
      if(pixels[pos]>pixels[pos+2]+17)visible++
    }
    if(visible<50)throw Error('Missing textured actor '+a.person.skin+' '+view)
  }
  return canvas.toDataURL()
 }
 `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: 'iife',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  mkdirSync('.test-output', { recursive: true })
  for (const view of ['front', 'face', 'court', 'back'])
    for (const row of [0, 1]) {
      const ids = row ? [3, 4, 5] : [0, 1, 2]
      const result = await page.evaluate(([ids, view]) => window.art(ids, view), [ids, view])
      writeFileSync(
        '.test-output/' + prefix + view + row + '.png',
        Buffer.from(result.split(',')[1], 'base64'),
      )
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
