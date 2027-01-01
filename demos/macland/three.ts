import { Group, Mesh, MeshBasicMaterial, PerspectiveCamera, SRGBColorSpace, Color, BackSide, Matrix4, Vector3, type BufferGeometry, type Object3D, type Texture } from "three/src/Three.Core.js";
export { BackSide, CanvasTexture, CircleGeometry, Euler, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, StereoCamera, Vector2, Vector3 } from "three/src/Three.Core.js";

type Flat = Mesh<BufferGeometry, MeshBasicMaterial>;
const VERT = "#version 300 es\nin vec3 position;in vec2 uv;uniform mat4 m;out vec2 t;void main(){t=uv;gl_Position=m*vec4(position,1.);}";
const FRAG = "#version 300 es\nprecision highp float;in vec2 t;uniform sampler2D map;uniform bool has;uniform vec4 tint;out vec4 o;void main(){vec4 c=has?texture(map,t):vec4(1.);o=vec4(c.rgb*tint.rgb,c.a)*tint.a;}";
const shade = new Color(), at = new Vector3(), mat = new Matrix4();

/** Draws flat, unlit, see-through meshes back to front: what MACLand's shell is made of. Falls back to canvases tipped by CSS where there is no WebGL. */
export class WebGLRenderer {
  domElement: HTMLElement; capabilities = { getMaxAnisotropy: () => 8 };
  private gl: WebGL2RenderingContext | null; private dots = 1; private w = 1; private h = 1; private view = [0, 0, 1, 1]; private cut = false;
  private textures = new WeakMap<Texture, { tex: WebGLTexture; version: number }>(); private shapes = new WeakMap<BufferGeometry, { vao: WebGLVertexArrayObject; count: number }>();
  private spots: Record<string, WebGLUniformLocation | null> = {}; private last = ""; private css: { box: HTMLElement; seen: Map<Flat, HTMLCanvasElement> }[] = [];
  constructor(_: unknown) {
    const canvas = document.createElement("canvas"); this.gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" }); this.domElement = this.gl ? canvas : document.createElement("div");
    const { gl } = this; if (!gl) { this.domElement.className = "flat"; return; }
    const program = gl.createProgram()!; for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const part = gl.createShader(kind)!; gl.shaderSource(part, text); gl.compileShader(part); gl.attachShader(program, part); }
    gl.bindAttribLocation(program, 0, "position"); gl.bindAttribLocation(program, 1, "uv"); gl.linkProgram(program); gl.useProgram(program);
    for (const name of ["m", "map", "has", "tint"]) this.spots[name] = gl.getUniformLocation(program, name);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }
  setPixelRatio(dots: number) { this.dots = dots; }
  setSize(w: number, h: number) { this.w = w; this.h = h; this.last = ""; if (this.gl) { const canvas = this.domElement as HTMLCanvasElement; canvas.width = Math.round(w * this.dots); canvas.height = Math.round(h * this.dots); } this.view = [0, 0, w, h]; }
  setViewport(x: number, y: number, w: number, h: number) { this.view = [x, y, w, h]; }
  setScissor() { /* each eye keeps to its own viewport */ }
  setScissorTest(on: boolean) { this.cut = on; }
  private texture(map: Texture) {
    const gl = this.gl!; let one = this.textures.get(map);
    if (!one) { one = { tex: gl.createTexture()!, version: -1 }; this.textures.set(map, one); gl.bindTexture(gl.TEXTURE_2D, one.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    else gl.bindTexture(gl.TEXTURE_2D, one.tex);
    if (one.version !== map.version) { one.version = map.version; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map.image as HTMLCanvasElement); gl.generateMipmap(gl.TEXTURE_2D); }
  }
  private shape(geometry: BufferGeometry) {
    const gl = this.gl!; let one = this.shapes.get(geometry); if (one) return one;
    const vao = gl.createVertexArray()!, made: WebGLBuffer[] = []; gl.bindVertexArray(vao);
    for (const [spot, name, size] of [[0, "position", 3], [1, "uv", 2]] as const) { const buffer = gl.createBuffer()!; made.push(buffer); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, geometry.getAttribute(name).array as Float32Array, gl.STATIC_DRAW); gl.enableVertexAttribArray(spot); gl.vertexAttribPointer(spot, size, gl.FLOAT, false, 0, 0); }
    const index = gl.createBuffer()!; made.push(index); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geometry.index!.array), gl.STATIC_DRAW);
    one = { vao, count: geometry.index!.count }; this.shapes.set(geometry, one);
    geometry.addEventListener("dispose", () => { this.shapes.delete(geometry); gl.deleteVertexArray(vao); made.forEach((buffer) => gl.deleteBuffer(buffer)); });
    return one;
  }
  render(scene: Object3D, camera: PerspectiveCamera) {
    scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld();
    const all: { mesh: Flat; far: number }[] = []; let sum = `${this.view}`;
    const walk = (one: Object3D) => { if (!one.visible) return; const mesh = one as Flat; if (mesh.isMesh && mesh.material.opacity > 0.003) { all.push({ mesh, far: at.setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z }); } one.children.forEach(walk); };
    walk(scene); all.sort((a, b) => Number(a.mesh.material.transparent) - Number(b.mesh.material.transparent) || a.mesh.renderOrder - b.mesh.renderOrder || a.far - b.far);
    if (!this.cut) { // nothing moved: leave the picture as it is
      for (const { mesh } of all) { const e = mesh.matrixWorld.elements, { material } = mesh; sum += `|${mesh.geometry.id},${material.opacity.toFixed(3)},${material.map?.version},${material.color.r.toFixed(3)},${(e[0] * 3 + e[1] * 7 + e[2] * 11 + e[5] * 13 + e[9] * 17).toFixed(4)},${e[12].toFixed(4)},${e[13].toFixed(4)},${e[14].toFixed(4)}`; }
      const c = camera.matrixWorld.elements; sum += `/${camera.fov.toFixed(3)},${c[0].toFixed(5)},${c[2].toFixed(5)},${c[9].toFixed(5)},${c[4].toFixed(5)}`; if (sum === this.last) return; this.last = sum;
    } else this.last = "";
    const sees = mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), { gl } = this;
    if (!gl) { this.tip(all.map(({ mesh }) => mesh), sees); return; }
    const [x, y, w, h] = this.view.map((n) => Math.round(n * this.dots)); gl.viewport(x, y, w, h); if (!this.cut || !x) { gl.clearColor(0.02, 0.04, 0.11, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); const turned = new Matrix4();
    for (const { mesh } of all) {
      const { material } = mesh, { vao, count } = this.shape(mesh.geometry); gl.cullFace(material.side === BackSide ? gl.FRONT : gl.BACK); gl.uniform1i(this.spots.has, material.map ? 1 : 0); if (material.map) this.texture(material.map);
      material.color.getRGB(shade, SRGBColorSpace); gl.uniform4f(this.spots.tint, shade.r, shade.g, shade.b, material.transparent ? material.opacity : 1); gl.uniformMatrix4fv(this.spots.m, false, turned.multiplyMatrices(sees, mesh.matrixWorld).elements); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  /** Without WebGL. */
  private tip(meshes: Flat[], sees: Matrix4) {
    const [x, , w, h] = this.view, eye = x > 0 ? 1 : 0, set = (this.css[eye] ??= { box: this.domElement.appendChild(document.createElement("div")), seen: new Map() }); this.css.forEach((one, i) => { if (!this.cut && i) one.box.style.display = "none"; });
    Object.assign(set.box.style, { display: "", left: `${x}px`, top: "0", width: `${w}px`, height: `${h}px` }); const now = new Set<Flat>(), screen = new Matrix4().set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 0, 0, 0, 0, 0, 1);
    meshes.forEach((mesh, order) => {
      const { map } = mesh.material, size = (mesh.geometry as unknown as { parameters: Record<string, number> }).parameters; if (mesh.material.side === BackSide || (!map && !size.radius && !size.outerRadius)) return; now.add(mesh);
      let el = set.seen.get(mesh); if (!el) { el = document.createElement("canvas"); set.seen.set(mesh, el); set.box.append(el); }
      const wide = size.width ?? (size.radius ?? size.outerRadius) * 2, high = size.height ?? wide, key = map ? `${map.version}` : `${mesh.geometry.id}${mesh.material.color.getHex()}`;
      if (el.dataset.key !== key) { el.dataset.key = key; if (map) { const from = map.image as HTMLCanvasElement; el.width = from.width; el.height = from.height; el.getContext("2d")!.drawImage(from, 0, 0); } else { el.width = el.height = 96; const c = el.getContext("2d")!, out = 46; c.strokeStyle = c.fillStyle = mesh.material.color.getStyle(); c.beginPath(); if (size.radius) { c.arc(48, 48, out, 0, 7); c.fill(); } else { const inner = size.innerRadius / size.outerRadius * out; c.lineWidth = out - inner; c.arc(48, 48, (out + inner) / 2, -size.thetaStart, -(size.thetaStart + size.thetaLength), true); c.stroke(); } } }
      const fit = new Matrix4().set(wide / el.width, 0, 0, -wide / 2, 0, -high / el.height, 0, high / 2, 0, 0, 1, 0, 0, 0, 0, 1), e = screen.clone().multiply(sees).multiply(mesh.matrixWorld).multiply(fit).elements; e[10] = 1;
      Object.assign(el.style, { display: "", zIndex: String(order), opacity: String(mesh.material.opacity), transform: `matrix3d(${Array.from(e, (n) => n.toFixed(6)).join()})` });
    });
    for (const [mesh, el] of set.seen) if (!now.has(mesh)) el.style.display = "none";
  }
}
void Group;
