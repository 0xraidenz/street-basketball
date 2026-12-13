import type { Match, Player } from './match'
import type { Field, Ctx } from './field'
import { model, Bone } from './model'
import { type Mesh, stride } from './mesh'
import { skeleton } from './skeleton'
import { Software } from './software'

// Extra actors use a shallower, eye-level camera. Their poses and outfit meshes
// share the same skinning and depth buffer as the six players on court.
export type Placement = [x: number, y: number, scale: number, depth: number]
export type Actor = { key: number; person: Player; at: Placement; mesh: () => Mesh; rotation?: number }

// Rotate the already posed skeleton around the vertical axis through the head.
// This keeps the inspection camera independent of the movement simulation.
function rotatePose(matrices: Float32Array, angle: number, head: Player['rig']['head']) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  for (let i = 0; i < matrices.length; i += 4) {
    const point = i % 16 === 12
    const ox = point ? head[0] : 0,
      oz = point ? head[2] : 0
    const x = matrices[i] - ox,
      z = matrices[i + 2] - oz
    matrices[i] = ox + x * c + z * s
    matrices[i + 2] = oz + z * c - x * s
  }
}

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float joint;
layout(location=4) in vec2 uv;
uniform mat4 bones[20];
uniform vec3 player;
uniform vec4 at;
uniform float h;
uniform float outline;
out vec3 vColor;
out vec3 vNormal;
out float ground;
out vec2 tex;
void main(){
  mat4 b=bones[int(joint)];
  vec3 n=normalize(mat3(b)*normal);
  vec3 pos=(b*vec4(position,1.)).xyz*player.y;
  pos.xz+=player.xz;
  pos+=n*outline;
  float s=72.+2.5*pos.z;
  float depth=pos.z/11.5;
  float x=pos.x*s;
  float y=h*(.371+.519*depth*(.77+.23*depth))-pos.y*s*clamp(h/935.,.85,1.12);
  float z=pos.z+.41*pos.y;
  if(at.z>0.){
    x=at.x-800.+pos.x*at.z;
    y=at.y+(pos.z*.16-pos.y)*at.z;
    z=at.w+pos.z+.16*pos.y;
  }
  gl_Position=vec4(x/800.,1.-2.*y/h,-z/20.,1.);
  vColor=color;
  vNormal=n;
  ground=pos.y;
  tex=uv;
}`
const fragment = `#version 300 es
precision highp float;
in vec3 vColor;
in vec3 vNormal;
in float ground;
in vec2 tex;
uniform sampler2D art;
uniform float blink;
uniform float spectator;
uniform float outline;
out vec4 outColor;
void main(){
  if(outline>0.){outColor=vec4(.064,.059,.108,1.);return;}
  vec3 n=normalize(vNormal);
  vec3 albedo=vColor;
  bool face=tex.x>=0.&&tex.x<.25&&tex.y<.25;
  if(tex.x>=0.){
    vec3 paint=texture(art,tex).rgb;
    if(face&&blink>0.)paint=mix(paint,texture(art,tex+vec2(.25,0.)).rgb,blink);
    albedo*=paint;
  }
  // A warm key light, a cool bounce from the street and a narrow sunlit edge.
  float diffuse=dot(n,vec3(-.56,.74,.37));
  float wrap=smoothstep(-.72,.9,diffuse);
  float ink=smoothstep(-.12,-.035,diffuse);
  vec3 lit=mix(vec3(.60,.55,.67),vec3(1.106,1.07,1.02),.66*wrap+.34*ink);
  if(face)lit=mix(lit,vec3(1.),.52);
  vec3 rgb=lit*albedo+vec3(.038,.039,.076)*(1.-wrap);
  float rim=pow(1.-clamp(dot(n,vec3(0.,.22,.974)),0.,1.),3.);
  rgb+=rim*mix(vec3(.12,.165,.24),vec3(.60,.45,.29),smoothstep(-.1,.75,diffuse));
  rgb+=vec3(1.,.84,.69)*smoothstep(.895,1.,diffuse)*(face?.035:.092);
  rgb*=.81+.19*smoothstep(0.,.26,ground);
  rgb=mix(rgb,rgb*.77+vec3(.047,.065,.102),spectator);
  outColor=vec4(rgb,1.);
}`
class GLTeam {
  program: WebGLProgram
  bones: WebGLUniformLocation
  player: WebGLUniformLocation
  at: WebGLUniformLocation
  h: WebGLUniformLocation
  outline: WebGLUniformLocation
  blink: WebGLUniformLocation
  spectator: WebGLUniformLocation
  textures = new Map<number, WebGLTexture>()
  plain: WebGLTexture
  cache = new Map<number, WebGLVertexArrayObject>()
  constructor(public gl: WebGL2RenderingContext) {
    const program = (this.program = gl.createProgram()!)
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)!)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
    gl.useProgram(program)
    this.bones = gl.getUniformLocation(program, 'bones[0]')!
    this.h = gl.getUniformLocation(program, 'h')!
    this.player = gl.getUniformLocation(program, 'player')!
    this.at = gl.getUniformLocation(program, 'at')!
    this.outline = gl.getUniformLocation(program, 'outline')!
    this.blink = gl.getUniformLocation(program, 'blink')!
    this.spectator = gl.getUniformLocation(program, 'spectator')!
    this.plain = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.plain)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    )
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.enable(gl.CULL_FACE)
  }
  start(h: number) {
    const gl = this.gl
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform1f(this.h, h)
  }
  submit(id: number, p: Player, mesh: Mesh, mat: Float32Array, blink: number, at?: Placement) {
    const gl = this.gl
    if (!this.cache.has(id)) {
      const vao = gl.createVertexArray()!
      this.cache.set(id, vao)
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, stride * 4, i * 12)
      }
      gl.enableVertexAttribArray(4)
      gl.vertexAttribPointer(4, 2, gl.FLOAT, false, stride * 4, 40)
      if (mesh.texture) {
        const map = gl.createTexture()!
        this.textures.set(id, map)
        gl.bindTexture(gl.TEXTURE_2D, map)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mesh.texture())
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
    } else gl.bindVertexArray(this.cache.get(id)!)
    gl.bindTexture(gl.TEXTURE_2D, this.textures.get(id) ?? this.plain)
    gl.uniform1f(this.blink, blink)
    gl.uniform1f(this.spectator, p.team === 2 ? 1 : 0)
    gl.uniformMatrix4fv(this.bones, false, mat)
    gl.uniform3f(this.player, p.x, p.a.size, p.z)
    if (at) gl.uniform4fv(this.at, at)
    else gl.uniform4f(this.at, 0, 0, 0, 0)
    gl.cullFace(gl.FRONT)
    gl.uniform1f(this.outline, at && at[2] > 135 ? 0.0043 : p.team === 2 ? 0.0045 : 0.007)
    gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)
    gl.cullFace(gl.BACK)
    gl.uniform1f(this.outline, 0)
    gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)
  }
}
export class TeamLayer {
  private surface = document.createElement('canvas')
  private gpu: GLTeam | undefined
  private software?: Software
  private meshes = new Map<number, Mesh>()
  private matrices = new Float32Array(16 * Bone.Count)
  constructor() {
    const gl = this.surface.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    })
    if (gl) {
      this.gpu = new GLTeam(gl)
      this.surface.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        this.gpu = undefined
      })
      this.surface.addEventListener('webglcontextrestored', () => {
        this.gpu = new GLTeam(gl)
      })
    }
  }
  draw(c: Ctx, f: Field, m: Pick<Match, 'players' | 'total' | 'owner'>, ratio: number, actors: Actor[] = []) {
    const scale = Math.min(1.55, Math.max(1.0, ratio))
    const w = Math.round(1600 * scale),
      h = Math.round(f.h * scale)
    if (this.gpu) {
      if (this.surface.width !== w || this.surface.height !== h) {
        this.surface.width = w
        this.surface.height = h
      }
      this.gpu.start(f.h)
    } else {
      this.software ??= new Software()
      this.software.start(f)
    }
    const submit = (p: Player, id: number, actor?: Actor) => {
      if (!this.meshes.has(id)) this.meshes.set(id, actor ? actor.mesh() : model(p))
      const geo = this.meshes.get(id)!
      skeleton(p, m, this.matrices)
      if (actor?.rotation) rotatePose(this.matrices, actor.rotation, p.rig.head)
      const beat = (m.total + 0.29 * p.id + 0.19 * p.skin) % (3.51 + 0.18 * p.skin)
      const blink = Math.min(1, Math.max(0, 1.6 - 24 * Math.abs(beat - 2.5)))
      if (this.gpu) this.gpu.submit(id, p, geo, this.matrices, blink, actor?.at)
      else this.software!.submit(p, geo, this.matrices, actor?.at, blink)
    }
    for (const a of actors) submit(a.person, a.key, a)
    for (const p of m.players) submit(p, p.skin + 6 * p.team)
    if (this.gpu) c.drawImage(this.surface, 0, 0, 1600, f.h)
    else this.software!.finish(c)
  }
}
