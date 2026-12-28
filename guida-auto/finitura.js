// L'ultima mano di pittura, uguale per tutti i giochi: ombre negli angoli, bagliori, colori da cinema, effetto velocità.
// La scena si disegna prima su una tela con tutta la luce vera (anche più forte del bianco), poi si rifinisce e si mostra.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const VERTICE = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const passata = (fragmentShader, uniforms, altro = {}) => new THREE.ShaderMaterial({ vertexShader: VERTICE, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...altro });

// la curva dei colori di three.js (ACES) e la sua inversa: serve perché la foschia arrivi sullo schermo proprio del colore scelto
const dentro = [[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]], fuori = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]];
const per = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const curva = (v, forza) => per(fuori, per(dentro, v.map(x => x * forza / 0.6)).map(x => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081)));
function inversa(colore, forza) {
  const voglio = colore.toArray().map(x => Math.min(0.93, Math.max(0.002, x))); let v = [...voglio];
  for (let i = 0; i < 40; i++) { const f = curva(v, forza); v = v.map((x, k) => Math.min(9, x * Math.pow(voglio[k] / Math.max(0.0005, f[k]), 0.8))); }
  return v;
}

export function creaFinitura(disegno, comuni) {
  const capace = disegno.extensions.has("EXT_color_buffer_float") || disegno.extensions.has("EXT_color_buffer_half_float");
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), palco = new THREE.Scene(), occhio = new THREE.Camera(); quadro.frustumCulled = false; palco.add(quadro);
  let livello = 0, tela = null, ombra = null, scala = [], L = 0, A = 0;
  const px = { value: new THREE.Vector2() }, foto = { value: null }, fondo = { value: null };
  // ---------- ombre negli angoli: dove le cose si toccano arriva meno luce ----------
  const mOmbra = passata(`
    uniform sampler2D fondo; uniform mat4 proietta, sproietta; uniform vec2 px; uniform float raggio, lontano; varying vec2 vUv;
    vec3 posto(vec2 u) { vec4 p = sproietta * vec4(vec3(u, texture2D(fondo, u).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main() {
      float z = texture2D(fondo, vUv).r; vec3 P = posto(vUv);
      if (z > 0.99999 || -P.z > lontano) { gl_FragColor = vec4(1.0); return; }
      vec3 a = posto(vUv + vec2(px.x, 0.0)) - P, b = P - posto(vUv - vec2(px.x, 0.0)), c = posto(vUv + vec2(0.0, px.y)) - P, d = P - posto(vUv - vec2(0.0, px.y));
      vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float giro = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, largo = min(0.16, raggio * proietta[1][1] * 0.5 / -P.z), buio = 0.0;
      for (int i = 0; i < 12; i++) {
        float t = (float(i) + 0.5) / 12.0, g = giro + float(i) * 2.39996; vec3 Q = posto(vUv + vec2(cos(g) * px.x / px.y, sin(g)) * largo * t) - P; float q = dot(Q, Q);
        buio += max(0.0, dot(Q, N) - 0.02 * raggio + P.z * 0.0012) / (q / raggio + 0.04 * raggio) * smoothstep(raggio * raggio * 1.6, 0.0, q);
      }
      gl_FragColor = vec4(mix(pow(clamp(1.0 - buio / 12.0 * 1.5, 0.0, 1.0), 1.3), 1.0, smoothstep(lontano * 0.4, lontano, -P.z)));
    }`, { fondo, proietta: { value: new THREE.Matrix4() }, sproietta: { value: new THREE.Matrix4() }, px, raggio: { value: 1 }, lontano: { value: 120 } });
  const mSfuma = passata("uniform sampler2D foto; uniform vec2 px; varying vec2 vUv; void main() { float s = 0.0; for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) s += texture2D(foto, vUv + (vec2(float(x), float(y)) - 0.5) * px).r; gl_FragColor = vec4(s / 16.0); }", { foto, px });
  // ---------- bagliori: quello che è più luminoso del bianco si allarga attorno ----------
  const TREDICI = "vec3 giu(vec2 u) { return (texture2D(foto, u).rgb * 4.0 + texture2D(foto, u + px * vec2(-1.0, -1.0)).rgb + texture2D(foto, u + px * vec2(1.0, -1.0)).rgb + texture2D(foto, u + px * vec2(-1.0, 1.0)).rgb + texture2D(foto, u + px).rgb) / 8.0; }";
  const mPrendi = passata(`uniform sampler2D foto; uniform vec2 px; uniform float soglia; varying vec2 vUv; ${TREDICI} void main() { vec3 c = min(giu(vUv), vec3(12.0)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(0.0, l - soglia) / max(l, 0.001), 1.0); }`, { foto, px, soglia: { value: 1.5 } });
  const mGiu = passata(`uniform sampler2D foto; uniform vec2 px; varying vec2 vUv; ${TREDICI} void main() { gl_FragColor = vec4(giu(vUv), 1.0); }`, { foto, px });
  const mSu = passata(`uniform sampler2D foto; uniform vec2 px; varying vec2 vUv; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; s += texture2D(foto, vUv + vec2(cos(a), sin(a)) * px * 1.4).rgb; } gl_FragColor = vec4(s / 8.0 * 0.85, 1.0); }`, { foto, px }, { blending: THREE.AdditiveBlending, transparent: true });
  // ---------- tutto insieme ----------
  const mFine = passata(`
    uniform sampler2D foto, ombra, bagliore; uniform float conOmbra, forzaBagliore, spinta, tempo, contrasto, chiarore; uniform vec2 px; varying vec2 vUv;
    #include <common>
    void main() {
      vec2 dal = vUv - vec2(0.5, 0.52); float bordo = smoothstep(0.16, 0.75, length(dal * vec2(1.0, 0.85)));
      vec3 c = texture2D(foto, vUv).rgb;
      if (spinta > 0.01 && bordo > 0.01) { float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5); for (int i = 1; i < 8; i++) c += texture2D(foto, vUv - dal * bordo * spinta * 0.11 * (float(i) + n - 0.5) / 7.0).rgb; c /= 8.0; }      // velocità: i bordi scorrono via
      c = min(c, vec3(30.0));
      if (conOmbra > 0.5) c *= mix(vec3(0.24, 0.26, 0.32), vec3(1.0), texture2D(ombra, vUv).r);
      c += texture2D(bagliore, vUv).rgb * forzaBagliore;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 o = pow(gl_FragColor.rgb, vec3(chiarore)); float l = dot(o, vec3(0.3, 0.59, 0.11));
      o = mix(vec3(l), o, 1.13 + 0.10 * (1.0 - l));                                        // colori più pieni, soprattutto nelle ombre
      o = mix(o, o * o * (3.0 - 2.0 * o), contrasto);                                          // un po' più di contrasto
      o *= mix(vec3(0.965, 0.99, 1.05), vec3(1.03, 1.005, 0.965), smoothstep(0.15, 0.85, l));      // ombre fredde, luci calde
      o *= 1.0 - 0.20 * smoothstep(0.35, 1.0, length(dal) * 1.25);
      gl_FragColor.rgb = o + (fract(sin(dot(gl_FragCoord.xy + tempo, vec2(12.9898, 78.233))) * 43758.5) - 0.5) / 200.0;
    }`, { foto: { value: null }, ombra: { value: null }, bagliore: { value: null }, conOmbra: { value: 0 }, forzaBagliore: { value: 0.3 }, spinta: { value: 0 }, contrasto: { value: 0.2 }, chiarore: { value: 0.92 }, tempo: { value: 0 }, px }, { toneMapped: true });

  const misura = new THREE.Vector2(), HF = { type: THREE.HalfFloatType, depthBuffer: false };
  function prepara() {
    disegno.getDrawingBufferSize(misura); if (tela && misura.x === L && misura.y === A) return;
    libera(); L = misura.x; A = misura.y;
    tela = new THREE.WebGLRenderTarget(L, A, { type: THREE.HalfFloatType, samples: livello > 1 ? 4 : 2, depthTexture: new THREE.DepthTexture(L, A, THREE.UnsignedIntType) });
    if (livello > 1) ombra = [0, 1].map(() => new THREE.WebGLRenderTarget(L >> 1, A >> 1, { depthBuffer: false }));
    for (let i = 0, l = L >> (livello > 1 ? 1 : 2), a = A >> (livello > 1 ? 1 : 2); i < (livello > 1 ? 6 : 4) && a > 6; i++, l >>= 1, a >>= 1) scala.push(new THREE.WebGLRenderTarget(l, a, HF));
  }
  function libera() { tela?.depthTexture.dispose(); tela?.dispose(); ombra?.forEach(o => o.dispose()); scala.forEach(o => o.dispose()); tela = ombra = null; scala = []; }
  const passa = (m, verso, l, a) => { px.value.set(1 / l, 1 / a); quadro.material = m; disegno.setRenderTarget(verso); disegno.render(palco, occhio); };
  const nebbie = new Map(), prima = new THREE.Color(), primaComune = new THREE.Color();
  function schiarita(colore) { const k = colore.getHexString() + disegno.toneMappingExposure.toFixed(2); if (!nebbie.has(k)) { if (nebbie.size > 300) nebbie.clear(); nebbie.set(k, inversa(colore, disegno.toneMappingExposure)); } return nebbie.get(k); }

  return {
    // 0 = spenta (si disegna diretto), 1 = leggera (telefoni), 2 = completa
    imposta(n) { n = capace ? n : 0; if (n !== livello) { livello = n; libera(); } }, livello: () => livello,
    // sopra = una seconda scena da disegnare davanti a tutto (la cabina di pilotaggio)
    disegna(scena, camera, { sopra = null, raggio = 1.1, lontano = 130, spinta = 0, bagliore = 0.3, soglia = 1.5, contrasto = 0.2, chiarore = 0.92 } = {}) {
      const nette = disegno.autoClear;
      if (!livello) { disegno.setRenderTarget(null); disegno.clear(); disegno.render(scena, camera); if (sopra) { const o = disegno.shadowMap.needsUpdate; disegno.autoClear = false; disegno.clearDepth(); disegno.render(sopra.scena, sopra.camera); disegno.autoClear = nette; disegno.shadowMap.needsUpdate = o; } return; }
      prepara(); let vicina, lontana;
      const n = scena.fog?.color; if (n) { prima.copy(n); primaComune.copy(comuni.coloreNebbia.value); const v = schiarita(n); vicina = scena.fog.near; lontana = scena.fog.far; scena.fog.near *= 1.25; scena.fog.far *= 1.55; n.setRGB(...v); comuni.coloreNebbia.value.setRGB(...v); }
      comuni.lineare.value = 1;
      disegno.setRenderTarget(tela); disegno.autoClear = false; disegno.clear(); disegno.render(scena, camera);
      if (n) { scena.fog.near = vicina; scena.fog.far = lontana; n.copy(prima); comuni.coloreNebbia.value.copy(primaComune); }
      comuni.lineare.value = 0;
      if (sopra) { const o = disegno.shadowMap.needsUpdate; disegno.clearDepth(); disegno.render(sopra.scena, sopra.camera); disegno.shadowMap.needsUpdate = o; }
      const conteggio = { ...disegno.info.render }, vista = (sopra ?? { camera }).camera, ombre = disegno.shadowMap.needsUpdate; disegno.shadowMap.needsUpdate = false;
      if (ombra && raggio) {
        fondo.value = tela.depthTexture; mOmbra.uniforms.proietta.value.copy(vista.projectionMatrix); mOmbra.uniforms.sproietta.value.copy(vista.projectionMatrixInverse); mOmbra.uniforms.raggio.value = raggio; mOmbra.uniforms.lontano.value = lontano;
        passa(mOmbra, ombra[0], L >> 1, A >> 1); foto.value = ombra[0].texture; passa(mSfuma, ombra[1], L >> 1, A >> 1); mFine.uniforms.ombra.value = ombra[1].texture;
      }
      mPrendi.uniforms.soglia.value = soglia; foto.value = tela.texture; passa(mPrendi, scala[0], L, A);
      for (let i = 1; i < scala.length; i++) { foto.value = scala[i - 1].texture; passa(mGiu, scala[i], scala[i - 1].width, scala[i - 1].height); }
      for (let i = scala.length - 1; i > 0; i--) { foto.value = scala[i].texture; passa(mSu, scala[i - 1], scala[i].width, scala[i].height); }
      const u = mFine.uniforms; u.foto.value = tela.texture; u.bagliore.value = scala[0].texture; u.conOmbra.value = ombra && raggio ? 1 : 0; u.forzaBagliore.value = bagliore; u.spinta.value = spinta; u.contrasto.value = contrasto; u.chiarore.value = chiarore; u.tempo.value = performance.now() % 997;
      passa(mFine, null, L, A); disegno.autoClear = nette; disegno.shadowMap.needsUpdate = ombre && disegno.shadowMap.autoUpdate; Object.assign(disegno.info.render, conteggio);
    } };
}
