import type { Light, Vec3 } from "@/stage/light";
import atlas from "@/stage/atlas.json";

/** Two small WebGL2 renderers: the lake behind the windows and the crew in front of them. */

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

/** A window's light on the deck: its direction, half its width as an angle, how strong, and its colour. */
export type Lamp = { at: number; half: number; strength: number; color: Vec3 };
export type Eye = {
  /** Size in CSS pixels, and where the horizon sits on screen when looking straight ahead. */
  width: number; height: number; middle: number; fit: number;
  /** Radians round and up, how far the eye has stepped back, the distance to the windows, and how far down the deck is. */
  yaw: number; pitch: number; back: number; reach: number; floor: number;
};
export type SkyView = Eye & { scale: number; time: number; light: Light; lamps: Lamp[] };

const SKY = `
uniform vec2 uSize;uniform float PX,uMid,uFit,uYaw,uPitch,uBack,uR,uFloor,uTime,uNight;uniform vec3 uSky0,uSky1,uSun,uAmb;uniform vec2 uOrb;
uniform vec4 uLampA[14];uniform vec3 uLampC[14];uniform int uLamps;uniform sampler2D uNoise;out vec4 o;
${TONE}
const float PI=3.14159265;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNoise,(i+f+.5)/256.,0.).r;}
float n1(float x,float s){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(hash(vec2(i,s)),hash(vec2(i+1.,s)),f);}
float hill(float x,float s){return n1(x,s)*.62+n1(x*2.1+3.,s+1.)*.26+n1(x*4.7+9.,s+2.)*.12;}
float turn(float a){return a-2.*PI*floor(a/(2.*PI)+.5);}
vec3 heaven(float az,float el,float near){
  float h=clamp(el/.95,0.,1.);
  vec3 c=mix(uSky1,uSky0,pow(h,.55));
  vec2 d=vec2(turn(az-uOrb.x)*cos(atan(uOrb.y)),el-uOrb.y);float r=length(d);float day=1.-uNight;
  vec3 warm=normalize(uSun+.0001);
  c+=warm*day*(exp(-r*9.)*.55+exp(-r*2.6)*.26);
  float ch=sqrt(max(el,0.));
  float cl=n(vec2(az*7.+uTime*.012,ch*30.)+40.)*.5+n(vec2(az*17.+uTime*.02,ch*66.)+9.)*.3+n(vec2(az*41.+uTime*.03,ch*130.)+77.)*.2;
  float w=smoothstep(.50,.82,cl)*smoothstep(.05,.2,el)*smoothstep(.85,.3,el);
  c=mix(c,mix(uSky1,uSun*.6+uAmb*.9,.5),w*mix(.55,.13,uNight));
  if(near>.5){
    float disk=smoothstep(.0285,.0270,r);vec3 face=uNight>.5?vec3(.86,.89,1.)*(.84+.26*n(d*620.)):warm*2.8;c=mix(c,face,disk);
    if(uNight>.02){vec2 q=vec2(az*58.,el*58.);vec2 g=floor(q);float s=hash(g);vec2 f=fract(q)-.5-(vec2(hash(g+3.),hash(g+9.))-.5)*.7;
      c+=step(.90,s)*uNight*smoothstep(.075,.0,length(f))*(.65+.35*sin(uTime*(1.+s*3.)+s*40.))*smoothstep(.05,.3,el)*(1.-disk)*(.4+s*.6)*vec3(.9,.94,1.);}
  }
  c+=uNight*vec3(.30,.38,.66)*exp(-r*11.)*.45;
  return c;
}
vec3 shore(float az,float el,float near){
  vec3 c=heaven(az,el,near);
  float e=near>.5?1.3/uR:.006;
  for(int i=0;i<4;i++){
    float k=float(i);
    float top=mix(.150,.030,k/3.)+(mix(.150,.060,k/3.))*(hill(az*mix(1.5,5.2,k/3.)+k*17.,k*7.)-.42);
    float deep=mix(.30,.95,k/3.);
    vec3 land=mix(vec3(.085,.16,.22),vec3(.020,.062,.066),k/3.);
    vec3 lit=land*(uAmb*1.5+uSun*.75)+uNight*vec3(.0050,.0085,.0230);
    float mist=exp(-max(el,0.)*mix(14.,34.,k/3.))*mix(.50,.18,k/3.);
    vec3 col=mix(uSky1*.92,lit,deep*(1.-mist));
    c=mix(c,col,smoothstep(e,-e,el-top));
  }
  return c;
}
void main(){
  vec2 q=vec2(gl_FragCoord.x/PX-uSize.x*.5,uSize.y-gl_FragCoord.y/PX-uMid)/uFit;
  float cp=cos(uPitch),sp=sin(uPitch);
  vec3 d=vec3(q.x,q.y*cp-uR*sp,-(uR*cp+q.y*sp));
  vec3 eye=vec3(0.,uBack*sp,uBack*cp);
  float flat_=length(d.xz);float rel=atan(d.x,-d.z);float az=uYaw+rel;float el=-d.y/flat_;
  vec3 col;
  float down=(uFloor-eye.y)/max(d.y,1e-4);
  vec3 pt=eye+d*down;float r=length(pt.xz);float rim=uR+118.;float px=max(fwidth(r),.5);
  float deck=d.y>0.?smoothstep(rim+px,rim-px,r):0.;
  if(el>0.)col=shore(az,el,1.);
  else{
    float far=-el;float rt=sqrt(far);
    vec2 u=vec2(az*46.,rt*150.);
    float a=n(u+vec2(uTime*.18,-uTime*.55))-.5,b=n(u*vec2(1.9,2.1)+vec2(-uTime*.3,-uTime*.9)+31.)-.5,s=n(u*vec2(4.1,3.7)+vec2(uTime*.5,-uTime*1.5)+67.)-.5;
    float wave=a*.5+b*.32+s*.2;
    float amp=clamp(far*.9,.003,.10);
    vec3 up=shore(az+b*amp*.30,far*.90+wave*amp*1.15+amp*.28,0.);
    float look=mix(.92,.40,smoothstep(.0,.36,far));
    vec3 deepc=mix(vec3(.022,.10,.15)*(uAmb*1.1+uSun*.45),vec3(.0035,.0065,.0200),uNight);
    col=mix(deepc,up,look*(.9+wave*.35));
    float da=turn(az-uOrb.x);float path=exp(-da*da*mix(140.,30.,smoothstep(0.,.35,far)));
    float spark=smoothstep(.10,.34,wave+b*.3)*path;
    col+=spark*mix(normalize(uSun+.0001)*.95,vec3(.30,.37,.62),uNight)*mix(1.,.30,smoothstep(0.,.4,far));
    col=mix(col,uSky1*.95,exp(-far*80.)*.45);
  }
  if(deck>0.){
    float pa=atan(pt.x,-pt.z)+uYaw;
    float seg=(3.*PI/180.);float arc=abs(fract(pa/seg)-.5)*seg*r;float joint=smoothstep(1.6+px,.6,seg*r*.5-arc)*smoothstep(uR-400.,uR-60.,r)*.9;
    float ring=smoothstep(1.6+px,.5,abs(r-(uR-34.)));
    float grain=n(vec2(pa*120.,r*.05))*.5+n(vec2(pa*310.,r*.13)+50.)*.3+n(vec2(pa*900.,r*.5))*.2;
    vec3 stone=mix(vec3(.30,.35,.42),vec3(.040,.056,.105),uNight)*(.90+.18*grain);
    vec3 c=stone*(uAmb*1.05+uSun*.5)+uNight*vec3(.0022,.0038,.0120);
    c*=1.-.5*max(joint,ring);
    // The site's own mark, set into the middle of the deck.
    vec2 m=mat2(cos(uYaw),sin(uYaw),-sin(uYaw),cos(uYaw))*pt.xz/uR;float mr=length(m);float mp=px/uR*1.2+.002;
    float line=smoothstep(.022+mp,.022,abs(mr-.40));vec2 q2=abs(m);
    line=max(line,smoothstep(.016+mp,.016,min(q2.x,q2.y))*step(.21,max(q2.x,q2.y))*step(max(q2.x,q2.y),.60));
    float gem=smoothstep(.17+mp,.17,q2.x+q2.y);
    c=mix(c,c*1.9+uNight*vec3(.010,.016,.040),line*.75);
    c=mix(c,vec3(.80,.16,.035)*(uAmb*1.1+uSun*.6+uNight*.22),gem);
    float gl=clamp((rim-r)/460.,0.,1.);
    vec3 mirror=shore(az+(grain-.5)*.02,-el*.85+.02,0.);
    c=mix(c,mirror,mix(.46,.16,gl)*(1.-gem*.6));
    for(int i=0;i<uLamps;i++){vec4 l=uLampA[i];float da=abs(turn(pa-l.x))*uR;float hw=l.y*uR;
      float near=uR-16.-r;float soft=34.+abs(near)*.42;
      float box=smoothstep(hw+soft,hw-soft,da);
      float fall=(near>0.?exp(-near/210.):exp(near/46.));
      c+=uLampC[i]*l.z*box*fall*(.72+.5*(grain-.4));
      c*=1.-l.w*box*exp(-abs(near)/80.)*.5;}
    float strip=smoothstep(3.2+px,1.2,abs(r-(rim-7.)));
    c+=strip*mix(vec3(.40,.42,.45)*(uAmb+uSun*.5),vec3(.42,.60,1.25),uNight);
    c+=exp(-abs(r-(rim-7.))/24.)*uNight*vec3(.055,.085,.20);
    col=mix(col,c,deck);
  } 
  if(d.y>0.&&deck<1.){float lip=smoothstep(rim+26.,rim,r);col*=1.-lip*.55*(1.-deck);}
  o=vec4(tone(col)+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`;

