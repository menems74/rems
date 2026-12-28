// Il mare di nuvole di Emergenza Volo: da sopra è una distesa bianca e gonfia, da sotto un cielo a nuvole con larghi squarci.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { comuni } from "./trame.js?v=3";

export const NUBI = { sotto: 585, sopra: 800 };             // tra queste quote si è dentro la nuvola
const LATO = 6400;                                          // ogni quanti metri il disegno si ripete
// cupole tonde grandi, medie e piccole, una sopra l'altra come il cavolfiore. Rosso = altezza, verde = altezza sfumata
function creaOvatta(N) {
  let seme = 73; const sorte = () => (seme = (seme * 16807) % 2147483647) / 2147483647, h = new Float32Array(N * N), K = LATO / N, giro = v => ((v % N) + N) % N;
  for (const [quante, da, a, alta] of [[70, 420, 800, 0.42], [330, 170, 330, 0.4], [1500, 70, 140, 0.42], [N > 300 ? 4200 : 0, 34, 62, 0.4]]) for (let i = 0; i < quante; i++) {
    const x = sorte() * N, y = sorte() * N, r = (da + sorte() * (a - da)) / K, base = h[giro(Math.floor(y)) * N + giro(Math.floor(x))], R = Math.ceil(r);
    if (da < 400 && base < 60) continue;                   // le piccole crescono solo sopra le grandi
    for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) {
      const q = 1 - (u * u + v * v) / (r * r); if (q <= 0) continue;
      const k = giro(Math.floor(y) + v) * N + giro(Math.floor(x) + u), nuovo = (da < 400 ? base - r * K * alta * 0.45 : 0) + Math.sqrt(q) * r * K * alta, d = nuovo - h[k], m = 7;
      h[k] = d > m ? nuovo : d < -m ? h[k] : h[k] + (d + m) * (d + m) / (4 * m);      // unione morbida, senza spigoli
    }
  }
  const B = Math.round(110 / K), sfuma = (f, sx, sy) => { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let k = -B; k <= B; k++) s += f[giro(y + k * sy) * N + giro(x + k * sx)]; o[y * N + x] = s / (2 * B + 1); } return o; };
  const b = sfuma(sfuma(h, 1, 0), 0, 1), dati = new Uint16Array(N * N * 4), mezzo = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < N * N; i++) { dati[i * 4] = mezzo(h[i] / 400); dati[i * 4 + 1] = mezzo(b[i] / 400); dati[i * 4 + 3] = mezzo(1); }
  const t = new THREE.DataTexture(dati, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
const forma = `
  uniform sampler2D rumore, ovatta; uniform float tempo;
  vec2 gonfio(vec2 p) {                                      // altezza e altezza sfumata, da 0 a 1 circa
    p += tempo * vec2(5.0, 2.0);
    return texture2D(ovatta, p / ${LATO}.0).rg + (texture2D(rumore, p / 21000.0).r - 0.5) * 0.5;
  }`;

export function creaNubi(scena, leggero) {
  const giri = leggero ? 44 : 70, spicchi = leggero ? 72 : 120, v = [], indici = [];
  for (let j = 0; j <= giri; j++) { const r = j ? 40 * Math.pow(15200 / 40, (j - 1) / (giri - 1)) : 0; for (let i = 0; i <= spicchi; i++) { const a = i / spicchi * Math.PI * 2; v.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = giri - 1; j >= 0; j--) for (let i = 0; i < spicchi; i++) { const a = j * (spicchi + 1) + i, b = a + spicchi + 1; indici.push(a, a + 1, b, a + 1, b + 1, b); }      // dal più lontano al più vicino: si sovrappongono nel verso giusto
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(indici);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { rumore: comuni.rumore, ovatta: { value: creaOvatta(leggero ? 256 : 512) }, tempo: comuni.tempo, coloreNebbia: comuni.coloreNebbia, versoSole: comuni.versoSole, sopra: { value: 0 }, buio: { value: 0 }, occhio: { value: new THREE.Vector3() } },
    vertexShader: `${forma} varying vec3 vP; uniform float sopra;
      void main() { vec4 p = modelMatrix * vec4(position, 1.0); p.y += (gonfio(p.xz).x - 0.5) * mix(60.0, 215.0, sopra); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `${forma} varying vec3 vP; uniform vec3 coloreNebbia, versoSole, occhio; uniform float sopra, buio;
      #include <common>
      void main() {
        float d = distance(vP, occhio), e = 11.0 + d * 0.006, lontano = smoothstep(1500.0, 9000.0, d);
        vec2 q = gonfio(vP.xz), qx = gonfio(vP.xz + vec2(e, 0.0)), qz = gonfio(vP.xz + vec2(0.0, e));
        float h = mix(q.x, q.y, lontano);
        float densa = smoothstep(mix(0.62, 0.10, sopra), mix(0.80, 0.24, sopra), h) * smoothstep(30.0, 170.0, d);
        if (densa < 0.01) discard;
        vec3 n = normalize(vec3((h - mix(qx.x, qx.y, lontano)) * 330.0, e, (h - mix(qz.x, qz.y, lontano)) * 330.0));
        float luce = smoothstep(-0.25, 1.0, dot(n, versoSole)), aperto = clamp(0.72 + (q.x - q.y) * 2.6, 0.0, 1.0) * smoothstep(-0.1, 0.55, h);      // le conche sono più scure
        vec3 alto = mix(vec3(0.30, 0.41, 0.62), vec3(1.25, 1.17, 1.06), luce * (0.3 + 0.7 * aperto));
        vec3 basso = mix(vec3(1.25, 1.27, 1.3), vec3(0.72, 0.78, 0.88), smoothstep(0.65, 1.0, h));
        gl_FragColor = vec4(mix(basso, alto, sopra) * mix(vec3(1.0), vec3(0.16, 0.19, 0.24), buio), densa * mix(0.9, 0.985, sopra));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, coloreNebbia, smoothstep(5000.0, 15000.0, d) * 0.8);
      }`
  });
  const mare = new THREE.Mesh(g, m); mare.frustumCulled = false; mare.renderOrder = 6; scena.add(mare);
  // dentro la nuvola non si vede quasi niente: un bianco che va e viene
  const bianco = new THREE.Mesh(new THREE.SphereGeometry(20, 12, 8), new THREE.MeshBasicMaterial({ color: "#eef3f9", side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false })); bianco.renderOrder = 20; const chiaro = new THREE.Color("#eef3f9"), scuro = new THREE.Color("#4b545f"); bianco.frustumCulled = false; scena.add(bianco);
  return { aggiorna(o, tempo, buio = 0) {
    const centro = (NUBI.sotto + NUBI.sopra) / 2, mezzo = (NUBI.sopra - NUBI.sotto) / 2, k = Math.abs(o.y - centro) / mezzo;
    m.uniforms.buio.value = buio; m.uniforms.sopra.value = o.y > centro ? 1 : 0; m.uniforms.occhio.value.copy(o);
    mare.position.set(o.x, centro, o.z);
    const fitto = Math.min(1, Math.max(0, (1.25 - k) / 0.45));
    // nella tempesta si vola in mezzo a brandelli grigi, che però restano dietro all'aereo
    const strappi = buio * (0.5 + 0.26 * Math.sin(tempo * 0.9) + 0.16 * Math.sin(tempo * 2.3)), fuori = strappi > fitto;
    bianco.position.copy(o); bianco.scale.setScalar(fuori ? 7 : 1); bianco.material.depthTest = fuori; bianco.material.color.copy(chiaro).lerp(scuro, buio);
    bianco.material.opacity = Math.max(strappi, fitto * (0.95 + 0.05 * Math.sin(tempo * 2.3))); bianco.visible = bianco.material.opacity > 0.005;
  } };
}
