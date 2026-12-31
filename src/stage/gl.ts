import type { Light, Vec3 } from "@/stage/light";
import { WALL_ALBEDO } from "@/stage/light";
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
function noise(gl: WebGL2RenderingContext) {
  const size = 256;
  const data = new ImageData(size, size);
  let seed = 7;
  for (let index = 0; index < data.data.length; index += 1) {
    seed = (seed * 16807) % 2147483647;
    data.data[index] = seed & 255;
  }
  return texture(gl, data, true);
}

export type Lamp = [x: number, y: number, radius: number, strength: number];
export type WallView = {
  width: number; height: number; scale: number;
  /** Page position of the canvas's own top edge. */
  top: number;
  wallTop: number; wallBottom: number; time: number; light: Light; lamps: Lamp[]; anchor: number;
};

const WALL = `
uniform vec2 uSize; uniform float uTop,uWallTop,uWallBottom,uTime,uNight,uPath,uUnit,uShift; uniform vec3 uSunDir,uSun,uAmb,uSky0,uSky1;
uniform vec4 uLamp[20]; uniform int uLamps; uniform sampler2D uEnv,uEnvLight,uLeaf,uNoise; out vec4 o;
${TONE}
float n(vec2 p){return textureLod(uNoise,p/256.,0.).r;}
float fbm(vec2 p){return n(p)*.5+n(p*2.03+7.)*.25+n(p*4.1+19.)*.125+n(p*8.2+31.)*.0625;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
vec3 lamps(vec2 p){vec3 s=vec3(0.);for(int i=0;i<uLamps;i++){vec4 l=uLamp[i];vec2 d=(p-l.xy)/l.z;d.y*=d.y>0.?.78:1.35;float r=dot(d,d);s+=vec3(1.,.60,.27)*l.w*exp(-r*2.6);}return s;}
/* a string of bulbs under the top of the wall */
float cable(float x,out float cell){float span=clamp(uSize.x/3.,250.,470.);float u=x/span;cell=floor(u);float f=fract(u)*2.-1.;return uWallTop+17.+(1.-f*f)*span*.058;}
vec3 bulbs(vec2 p){vec3 s=vec3(0.);float span=clamp(uSize.x/3.,250.,470.);float step_=span/6.;float b=floor(p.x/step_);for(float i=-2.;i<=2.;i++){float x=(b+i+.5)*step_;float c;float y=cable(x,c)+9.;vec2 d=(p-vec2(x,y+12.))/vec2(120.,170.);if(d.y<0.)d.y*=3.;s+=vec3(1.,.57,.24)*exp(-dot(d,d)*2.4)*.13;}return s;}
float leaf(vec2 p){
  float cell=floor((p.y-uWallTop+420.)/1500.);float side=mod(cell,2.);float size=clamp(uSize.x*.78,560.,1150.);
  vec2 c=vec2(mix(uSize.x*.90,uSize.x*.03,side),uWallTop+cell*1500.+mix(150.,330.,side));
  c+=vec2(-uSunDir.x,uSunDir.y)/max(uSunDir.z,.35)*70.;
  vec2 d=(p-c)/size;float r=length(d);float a=(side-.5)*.9+sin(uTime*.55+r*3.)*.018*r*2.+sin(uTime*1.3+d.x*6.)*.006;
  d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;vec2 u=d+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;
  float far=smoothstep(.0,.55,r);return textureLod(uLeaf,u,2.2+far*1.6).r;}
void main(){
  vec2 p=vec2(gl_FragCoord.x/PX,uSize.y-gl_FragCoord.y/PX);p.y+=uTop;
  vec3 col;
  if(p.y<uWallTop){
    float h=clamp((uWallTop-p.y)/max(uWallTop,1.),0.,1.);
    col=mix(uSky1,uSky0,pow(h,.72));
    vec2 orb=vec2(mix(.10,.90,uPath)*uSize.x,uWallTop+30.-sin((.04+uPath*.92)*3.14159)*(uWallTop+110.));
    float d=distance(p,orb);float dayl=1.-uNight;
    vec3 warm=normalize(uSun+.001);
    col+=warm*dayl*(exp(-d/90.)*.55+exp(-d/340.)*.30);
    float cl=fbm(vec2(p.x*.0085+uTime*.02,p.y*.030)+40.)*.72+fbm(vec2(p.x*.05+uTime*.05,p.y*.11))*.28;float wisp=smoothstep(.46,.68,cl)*smoothstep(1.,.45,h);
    col=mix(col,mix(uSky1*1.15,uSun*.62+uAmb*.8,.55),wisp*mix(.62,.12,uNight));
    float disk=smoothstep(25.,23.,d);
    vec3 face=uNight>.5?vec3(.80,.83,.95)*(.86+.22*n(p*1.1)):warm*2.6;col=mix(col,face,disk);col+=uNight*vec3(.35,.42,.7)*exp(-d/70.)*.35;
    if(uNight>.02){vec2 g=floor(p/13.);float s=hash(g);vec2 f=fract(p/13.)-.5-(vec2(hash(g+3.),hash(g+9.))-.5)*.7;float tw=.65+.35*sin(uTime*(1.+s*3.)+s*40.);col+=step(.90,s)*uNight*smoothstep(.10,.0,length(f))*tw*(1.-wisp)*smoothstep(.12,.5,h)*(.5+s*.6)*vec3(.9,.94,1.);}
    vec2 es=vec2(textureSize(uEnv,0));float unit=uUnit/100.;vec2 e=vec2((p.x-uSize.x*.5)/unit+es.x*.5+uShift,es.y-(uWallTop-p.y)/unit-46.);
    if(e.x>0.&&e.x<es.x&&e.y>0.){vec4 a=texture(uEnv,e/es);vec4 l=texture(uEnvLight,e/es);if(a.a>.004){
      vec3 al=lin(a.rgb);vec3 li=l.rgb*l.rgb*2.;float w=clamp(.5-uSunDir.x*.75,0.,1.);
      vec3 c=al*(li.r*uSun*w+li.g*uSun*(1.-w)+li.b*uAmb*1.1);float deep=(1.-l.a)*2.;
      float glass=1.-smoothstep(.05,.10,distance(a.rgb,vec3(.224,.251,.306)));float on=step(.40,hash(floor(e/vec2(34.,44.))+5.));c+=glass*on*uNight*vec3(1.,.55,.20)*.85*mix(1.,.6,deep);
      col=mix(col,mix(c,uSky1*.92,deep*.55),a.a);}}
  } else if(p.y<uWallBottom){
    vec2 q=p-vec2(0.,uWallTop);
    vec2 e=vec2(1.6,0.);
    #define H(v) (fbm((v)*vec2(.21,.33))*1.75+fbm((v)*vec2(1.3,1.7)+50.)*.40+n((v)*3.1)*.12)
    float h0=H(q);vec3 nn=normalize(vec3(-(H(q+e.xy)-h0)*.34,(H(q+e.yx)-h0)*.34,1.));
    float cap=smoothstep(15.,13.,q.y);float lip=smoothstep(15.,16.5,q.y)*exp(-(q.y-15.)/(7.+max(uSunDir.y,0.)*13.));
    float alb=${WALL_ALBEDO.toFixed(2)}*(.955+.075*fbm(q*.045)+.03*n(q*.9));
    float vis=1.-leaf(p)*mix(.66,.75,uNight);vis*=1.-lip*.8;
    float nl=max(0.,dot(nn,uSunDir));
    if(cap>.5){nl=mix(.35,max(0.,uSunDir.y)*1.05+.12,smoothstep(8.,2.,q.y));vis=1.;alb*=1.03;}
    vec3 lit=uAmb*(1.-lip*.35)*(1.+nn.y*.12)+uSun*nl*vis;
    if(uNight>.01){lit+=uNight*(lamps(p)+bulbs(p))*(.86+nn.z*.14)*(1.+nn.y*.5);}
    col=vec3(alb)*lit;
    float cid;float cy=cable(p.x,cid);float span=clamp(uSize.x/3.,250.,470.);
    if(q.y<90.){
      float wire=smoothstep(1.3,.5,abs(p.y-cy));col=mix(col,vec3(.018,.016,.022),wire*.9);
      float sw=smoothstep(2.6,.4,abs(p.y-cy-5.*max(uSunDir.y,.4)))*.28*(1.-uNight);col*=1.-sw;
      float st=span/6.;float bx=(floor(p.x/st)+.5)*st;float c2;float by=cable(bx,c2)+9.;float d=length((p-vec2(bx,by))*vec2(1.,.82));
      float cap2=step(abs(p.x-bx),2.2)*step(by-9.,p.y)*step(p.y,by-3.);col=mix(col,vec3(.02),cap2);
      float bulb=smoothstep(5.2,4.2,d);col=mix(col,mix(vec3(.62,.56,.46)*(uAmb+uSun*.5),vec3(2.6,1.75,.85),uNight),bulb);col+=uNight*vec3(1.,.55,.2)*exp(-d/9.)*.55;
    }
    float foot=uWallBottom-p.y;col*=1.-.38*exp(-foot/16.);col=mix(col,col*vec3(.86,.60,.48),.55*smoothstep(70.,0.,foot+fbm(p*vec2(.5,.2))*46.-14.));
  } else {
    float g=p.y-uWallBottom;float f=fbm(p*vec2(.32,.9));vec3 al=mix(vec3(.30,.105,.048),vec3(.44,.175,.085),f*1.5)*(.9+.25*n(p*vec2(1.7,3.)));
    float sh=exp(-g/(10.+26.*(1.-clamp(uSunDir.y,0.,1.))));
    col=al*(uAmb*1.05+uSun*max(.10,uSunDir.y)*(1.-sh*.85));col+=al*uNight*lamps(p)*1.2;
    float peb=step(.985,n(floor(p/3.)*1.7))*step(6.,g);col=mix(col,col*1.45,peb*.6);
  }
  o=vec4(tone(col)+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`;

