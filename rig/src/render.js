/* AAE — rendu WebGL2 : couches maillées → silhouette assemblée → CONTOUR GLOBAL régénéré.
 * Le contour cuit des sprites est retiré à la préparation ; ici il est recalculé sur la silhouette
 * finale (distance euclidienne exacte, 2 passes séparables) : aucun contour interne, aucune double ligne.
 * Bandes (en px de l'image maîtresse) : liseré violet clair intérieur, trait noir, halo violet externe.
 */
const VS_MESH = `#version 300 es
in vec2 aPos; in vec2 aUv; in vec2 aUv2; in vec2 aUv3; in float aMix; in float aMix3; uniform vec4 uView; out vec2 vUv; out vec2 vUv2; out vec2 vUv3; out float vMix; out float vMix3;
void main(){ vec2 p=(aPos-uView.xy)/uView.zw; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.); vUv=aUv; vUv2=aUv2; vUv3=aUv3; vMix=aMix; vMix3=aMix3; }`;
const FS_MESH = `#version 300 es
precision highp float; in vec2 vUv; in vec2 vUv2; in vec2 vUv3; in float vMix; in float vMix3; uniform sampler2D uTex; uniform sampler2D uTex2; uniform sampler2D uTex3; uniform sampler2D uStars; uniform float uMix; uniform float uMix3; uniform float uStar2; uniform float uStar3; uniform float uCut2; uniform float uCut3; uniform float uTint; out vec4 o;
// correctif « sprite » : même point de matière lu dans la ressource dessinée (uv2), fondu selon f(θ)·masque
// la couverture (alpha) reste celle du maillage : seule la COULEUR est reprise de la ressource, là où elle est couverte
// (sinon la peau devient translucide là où uv2 tombe hors de la silhouette dessinée)
float kof(vec4 d, float k){ return k*smoothstep(.5,.95,d.a); }
// séparation des étoiles : la ressource est lue SANS étoiles ; le champ d'étoiles de la texture de base (uStars, mêmes uv que la
// peau) est reposé par-dessus à hauteur de ce que le fondu lui a retiré → étoiles attachées à la peau, luminosité constante pendant la transition
void main(){ vec4 c=texture(uTex,vUv); float k=uMix*vMix, k3=uMix3*vMix3, s=0., cov=1.;
  // deux ressources : poids finaux k (1re) et k3 (2e), le reste pour la texture de base
  // « découpe » (uCut) : dans la région du correctif, la silhouette DESSINÉE fait foi ; la couverture du maillage est réduite là où
  // la ressource est vide (ex. renflement « en tube » du pli qui dépasse du coude dessiné), à proportion de l'influence
  if(k3>0.001){ vec4 d=texture(uTex3,vUv3); float kk=kof(d,min(1.,k3/max(1e-3,1.-k))); c.rgb=mix(c.rgb,d.rgb/max(d.a,1e-3)*c.a,kk); s=uStar3*kk; cov*=mix(1.,smoothstep(.25,.75,d.a),uCut3*k3); }
  if(k>0.001){ vec4 d=texture(uTex2,vUv2); float kk=kof(d,k); c.rgb=mix(c.rgb,d.rgb/max(d.a,1e-3)*c.a,kk); s=s*(1.-kk)+uStar2*kk; cov*=mix(1.,smoothstep(.25,.75,d.a),uCut2*k); }
  if(s>0.001){ vec4 e=texture(uStars,vUv); c.rgb=c.rgb*(1.-s*e.a)+s*e.rgb*c.a; }   // calque d'étoiles prémultiplié, posé par-dessus
  c*=cov;
  o=vec4(c.rgb*uTint,c.a); }`;
