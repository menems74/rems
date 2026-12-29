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

export function creaFinitura(disegno, comuni, sole = null) {
  const capace = disegno.extensions.has("EXT_color_buffer_float") || disegno.extensions.has("EXT_color_buffer_half_float");
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), palco = new THREE.Scene(), occhio = new THREE.Camera(); quadro.frustumCulled = false; palco.add(quadro);
  let livello = 0, tela = null, ombra = null, specchi = null, aria = null, scala = [], L = 0, A = 0;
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
  // ---------- riflessi in tempo reale: dal pixel bagnato si segue il raggio riflesso finché incontra qualcosa già sullo schermo ----------
  // quanto riflette ogni pixel è scritto nella trasparenza della tela (1 = per niente): lo decidono asfalto e acqua in trame.js
  const mSpecchi = passata(`
    uniform sampler2D foto, fondo, rumore; uniform mat4 proietta, sproietta, mondo; uniform vec3 suGiu, coloreAlto, coloreBasso, versoSole; uniform float tempo; varying vec2 vUv;
    vec3 posto(vec2 u) { vec4 p = sproietta * vec4(vec3(u, texture2D(fondo, u).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    vec3 cieloVerso(vec3 r) { float h = max(r.y, 0.0), s = max(dot(r, versoSole), 0.0); return mix(coloreBasso, coloreAlto, pow(h, 0.52)) + vec3(1.0, 0.78, 0.5) * pow(s, 8.0) * 0.25; }
    void main() {
      float quanto = 1.0 - texture2D(foto, vUv).a; gl_FragColor = vec4(0.0);
      if (quanto < 0.02) return;
      vec3 P = posto(vUv), W = (mondo * vec4(P, 1.0)).xyz; vec2 o = (texture2D(rumore, W.xz * 0.11 + tempo * 0.02).rg - 0.5) * 0.030;
      vec3 N = normalize(suGiu + (viewMatrixVera(vec3(o.x, 0.0, o.y)))), R = reflect(normalize(P), N);
      float caso = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), t = 0.25 + caso * 0.25, passo = 0.35, prima = t; vec2 u; float preso = 0.0;
      for (int i = 0; i < 30; i++) {
        vec3 Q = P + R * t; vec4 q = proietta * vec4(Q, 1.0); if (q.w <= 0.0) break; u = q.xy / q.w * 0.5 + 0.5;
        if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break;
        float d = posto(u).z - Q.z;
        if (d > 0.0 && d < passo * 1.6 + 0.35) {
          float a = prima, b = t; for (int k = 0; k < 5; k++) { float m = (a + b) * 0.5; vec3 M = P + R * m; vec4 s = proietta * vec4(M, 1.0); vec2 w = s.xy / s.w * 0.5 + 0.5; if (posto(w).z > M.z) { b = m; u = w; } else a = m; }
          preso = 1.0; break; }
        prima = t; t += passo; passo *= 1.17;
      }
      vec2 b = smoothstep(vec2(0.0), vec2(0.10), u) * smoothstep(vec2(0.0), vec2(0.10), 1.0 - u); preso *= b.x * b.y * smoothstep(0.35, 0.05, max(0.0, R.z)) * smoothstep(75.0, 35.0, -P.z);
      if (preso > 0.0) gl_FragColor = vec4((min(texture2D(foto, u).rgb, vec3(4.0)) - cieloVerso(normalize(mat3(mondo) * R))) * quanto * preso, 1.0);
    }`.replace("void main() {", "vec3 viewMatrixVera(vec3 v) { return (vec4(v, 0.0) * mondo).xyz; }\n    void main() {"),
    { foto, fondo, rumore: comuni.rumore, tempo: comuni.tempo, coloreAlto: comuni.coloreAlto, coloreBasso: comuni.coloreBasso, versoSole: comuni.versoSole, proietta: mOmbra.uniforms.proietta, sproietta: mOmbra.uniforms.sproietta, mondo: { value: new THREE.Matrix4() }, suGiu: { value: new THREE.Vector3() } });
  // ---------- aria: si attraversa la foschia a piccoli passi, e in ogni punto si guarda se il sole ci arriva: così nascono i raggi ----------
  const mAria = passata(`
    #include <common>
    #include <packing>
    uniform sampler2D fondo, mappaOmbre, rumore; uniform mat4 sproietta, mondo, matriceOmbre; uniform vec3 versoSole; uniform float conSole, piano, tempo, alta; varying vec2 vUv;
    void main() {
      vec4 q = sproietta * vec4(vec3(vUv, texture2D(fondo, vUv).r) * 2.0 - 1.0, 1.0); vec3 A = mondo[3].xyz, D = (mondo * vec4(q.xyz / q.w, 1.0)).xyz - A; float d = length(D); D /= d; d = min(d, 170.0);
      float caso = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), luce = 0.0, fitta = 0.0, prima = 0.0; int passi = conSole > 0.5 ? 18 : 6; float n = float(passi);
      for (int i = 0; i < 18; i++) {
        if (i >= passi) break;
        float k = (float(i) + caso) / n, t = d * k * k * 0.6 + d * k * 0.4; vec3 p = A + D * t; float salto = t - prima; prima = t;
        float densa = exp(-max(p.y - piano, 0.0) / alta) * (0.55 + 0.9 * texture2D(rumore, p.xz / 95.0 + tempo * vec2(0.006, 0.003) + p.y * 0.01).r) * salto;
        fitta += densa * smoothstep(18.0, 110.0, t); float sole = 1.0;
        if (conSole > 0.5) { vec4 s = matriceOmbre * vec4(p, 1.0); s.xyz /= s.w; if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0) sole = step(s.z - 0.002, unpackRGBAToDepth(texture2D(mappaOmbre, s.xy))); }
        luce += densa * sole;
      }
      float c = max(dot(D, versoSole), 0.0);
      gl_FragColor = vec4(luce * (0.30 + 1.1 * pow(c, 3.0) + 1.8 * pow(c, 14.0)) / 100.0, 1.0 - exp(-fitta / 100.0), 0.0, 1.0);
    }`, { fondo, rumore: comuni.rumore, tempo: comuni.tempo, versoSole: comuni.versoSole, sproietta: mOmbra.uniforms.sproietta, mondo: mSpecchi.uniforms.mondo, mappaOmbre: { value: null }, matriceOmbre: { value: new THREE.Matrix4() }, conSole: { value: 0 }, piano: { value: 0 }, alta: { value: 9 } });
  const mVelo = passata("uniform sampler2D foto; uniform vec2 px; varying vec2 vUv; void main() { vec4 s = vec4(0.0); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) s += texture2D(foto, vUv + vec2(float(x), float(y)) * px); gl_FragColor = s / 25.0; }", { foto, px });
  // ---------- bagliori: quello che è più luminoso del bianco si allarga attorno ----------
  const TREDICI = "vec3 giu(vec2 u) { return (texture2D(foto, u).rgb * 4.0 + texture2D(foto, u + px * vec2(-1.0, -1.0)).rgb + texture2D(foto, u + px * vec2(1.0, -1.0)).rgb + texture2D(foto, u + px * vec2(-1.0, 1.0)).rgb + texture2D(foto, u + px).rgb) / 8.0; }";
  const mPrendi = passata(`uniform sampler2D foto; uniform vec2 px; uniform float soglia; varying vec2 vUv; ${TREDICI} void main() { vec3 c = min(giu(vUv), vec3(12.0)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(0.0, l - soglia) / max(l, 0.001), 1.0); }`, { foto, px, soglia: { value: 1.5 } });
  const mGiu = passata(`uniform sampler2D foto; uniform vec2 px; varying vec2 vUv; ${TREDICI} void main() { gl_FragColor = vec4(giu(vUv), 1.0); }`, { foto, px });
  const mSu = passata(`uniform sampler2D foto; uniform vec2 px; varying vec2 vUv; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; s += texture2D(foto, vUv + vec2(cos(a), sin(a)) * px * 1.4).rgb; } gl_FragColor = vec4(s / 8.0 * 0.85, 1.0); }`, { foto, px }, { blending: THREE.AdditiveBlending, transparent: true });
  // ---------- tutto insieme ----------
  const mFine = passata(`
    uniform sampler2D foto, ombra, bagliore, specchi, aria; uniform vec3 coloreAria; uniform float conSpecchi, forzaAria, forzaRaggi; uniform float conOmbra, forzaBagliore, spinta, tempo, contrasto, chiarore; uniform vec2 px; varying vec2 vUv;
    #include <common>
    void main() {
      vec2 dal = vUv - vec2(0.5, 0.52); float bordo = smoothstep(0.16, 0.75, length(dal * vec2(1.0, 0.85)));
      vec3 c = texture2D(foto, vUv).rgb;
      if (spinta > 0.01 && bordo > 0.01) { float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5); for (int i = 1; i < 8; i++) c += texture2D(foto, vUv - dal * bordo * spinta * 0.11 * (float(i) + n - 0.5) / 7.0).rgb; c /= 8.0; }      // velocità: i bordi scorrono via
      c = min(c, vec3(30.0));
      if (conOmbra > 0.5) c *= mix(vec3(0.24, 0.26, 0.32), vec3(1.0), texture2D(ombra, vUv).r);
      if (conSpecchi > 0.5) c = max(c + texture2D(specchi, vUv).rgb, vec3(0.0));
      if (forzaAria > 0.0) { vec2 a = texture2D(aria, vUv).rg; c = mix(c, coloreAria, min(0.5, a.y * forzaAria)) + vec3(1.0, 0.78, 0.46) * a.x * forzaRaggi; }
      c += texture2D(bagliore, vUv).rgb * forzaBagliore;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 o = pow(gl_FragColor.rgb, vec3(chiarore)); float l = dot(o, vec3(0.3, 0.59, 0.11));
      o = mix(vec3(l), o, 1.13 + 0.10 * (1.0 - l));                                        // colori più pieni, soprattutto nelle ombre
      o = mix(o, o * o * (3.0 - 2.0 * o), contrasto);                                          // un po' più di contrasto
      o *= mix(vec3(0.93, 0.995, 1.07), vec3(1.045, 1.005, 0.945), smoothstep(0.12, 0.8, l));      // ombre fredde, luci calde
      o *= 1.0 - 0.20 * smoothstep(0.35, 1.0, length(dal) * 1.25);
      gl_FragColor.rgb = o + (fract(sin(dot(gl_FragCoord.xy + tempo, vec2(12.9898, 78.233))) * 43758.5) - 0.5) / 200.0;
    }`, { foto: { value: null }, ombra: { value: null }, bagliore: { value: null }, specchi: { value: null }, aria: { value: null }, conSpecchi: { value: 0 }, forzaAria: { value: 0 }, forzaRaggi: { value: 0 }, coloreAria: { value: new THREE.Color() }, conOmbra: { value: 0 }, forzaBagliore: { value: 0.3 }, spinta: { value: 0 }, contrasto: { value: 0.2 }, chiarore: { value: 0.92 }, tempo: { value: 0 }, px }, { toneMapped: true });

  const misura = new THREE.Vector2(), HF = { type: THREE.HalfFloatType, depthBuffer: false };
  function prepara() {
    disegno.getDrawingBufferSize(misura); if (tela && misura.x === L && misura.y === A) return;
    libera(); L = misura.x; A = misura.y;
    tela = new THREE.WebGLRenderTarget(L, A, { type: THREE.HalfFloatType, samples: livello > 1 ? 4 : 2, depthTexture: new THREE.DepthTexture(L, A, THREE.UnsignedIntType) });
    if (livello > 1) ombra = [0, 1].map(() => new THREE.WebGLRenderTarget(L >> 1, A >> 1, { depthBuffer: false }));
    if (livello > 1) specchi = new THREE.WebGLRenderTarget(L >> 1, A >> 1, HF);
    aria = [0, 1].map(() => new THREE.WebGLRenderTarget(L >> 2, A >> 2, HF));
    for (let i = 0, l = L >> (livello > 1 ? 1 : 2), a = A >> (livello > 1 ? 1 : 2); i < (livello > 1 ? 6 : 4) && a > 6; i++, l >>= 1, a >>= 1) scala.push(new THREE.WebGLRenderTarget(l, a, HF));
  }
  function libera() { tela?.depthTexture.dispose(); tela?.dispose(); ombra?.forEach(o => o.dispose()); specchi?.dispose(); aria?.forEach(o => o.dispose()); specchi = aria = null; scala.forEach(o => o.dispose()); tela = ombra = null; scala = []; }
  const passa = (m, verso, l, a) => { px.value.set(1 / l, 1 / a); quadro.material = m; disegno.setRenderTarget(verso); disegno.render(palco, occhio); };
  const nebbie = new Map(), prima = new THREE.Color(), primaComune = new THREE.Color();
  function schiarita(colore) { const k = colore.getHexString() + disegno.toneMappingExposure.toFixed(2); if (!nebbie.has(k)) { if (nebbie.size > 300) nebbie.clear(); nebbie.set(k, inversa(colore, disegno.toneMappingExposure)); } return nebbie.get(k); }

  return {
    // 0 = spenta (si disegna diretto), 1 = leggera (telefoni), 2 = completa
    imposta(n) { n = capace ? n : 0; if (n !== livello) { livello = n; libera(); } }, livello: () => livello,
    // sopra = una seconda scena da disegnare davanti a tutto (la cabina di pilotaggio)
    disegna(scena, camera, { sopra = null, raggio = 1.1, lontano = 130, spinta = 0, bagliore = 0.3, soglia = 1.5, contrasto = 0.2, chiarore = 0.92, foschia = 0, raggi = 0, piano = 0, riflette = true } = {}) {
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
      const F = mFine.uniforms, S = mSpecchi.uniforms, Q = mAria.uniforms, bagna = !!specchi && riflette && !sopra, velata = foschia > 0 && !sopra;
      fondo.value = tela.depthTexture; mOmbra.uniforms.proietta.value.copy(vista.projectionMatrix); mOmbra.uniforms.sproietta.value.copy(vista.projectionMatrixInverse); S.mondo.value.copy(vista.matrixWorld); S.suGiu.value.set(0, 1, 0).transformDirection(vista.matrixWorldInverse);
      if (bagna) { foto.value = tela.texture; passa(mSpecchi, specchi, L >> 1, A >> 1); F.specchi.value = specchi.texture; }
      if (velata) {
        const ombre = livello > 1 && sole?.castShadow && sole.shadow.map; Q.conSole.value = ombre ? 1 : 0; if (ombre) { Q.mappaOmbre.value = sole.shadow.map.texture; Q.matriceOmbre.value.copy(sole.shadow.matrix); } Q.piano.value = piano;
        passa(mAria, aria[0], L >> 2, A >> 2); foto.value = aria[0].texture; passa(mVelo, aria[1], L >> 2, A >> 2); F.aria.value = aria[1].texture; if (n) F.coloreAria.value.setRGB(...schiarita(n));
      }
      F.conSpecchi.value = bagna ? 1 : 0; F.forzaAria.value = velata ? foschia : 0; F.forzaRaggi.value = raggi * (livello > 1 ? 1 : 0.5);
      mPrendi.uniforms.soglia.value = soglia; foto.value = tela.texture; passa(mPrendi, scala[0], L, A);
      for (let i = 1; i < scala.length; i++) { foto.value = scala[i - 1].texture; passa(mGiu, scala[i], scala[i - 1].width, scala[i - 1].height); }
      for (let i = scala.length - 1; i > 0; i--) { foto.value = scala[i].texture; passa(mSu, scala[i - 1], scala[i].width, scala[i].height); }
      const u = mFine.uniforms; u.foto.value = tela.texture; u.bagliore.value = scala[0].texture; u.conOmbra.value = ombra && raggio ? 1 : 0; u.forzaBagliore.value = bagliore; u.spinta.value = spinta; u.contrasto.value = contrasto; u.chiarore.value = chiarore; u.tempo.value = performance.now() % 997;
      passa(mFine, null, L, A); disegno.autoClear = nette; disegno.shadowMap.needsUpdate = ombre && disegno.shadowMap.autoUpdate; Object.assign(disegno.info.render, conteggio);
    } };
}