export class WallRenderer {
  private gl: WebGL2RenderingContext;
  private shader: ReturnType<typeof program>;
  private ready = false;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.shader = program(gl, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}", `uniform float PX;${WALL}`);
  }
  async load() {
    const gl = this.gl;
    const [env, light, leaf] = await Promise.all(["skyline", "skyline-light", "leaf"].map((name) => picture(`/crew/${name}.webp`)));
    [env, light, leaf].forEach((image, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); texture(gl, image); });
    gl.activeTexture(gl.TEXTURE3);
    noise(gl);
    this.ready = true;
  }
  draw(view: WallView) {
    if (!this.ready) return false;
    const { gl, canvas, shader } = this;
    const width = Math.round(view.width * view.scale);
    const height = Math.round(view.height * view.scale);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.useProgram(shader.built);
    const { light } = view;
    const one = (name: string, value: number) => gl.uniform1f(shader.at(name), value);
    const three = (name: string, value: Vec3) => gl.uniform3f(shader.at(name), ...value);
    gl.uniform2f(shader.at("uSize"), view.width, view.height);
    one("PX", view.scale); one("uTop", view.top); one("uWallTop", view.wallTop); one("uWallBottom", view.wallBottom); one("uTime", view.time); one("uNight", light.night); one("uPath", light.path);
    const unit = Math.max(view.width / 23.4, Math.min(62, view.wallTop / 3.55));
    one("uUnit", unit); one("uShift", view.width < 760 ? -330 : 0);
    three("uSunDir", light.sunDir); three("uSun", light.sun); three("uAmb", light.ambient); three("uSky0", light.skyTop); three("uSky1", light.skyLow);
    const lamps = view.lamps.slice(0, 20);
    if (lamps.length) gl.uniform4fv(shader.at("uLamp"), new Float32Array(lamps.flat()));
    gl.uniform1i(shader.at("uLamps"), light.night > 0.01 ? lamps.length : 0);
    ["uEnv", "uEnvLight", "uLeaf", "uNoise"].forEach((name, index) => gl.uniform1i(shader.at(name), index));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}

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
    const dusty = light.wall.map((value) => Math.min(1, Math.sqrt(value) * 1.05 + 0.04));
    gl.uniform4f(shader.at("uTint"), dusty[0], dusty[1] * 0.96, dusty[2] * 0.9, 1);
    for (const puff of view.puffs) quad(3, puff.x - puff.r, puff.y - puff.r, puff.r * 2, puff.r * 2, puff.a);
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