const VS_QUAD = `#version 300 es
in vec2 aPos; out vec2 vUv; void main(){ vUv=aPos*.5+.5; gl_Position=vec4(aPos,0.,1.); }`;
const FS_H = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uCol; uniform vec2 uPx; uniform int uR; out vec4 o;
void main(){ float best=63.; for(int i=-32;i<=32;i++){ if(abs(i)>uR) continue; float a=texture(uCol,vUv+vec2(float(i)*uPx.x,0.)).a; if(a>.02) best=min(best,max(0.,abs(float(i))+.5-a)); } o=vec4(best*4./255.,0.,0.,1.); }   // distance SOUS-PIXEL (couverture alpha) : contour anticrénelé`;
const FS_COMP = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uCol; uniform sampler2D uDist; uniform vec2 uPx; uniform int uR; uniform float uK;
uniform vec3 uBg; uniform float uOutline; uniform vec4 uShadow; uniform float uShA; uniform vec4 uView; uniform vec2 uSize;
uniform vec3 uRim; uniform vec3 uInk; uniform vec3 uGlow; uniform float uGlowW; uniform float uGlowA; uniform float uBaked; out vec4 o;
void main(){
  vec4 c=texture(uCol,vUv); vec3 col=uBg;
  vec2 wp=uView.xy+vec2(vUv.x,1.-vUv.y)*uView.zw;   // position monde (px de l'image maîtresse)
  vec2 e=(wp-uShadow.xy)/uShadow.zw; float sh=uShA*smoothstep(1.,.2,length(e)); col=mix(col,col*.55,sh);
  if(uOutline>.5){
    float d=255.; for(int j=-32;j<=32;j++){ if(abs(j)>uR) continue; float dx=texture(uDist,vUv+vec2(0.,float(j)*uPx.y)).r*255./4.; if(dx<62.) d=min(d,length(vec2(dx,float(j)))); }
    d/=uK;  // en px monde
    if(uBaked>.5){
      // trait et liseré CUITS dans les textures (P00) : on ne régénère que le halo extérieur, dégradé comme P00
      float glow=(1.-smoothstep(0.,uGlowW,d))*step(.01,d); col=mix(col,uGlow,glow*uGlowA*(1.-c.a));
    } else {
      float rim=1.-smoothstep(1.0,1.8,d), ink=smoothstep(1.0,1.6,d)*(1.-smoothstep(2.9,3.6,d)), glow=smoothstep(2.9,3.5,d)*(1.-smoothstep(3.5,uGlowW,d));
      col=mix(col,uGlow,glow*uGlowA); col=mix(col,uInk,ink); col=mix(col,uRim,rim);
    }
  }
  o=vec4(c.rgb+col*(1.-c.a),1.);
}`;

export class Renderer {
  /* Cycle de vie (audit 15/12) : toutes les ressources GPU sont suivies et libérées (dispose, redimensionnement) ;
   * la perte du contexte WebGL (fréquente sur mobile : mise en veille, onglet en arrière-plan) est gérée :
   * pendant la perte, draw() ne fait rien ; à la restauration, programmes, textures et tampons sont recréés
   * à partir des sources gardées en mémoire CPU (images, maillages). */
  constructor(canvas) {
    this.cv = canvas; this.texSrc = {}; this.chars = []; this.lost = false; this.stats = { contextLost: 0, contextRestored: 0, fboRecreated: 0 };
    this.opts = { outline: true, bg: [1, 1, 1], rim: [0.96, 0.76, 1.0], ink: [0.03, 0.0, 0.06], glow: [0.86, 0.5, 1.0], glowW: 13, glowA: 0.9, baked: true, bakedGlow: [0.97, 0.55, 1.0], bakedGlowW: 7.5, bakedGlowA: 0.95 };
    this._onLost = (e) => { e.preventDefault(); this.lost = true; this.stats.contextLost++; this.gpuPending = []; };
    this._onRestored = () => { this.lost = false; this.stats.contextRestored++; this.init(); for (const [n, img] of Object.entries(this.texSrc)) this.texture(n, img); for (const c of this.chars) this.upload(c); if (this.onRestored) this.onRestored(); };
    canvas.addEventListener("webglcontextlost", this._onLost); canvas.addEventListener("webglcontextrestored", this._onRestored);
    this.init();
  }
  init() {
    const gl = this.cv.getContext("webgl2", { antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 indisponible");
    this.gl = gl; this.tex = {}; this.fbo = null; this.fd = null; this.fw = this.fh = 0;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = (v, f) => { const p = gl.createProgram(), vs = sh(gl.VERTEX_SHADER, v), fs = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.deleteShader(vs); gl.deleteShader(fs); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.pMesh = pr(VS_MESH, FS_MESH); this.pH = pr(VS_QUAD, FS_H); this.pC = pr(VS_QUAD, FS_COMP);
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    // temps GPU réel si l'extension existe (souvent absente sur mobile : on l'indique alors comme « non mesurable »)
    this.tq = gl.getExtension("EXT_disjoint_timer_query_webgl2"); this.gpuPending = []; this.gpuMs = null;
  }
  texture(name, img) {   // textures PARTAGÉES par nom entre tous les personnages
    const gl = this.gl; if (this.tex[name]) gl.deleteTexture(this.tex[name]);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex[name] = t; this.texSrc[name] = img;
  }
  /* Personnages : chacun a son rig, sa peau et ses tampons ; les textures sont partagées. */
  addCharacter(ch, offset = [0, 0]) { const c = { ch, off: offset, mb: new Map(), ib: new Map() }; this.upload(c); this.chars.push(c); return c; }
  setCharacter(ch) { for (const c of this.chars) this.freeChar(c); this.chars = []; return this.addCharacter(ch); }
  removeCharacter(c) { this.freeChar(c); this.chars = this.chars.filter((x) => x !== c); }
  upload(c) {
    const gl = this.gl; c.mb = new Map(); c.ib = new Map();
    for (const m of [...Object.values(c.ch.meshes), ...(c.ch.equipMeshes || [])]) {
      const pos = gl.createBuffer(), uv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, uv); gl.bufferData(gl.ARRAY_BUFFER, m.uv, gl.STATIC_DRAW);
      const sp = (m.sprites || []).map((q) => { const u = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, u); gl.bufferData(gl.ARRAY_BUFFER, q.uv, gl.STATIC_DRAW); const k = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, k); gl.bufferData(gl.ARRAY_BUFFER, q.mask, gl.STATIC_DRAW); return { uv: u, mask: k, q }; });
      gl.bindBuffer(gl.ARRAY_BUFFER, pos); gl.bufferData(gl.ARRAY_BUFFER, m.out.byteLength, gl.DYNAMIC_DRAW); c.mb.set(m, { pos, uv, sp });
    }
    for (const l of (c.ch.drawLayers || c.ch.layers)) { const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, l.idx, gl.STATIC_DRAW); c.ib.set(l, { ib, n: l.idx.length }); }
  }
  freeChar(c) { const gl = this.gl; if (this.lost) return; for (const b of c.mb.values()) { gl.deleteBuffer(b.pos); gl.deleteBuffer(b.uv); for (const q of b.sp || []) { gl.deleteBuffer(q.uv); gl.deleteBuffer(q.mask); } } for (const b of c.ib.values()) gl.deleteBuffer(b.ib); c.mb.clear(); c.ib.clear(); }
  freeTargets() { const gl = this.gl; for (const o of [this.fbo, this.fd]) if (o) { gl.deleteFramebuffer(o.f); gl.deleteTexture(o.t); } this.fbo = this.fd = null; }
  target(w, h) {
    const gl = this.gl; if (this.fbo && this.fw === w && this.fh === h) return;
    this.freeTargets(); this.stats.fboRecreated++;   // on LIBÈRE les anciennes cibles avant d'en créer de nouvelles
    const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
    this.fbo = mk(); this.fd = mk(); this.fw = w; this.fh = h;
  }
  /* estimation de la mémoire GPU tenue par le moteur (textures + cibles + tampons), en octets */
  gpuBytes() {
    let b = 0; for (const img of Object.values(this.texSrc)) b += img.width * img.height * 4 * 4 / 3;
    b += 2 * this.fw * this.fh * 4; for (const c of this.chars) for (const m of Object.values(c.ch.meshes)) b += m.out.byteLength + m.uv.byteLength; for (const c of this.chars) for (const x of c.ib.values()) b += x.n * 4;
    return Math.round(b);
  }
  dispose() {
    this.cv.removeEventListener("webglcontextlost", this._onLost); this.cv.removeEventListener("webglcontextrestored", this._onRestored);
    if (this.lost) return; const gl = this.gl;
    for (const c of this.chars) this.freeChar(c); this.chars = []; for (const t of Object.values(this.tex)) gl.deleteTexture(t); this.tex = {}; this.texSrc = {};
    this.freeTargets(); gl.deleteBuffer(this.quad); for (const P of [this.pMesh, this.pH, this.pC]) gl.deleteProgram(P.p);
  }
  pollGpu() {
    const gl = this.gl; if (!this.tq) return;
    if (gl.getParameter(this.tq.GPU_DISJOINT_EXT)) { for (const q of this.gpuPending) gl.deleteQuery(q); this.gpuPending = []; return; }
    while (this.gpuPending.length && gl.getQueryParameter(this.gpuPending[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.gpuPending.shift(); this.gpuMs = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); }
  }
  /* view = [x0, y0, w, h] en px monde ; shadow = [cx, cy, rx, ry, a] */
  draw(view, shadow, instances = [[0, 0]]) {
    if (this.lost || this.gl.isContextLost()) return false;
    let q = null; if (this.tq) { this.pollGpu(); if (this.gpuPending.length < 4) { q = this.gl.createQuery(); this.gl.beginQuery(this.tq.TIME_ELAPSED_EXT, q); } }
    const gl = this.gl, W = this.cv.width, H = this.cv.height, O = this.opts; this.target(W, H);
    const k = W / view[2], R = Math.min(32, Math.ceil(14 * k) + 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const P = this.pMesh; gl.useProgram(P.p); gl.uniform4f(P.u.uView, view[0], view[1], view[2], view[3]);
    const aP = gl.getAttribLocation(P.p, "aPos"), aU = gl.getAttribLocation(P.p, "aUv"), aU2 = gl.getAttribLocation(P.p, "aUv2"), aM = gl.getAttribLocation(P.p, "aMix"), aU3 = gl.getAttribLocation(P.p, "aUv3"), aM3 = gl.getAttribLocation(P.p, "aMix3");
    for (const c of this.chars) for (const m of [...Object.values(c.ch.meshes), ...(c.ch.equipMeshes || [])]) { const b = c.mb.get(m); gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.out); }
    // instances = copies décalées (même pose) ; chars = personnages indépendants (rig et pose propres)
    for (const c of this.chars) for (const [ox, oy] of instances) { gl.uniform4f(P.u.uView, view[0] - ox - c.off[0], view[1] - oy - c.off[1], view[2], view[3]);
    for (const l of (c.ch.drawLayers || c.ch.layers)) {
      if (l.hidden) continue; const b = c.mb.get(l.mesh), ib = c.ib.get(l);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.uv); gl.enableVertexAttribArray(aU); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[l.tex] || this.tex[l.mesh.tex]); gl.uniform1i(P.u.uTex, 0); gl.uniform1f(P.u.uTint, l.tint);
      // correctifs « sprite » : au plus 2 ressources actives pour cette couche (les plus influentes)
      const act = (l.equip ? [] : b.sp || []).filter((q) => q.q.mix > 0 && this.tex[q.q.tex] && (!q.q.layers || q.q.layers.includes(l.name))).sort((x, y) => y.q.mix - x.q.mix);
      let stars = null; const bindS = (q, aU, aK, unit, uT, uK, uS, uC) => { gl.uniform1f(uC, q && q.q.cut ? 1 : 0); gl.uniform1f(uS, q && q.q.stars && this.tex[q.q.stars] ? 1 : 0); if (q && q.q.stars && this.tex[q.q.stars]) stars = q.q.stars; if (q) { gl.bindBuffer(gl.ARRAY_BUFFER, q.uv); gl.enableVertexAttribArray(aU); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, q.mask); gl.enableVertexAttribArray(aK); gl.vertexAttribPointer(aK, 1, gl.FLOAT, false, 0, 0); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.tex[q.q.tex]); gl.uniform1i(uT, unit); gl.uniform1f(uK, q.q.mix); }
        else { if (aU >= 0) { gl.disableVertexAttribArray(aU); gl.vertexAttrib2f(aU, 0, 0); } if (aK >= 0) { gl.disableVertexAttribArray(aK); gl.vertexAttrib1f(aK, 0); } gl.uniform1f(uK, 0); } };
      bindS(act[0], aU2, aM, 1, P.u.uTex2, P.u.uMix, P.u.uStar2, P.u.uCut2); bindS(act[1], aU3, aM3, 2, P.u.uTex3, P.u.uMix3, P.u.uStar3, P.u.uCut3);
      if (stars) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex[stars]); gl.uniform1i(P.u.uStars, 3); } gl.activeTexture(gl.TEXTURE0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib.ib); gl.drawElements(gl.TRIANGLES, ib.n, gl.UNSIGNED_INT, 0);
    } }
    gl.disable(gl.BLEND);
    const quad = (p) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); const a = gl.getAttribLocation(p.p, "aPos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fd.f); gl.useProgram(this.pH.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo.t); gl.uniform1i(this.pH.u.uCol, 0); gl.uniform2f(this.pH.u.uPx, 1 / W, 1 / H); gl.uniform1i(this.pH.u.uR, R); quad(this.pH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); const C = this.pC; gl.useProgram(C.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo.t); gl.uniform1i(C.u.uCol, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fd.t); gl.uniform1i(C.u.uDist, 1);
    gl.uniform2f(C.u.uPx, 1 / W, 1 / H); gl.uniform1i(C.u.uR, R); gl.uniform1f(C.u.uK, k);
    gl.uniform3fv(C.u.uBg, O.bg); gl.uniform1f(C.u.uOutline, O.outline ? 1 : 0); gl.uniform3fv(C.u.uRim, O.rim); gl.uniform3fv(C.u.uInk, O.ink); gl.uniform3fv(C.u.uGlow, O.baked ? O.bakedGlow : O.glow); gl.uniform1f(C.u.uGlowW, O.baked ? O.bakedGlowW : O.glowW); gl.uniform1f(C.u.uGlowA, O.baked ? O.bakedGlowA : O.glowA); gl.uniform1f(C.u.uBaked, O.baked ? 1 : 0);
    gl.uniform4f(C.u.uView, view[0], view[1], view[2], view[3]);
    const s = shadow || [0, 0, 1, 1, 0]; gl.uniform4f(C.u.uShadow, s[0], s[1], s[2], s[3]); gl.uniform1f(C.u.uShA, s[4]);
    quad(C);
    if (q) { gl.endQuery(this.tq.TIME_ELAPSED_EXT); this.gpuPending.push(q); }
    return true;
  }
}