/** The sky, the far shore, the lake and the round deck the crew walks on, drawn from wherever you look. */
export class SkyRenderer {
  private gl: WebGL2RenderingContext;
  private shader: ReturnType<typeof program>;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.shader = program(gl, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}", SKY);
    gl.activeTexture(gl.TEXTURE0);
    noise(gl);
  }
  draw(view: SkyView) {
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
    one("PX", view.scale); one("uMid", view.middle); one("uFit", view.fit); one("uYaw", view.yaw); one("uPitch", view.pitch); one("uBack", view.back); one("uR", view.reach); one("uFloor", view.floor); one("uTime", view.time % 4000); one("uNight", light.night);
    gl.uniform2f(shader.at("uOrb"), -0.315 + light.path * 0.63, Math.sin((0.01 + light.path * 0.98) * Math.PI) * 0.3 - 0.005);
    three("uSky0", light.skyTop); three("uSky1", light.skyLow); three("uSun", light.sun); three("uAmb", light.ambient);
    const lamps = view.lamps.slice(0, 14);
    if (lamps.length) {
      gl.uniform4fv(shader.at("uLampA"), new Float32Array(lamps.flatMap((lamp) => [lamp.at, lamp.half, lamp.strength * (0.06 + light.night * 0.2), 1 - light.night])));
      gl.uniform3fv(shader.at("uLampC"), new Float32Array(lamps.flatMap((lamp) => lamp.color)));
    }
    gl.uniform1i(shader.at("uLamps"), lamps.length);
    gl.uniform1i(shader.at("uNoise"), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}

export type Sprite = { who: string; anim: string; frame: number; x: number; y: number; flip: boolean; size: number; glow: number; /** How far below the feet the floor is, or null when there is none to show. */ floor: number | null };
export type Rope = { x0: number; y0: number; x1: number; y1: number };
export type Puff = { x: number; y: number; r: number; a: number };
export type CrewView = { width: number; height: number; scale: number; light: Light; sprites: Sprite[]; ropes: Rope[]; puffs: Puff[] };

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
  float fade=uKind>.5?uAlpha*c.y*c.y:1.;
  vec4 s=texture(uSkin,v);if(s.a<.004)discard;vec3 l=texture(uLit,v).rgb;l=l*l*2.;
  vec3 col=lin(s.rgb)*(l.r*uSun*uSide.x+l.g*uSun*uSide.y+l.b*uAmb+(l.b*.75+max(l.r,l.g)*.25)*uGlow*vec3(1.,.63,.34));
  o=vec4(tone(col)*s.a,s.a)*fade;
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
      gl.uniform4f(shader.at("uBox"), x, y, w, h);
      gl.uniform1f(shader.at("uAlpha"), alpha);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const dark = light.night > 0.5;
    for (const rope of view.ropes) {
      const top = Math.min(rope.y0, rope.y1);
      gl.uniform4f(shader.at("uTint"), dark ? 0.46 : 0.9, dark ? 0.56 : 0.92, dark ? 0.82 : 0.95, 1);
      gl.uniform1f(shader.at("uSkew"), rope.x0 - rope.x1);
      quad(2, rope.x1 - 0.8, top, 1.6, Math.abs(rope.y1 - rope.y0), dark ? 0.8 : 0.9);
      gl.uniform1f(shader.at("uSkew"), 0);
    }
    const right = Math.min(1, Math.max(0, 0.5 + light.sunDir[0] * 0.75));
    for (const pass of [2, 1, 0]) for (const sprite of view.sprites) {
      const skin = this.skins.get(sprite.who);
      if (!skin || (pass && sprite.floor === null)) continue;
      const sheet = sheets[sprite.who];
      const list = sheet.frames[sprite.anim] ?? sheet.frames.idle;
      const [u, v, w, h, ox, oy] = list[sprite.frame % list.length];
      const k = sprite.size;
      const floor = sprite.y + (sprite.floor ?? 0);
      if (pass === 2) {
        const near = Math.max(0.25, 1 - (sprite.floor ?? 0) / (160 * k * 2));
        gl.uniform4f(shader.at("uTint"), 0.01, 0.015, 0.04, 1);
        quad(3, sprite.x - 46 * k, floor - 9 * k, 92 * k, 20 * k, 0.62 * near);
        continue;
      }
      const left = sprite.x + (sprite.flip ? -(ox + w) : ox) * k;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, skin[1]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skin[0]);
      gl.uniform2f(shader.at("uSide"), sprite.flip ? right : 1 - right, sprite.flip ? 1 - right : right);
      gl.uniform1f(shader.at("uGlow"), sprite.glow * light.night);
      const [u0, u1] = sprite.flip ? [u + w, u] : [u, u + w];
      if (pass === 1) {
        // Their reflection in the deck.
        gl.uniform4f(shader.at("uUv"), u0 / sheet.w, v / sheet.h, u1 / sheet.w, (v + h) / sheet.h);
        gl.uniform4f(shader.at("uBox"), left, floor + ((sprite.floor ?? 0) - oy * k) * 0.62, w * k, -h * k * 0.62);
        gl.uniform1f(shader.at("uKind"), 1);
        gl.uniform1f(shader.at("uAlpha"), dark ? 0.3 : 0.2);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else {
        gl.uniform4f(shader.at("uUv"), u0 / sheet.w, v / sheet.h, u1 / sheet.w, (v + h) / sheet.h);
        quad(0, left, sprite.y + oy * k, w * k, h * k, 1);
      }
    }
    gl.uniform4f(shader.at("uTint"), dark ? 0.5 : 0.95, dark ? 0.62 : 0.97, 1, 1);
    for (const puff of view.puffs) quad(3, puff.x - puff.r, puff.y - puff.r, puff.r * 2, puff.r * 2, puff.a);
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
