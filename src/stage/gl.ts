import type { Light } from "@/stage/light";
import atlas from "@/stage/atlas.json";

/** Two small WebGL2 renderers: the wall behind the page and the crew in front of it. */

export type Frame = readonly number[];
export type Sheet = { w: number; h: number; frames: Record<string, Frame[]> };
export const sheets = atlas as unknown as Record<string, Sheet>;

const TONE = `
vec3 tone(vec3 c){c=max(c,0.);c=c/(1.+c*.18);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}`;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const built = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    gl.attachShader(built, shader);
  }
  gl.linkProgram(built);
  if (!gl.getProgramParameter(built, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(built) ?? "program");
  const places = new Map<string, WebGLUniformLocation | null>();
  return { built, at: (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(built, name));
    return places.get(name) ?? null;
  } };
}

async function picture(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  return createImageBitmap(await response.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

function texture(gl: WebGL2RenderingContext, source: ImageBitmap | ImageData, repeat = false) {
  const made = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return made;
}

/** Smooth random numbers that repeat, for plaster, clouds and soil. */
export type Sprite = { who: string; anim: string; frame: number; x: number; y: number; flip: boolean; size: number; lift: number; glow: number; shadow: boolean };
export type Rope = { x0: number; y0: number; x1: number; y1: number };
export type Puff = { x: number; y: number; r: number; a: number };
export type CrewView = { width: number; height: number; scale: number; top: number; light: Light; sprites: Sprite[]; ropes: Rope[]; puffs: Puff[] };

export class CrewRenderer {
  private gl: WebGL2RenderingContext;
  private shader: ReturnType<typeof program>;
  private skins = new Map<string, [WebGLTexture, WebGLTexture]>();
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.shader = program(gl, `
uniform vec4 uBox,uUv;uniform vec2 uSize;uniform float uSkew;out vec2 v,c;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);c=q;v=mix(uUv.xy,uUv.zw,q);vec2 p=uBox.xy+q*uBox.zw;p.x+=uSkew*(1.-q.y);gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.);}`, `
uniform sampler2D uSkin,uLit;uniform vec3 uSun,uAmb;uniform vec2 uSide;uniform float uKind,uAlpha,uGlow;uniform vec4 uTint;in vec2 v,c;out vec4 o;
${TONE}
void main(){
  if(uKind>2.5){float r=length(c-.5)*2.;float a=smoothstep(1.,.1,r)*uAlpha;o=vec4(uTint.rgb*a,a);return;}
  if(uKind>1.5){o=vec4(uTint.rgb,1.)*uAlpha;return;}
  if(uKind>.5){float a=(textureLod(uSkin,v,1.6).a+textureLod(uSkin,v,2.6).a)*.5*uAlpha;o=vec4(vec3(.045,.02,.06)*a,a);return;}
  vec4 s=texture(uSkin,v);if(s.a<.004)discard;vec3 l=texture(uLit,v).rgb;l=l*l*2.;
  vec3 col=lin(s.rgb)*(l.r*uSun*uSide.x+l.g*uSun*uSide.y+l.b*uAmb+(l.b*.75+max(l.r,l.g)*.25)*uGlow*vec3(1.,.63,.34));
  o=vec4(tone(col)*s.a,s.a);
}`);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  async load(who: string) {
    const [skin, lit] = await Promise.all([picture(`/crew/${who}.webp`), picture(`/crew/${who}-light.webp`)]);
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    this.skins.set(who, [texture(gl, skin), texture(gl, lit)]);
  }
  has(who: string) { return this.skins.has(who); }
  draw(view: CrewView) {
    const { gl, canvas, shader } = this;
    const width = Math.round(view.width * view.scale);
    const height = Math.round(view.height * view.scale);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(shader.built);
    const { light } = view;
    gl.uniform2f(shader.at("uSize"), view.width, view.height);
    gl.uniform3f(shader.at("uSun"), light.sun[0] * 0.86, light.sun[1] * 0.86, light.sun[2] * 0.86);
    const fill = light.night > 0.5 ? 1.5 : 0.92;
    gl.uniform3f(shader.at("uAmb"), light.ambient[0] * fill, light.ambient[1] * fill, light.ambient[2] * fill);
    gl.uniform1i(shader.at("uSkin"), 0);
    gl.uniform1i(shader.at("uLit"), 1);
    gl.uniform1f(shader.at("uSkew"), 0);
    const quad = (kind: number, x: number, y: number, w: number, h: number, alpha: number) => {
      gl.uniform1f(shader.at("uKind"), kind);
      gl.uniform4f(shader.at("uBox"), x, y - view.top, w, h);
      gl.uniform1f(shader.at("uAlpha"), alpha);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const [sx, sy, sz] = light.sunDir;
    const reach = 1 / Math.max(0.42, sz);
    for (const rope of view.ropes) {
      const dark = light.night > 0.5;
      gl.uniform4f(shader.at("uTint"), 0.05, 0.03, 0.06, 1);
      const top = Math.min(rope.y0, rope.y1);
      const tall = Math.abs(rope.y1 - rope.y0);
      gl.uniform1f(shader.at("uSkew"), rope.x0 - rope.x1);
      quad(2, rope.x1 - 1 - sx * reach * 9, top + sy * reach * 7, 2.4, tall, dark ? 0.16 : 0.13);
      gl.uniform4f(shader.at("uTint"), dark ? 0.42 : 0.62, dark ? 0.34 : 0.5, dark ? 0.28 : 0.36, 1);
      quad(2, rope.x1 - 0.8, top, 1.7, tall, 1);
      gl.uniform1f(shader.at("uSkew"), 0);
    }
    const right = Math.min(1, Math.max(0, 0.5 + sx * 0.75));
    const place = (sprite: Sprite) => {
      const sheet = sheets[sprite.who];
      const list = sheet.frames[sprite.anim] ?? sheet.frames.idle;
      const [u, v, w, h, ox, oy] = list[sprite.frame % list.length];
      const k = sprite.size;
      gl.uniform4f(shader.at("uUv"), (sprite.flip ? u + w : u) / sheet.w, v / sheet.h, (sprite.flip ? u : u + w) / sheet.w, (v + h) / sheet.h);
      return [sprite.x + (sprite.flip ? -(ox + w) : ox) * k, sprite.y + oy * k, w * k, h * k] as const;
    };
    for (const pass of [1, 0]) for (const sprite of view.sprites) {
      const skin = this.skins.get(sprite.who);
      if (!skin || (pass && !sprite.shadow)) continue;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, skin[1]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skin[0]);
      const [x, y, w, h] = place(sprite);
      if (pass) {
        const depth = 11 + sprite.lift;
        gl.uniform1f(shader.at("uSkew"), 0);
        quad(1, x - sx * reach * depth, y + Math.max(0.25, sy * reach) * depth * 0.72, w, h, light.night > 0.5 ? 0.42 : 0.36);
      } else {
        gl.uniform2f(shader.at("uSide"), sprite.flip ? right : 1 - right, sprite.flip ? 1 - right : right);
        gl.uniform1f(shader.at("uGlow"), sprite.glow * light.night);
        quad(0, x, y, w, h, 1);
      }
    }
    const dusty = light.night > 0.5 ? [0.34, 0.34, 0.4] : [0.72, 0.68, 0.6];
    gl.uniform4f(shader.at("uTint"), dusty[0], dusty[1] * 0.96, dusty[2] * 0.9, 1);
    for (const puff of view.puffs) quad(3, puff.x - puff.r, puff.y - puff.r, puff.r * 2, puff.r * 2, puff.a);
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
