/* AAE — rendu WebGL2 : couches maillées → silhouette assemblée → CONTOUR GLOBAL régénéré.
 * Le contour cuit des sprites est retiré à la préparation ; ici il est recalculé sur la silhouette
 * finale (distance euclidienne exacte, 2 passes séparables) : aucun contour interne, aucune double ligne.
 * Bandes (en px de l'image maîtresse) : liseré violet clair intérieur, trait noir, halo violet externe.
 */
const VS_MESH = `#version 300 es
in vec2 aPos; in vec2 aUv; uniform vec4 uView; out vec2 vUv;
void main(){ vec2 p=(aPos-uView.xy)/uView.zw; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.); vUv=aUv; }`;
const FS_MESH = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform float uTint; out vec4 o;
void main(){ vec4 c=texture(uTex,vUv); o=vec4(c.rgb*uTint,c.a); }`;
const VS_QUAD = `#version 300 es
in vec2 aPos; out vec2 vUv; void main(){ vUv=aPos*.5+.5; gl_Position=vec4(aPos,0.,1.); }`;
const FS_H = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uCol; uniform vec2 uPx; uniform int uR; out vec4 o;
void main(){ float best=255.; for(int i=-32;i<=32;i++){ if(abs(i)>uR) continue; float a=texture(uCol,vUv+vec2(float(i)*uPx.x,0.)).a; if(a>.5) best=min(best,abs(float(i))); } o=vec4(best/255.,0.,0.,1.); }`;
const FS_COMP = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uCol; uniform sampler2D uDist; uniform vec2 uPx; uniform int uR; uniform float uK;
uniform vec3 uBg; uniform float uOutline; uniform vec4 uShadow; uniform float uShA; uniform vec4 uView; uniform vec2 uSize;
uniform vec3 uRim; uniform vec3 uInk; uniform vec3 uGlow; uniform float uGlowW; uniform float uGlowA; out vec4 o;
void main(){
  vec4 c=texture(uCol,vUv); vec3 col=uBg;
  vec2 wp=uView.xy+vec2(vUv.x,1.-vUv.y)*uView.zw;   // position monde (px de l'image maîtresse)
  vec2 e=(wp-uShadow.xy)/uShadow.zw; float sh=uShA*smoothstep(1.,.2,length(e)); col=mix(col,col*.55,sh);
  if(uOutline>.5){
    float d=255.; for(int j=-32;j<=32;j++){ if(abs(j)>uR) continue; float dx=texture(uDist,vUv+vec2(0.,float(j)*uPx.y)).r*255.; if(dx<200.) d=min(d,length(vec2(dx,float(j)))); }
    d/=uK;  // en px monde
    float rim=1.-smoothstep(1.0,1.8,d), ink=smoothstep(1.0,1.6,d)*(1.-smoothstep(2.9,3.6,d)), glow=smoothstep(2.9,3.5,d)*(1.-smoothstep(3.5,uGlowW,d));
    col=mix(col,uGlow,glow*uGlowA); col=mix(col,uInk,ink); col=mix(col,uRim,rim);
  }
  o=vec4(c.rgb+col*(1.-c.a),1.);
}`;

export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 indisponible");
    this.gl = gl; this.cv = canvas;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.pMesh = pr(VS_MESH, FS_MESH); this.pH = pr(VS_QUAD, FS_H); this.pC = pr(VS_QUAD, FS_COMP);
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.tex = {}; this.fbo = null;
    this.opts = { outline: true, bg: [1, 1, 1], rim: [0.96, 0.76, 1.0], ink: [0.03, 0.0, 0.06], glow: [0.86, 0.5, 1.0], glowW: 13, glowA: 0.9 };
  }
  texture(name, img) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex[name] = t;
  }
  setCharacter(ch) {
    const gl = this.gl; this.ch = ch; this.mb = new Map();
    for (const m of Object.values(ch.meshes)) {
      const pos = gl.createBuffer(), uv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, uv); gl.bufferData(gl.ARRAY_BUFFER, m.uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, pos); gl.bufferData(gl.ARRAY_BUFFER, m.out.byteLength, gl.DYNAMIC_DRAW); this.mb.set(m, { pos, uv });
    }
    for (const l of ch.layers) { l.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, l.idx, gl.STATIC_DRAW); l.n = l.idx.length; }
  }
  target(w, h) {
    const gl = this.gl; if (this.fbo && this.fw === w && this.fh === h) return;
    const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
    this.fbo = mk(); this.fd = mk(); this.fw = w; this.fh = h;
  }
  /* view = [x0, y0, w, h] en px monde ; shadow = [cx, cy, rx, ry, a] */
  draw(view, shadow) {
    const gl = this.gl, W = this.cv.width, H = this.cv.height, O = this.opts; this.target(W, H);
    const k = W / view[2], R = Math.min(32, Math.ceil(14 * k) + 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const P = this.pMesh; gl.useProgram(P.p); gl.uniform4f(P.u.uView, view[0], view[1], view[2], view[3]);
    const aP = gl.getAttribLocation(P.p, "aPos"), aU = gl.getAttribLocation(P.p, "aUv");
    for (const m of Object.values(this.ch.meshes)) { const b = this.mb.get(m); gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.out); }
    for (const l of this.ch.layers) {
      if (l.hidden) continue; const b = this.mb.get(l.mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.uv); gl.enableVertexAttribArray(aU); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[l.mesh.tex]); gl.uniform1i(P.u.uTex, 0); gl.uniform1f(P.u.uTint, l.tint);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l.ib); gl.drawElements(gl.TRIANGLES, l.n, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.BLEND);
    const quad = (p) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); const a = gl.getAttribLocation(p.p, "aPos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fd.f); gl.useProgram(this.pH.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo.t); gl.uniform1i(this.pH.u.uCol, 0); gl.uniform2f(this.pH.u.uPx, 1 / W, 1 / H); gl.uniform1i(this.pH.u.uR, R); quad(this.pH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); const C = this.pC; gl.useProgram(C.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo.t); gl.uniform1i(C.u.uCol, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fd.t); gl.uniform1i(C.u.uDist, 1);
    gl.uniform2f(C.u.uPx, 1 / W, 1 / H); gl.uniform1i(C.u.uR, R); gl.uniform1f(C.u.uK, k);
    gl.uniform3fv(C.u.uBg, O.bg); gl.uniform1f(C.u.uOutline, O.outline ? 1 : 0); gl.uniform3fv(C.u.uRim, O.rim); gl.uniform3fv(C.u.uInk, O.ink); gl.uniform3fv(C.u.uGlow, O.glow); gl.uniform1f(C.u.uGlowW, O.glowW); gl.uniform1f(C.u.uGlowA, O.glowA);
    gl.uniform4f(C.u.uView, view[0], view[1], view[2], view[3]);
    const s = shadow || [0, 0, 1, 1, 0]; gl.uniform4f(C.u.uShadow, s[0], s[1], s[2], s[3]); gl.uniform1f(C.u.uShA, s[4]);
    quad(C);
  }
}
