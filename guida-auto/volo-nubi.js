// Il mare di nuvole di Emergenza Volo: da sopra è una distesa bianca e gonfia, da sotto un cielo a nuvole con larghi squarci.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { comuni } from "./trame.js?v=5";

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
    return texture2D(ovatta, p / ${LATO}.0).rg + (texture2D(rumore, p / 21000.0).r - 0.5) * 0.5;
  }`;

export function creaNubi(scena, leggero) {
  // griglie quadrate una dentro l'altra, sempre più larghe. Si spostano a scatti interi, così ogni punto resta fermo sul mondo come il terreno
  const N = leggero ? 48 : 64, BASE = leggero ? 60 : 40, v = [], celle = [], indici = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v.push(i - N / 2, 0, j - N / 2);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) celle.push([Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2), j * (N + 1) + i]);
  for (const [, a] of celle.sort((a, b) => b[0] - a[0])) { const b = a + N + 1; indici.push(a, b, a + 1, b, b + 1, a + 1); }      // dal più lontano al più vicino: si sovrappongono nel verso giusto
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(indici);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { rumore: comuni.rumore, ovatta: { value: creaOvatta(leggero ? 256 : 512) }, tempo: comuni.tempo, lineare: comuni.lineare, coloreNebbia: comuni.coloreNebbia, versoSole: comuni.versoSole, sopra: { value: 0 }, buio: { value: 0 }, occhio: { value: new THREE.Vector3() } },
    vertexShader: `${forma} varying vec3 vP; uniform float sopra, passo; uniform vec3 occhio, angolo;
      void main() {
        vec3 p = vec3(position.x * passo + angolo.x, angolo.y, position.z * passo + angolo.z);
        vec2 l = abs(p.xz - occhio.xz) / (passo * ${(N / 2).toFixed(1)}); float k = smoothstep(0.7, 0.9, max(l.x, l.y));
        p.xz -= fract(position.xz * 0.5) * 2.0 * passo * k;    // verso il bordo i punti si uniscono a quelli della griglia più larga: niente fessure
        vec2 h = gonfio(p.xz); p.y += (mix(h.x, h.y, smoothstep(1200.0, 5000.0, distance(p.xz, occhio.xz))) - 0.5) * mix(60.0, 215.0, sopra);
        vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${forma} varying vec3 vP; uniform vec3 coloreNebbia, versoSole, occhio; uniform float sopra, buio, lineare; uniform vec3 buco;
      #include <common>
      void main() {
        if (max(abs(vP.x - buco.x), abs(vP.z - buco.y)) < buco.z) discard;      // qui c'è già la griglia più fitta
        float d = distance(vP, occhio), e = 11.0 + d * 0.006, lontano = smoothstep(1500.0, 9000.0, d);
        vec2 q = gonfio(vP.xz), qx = gonfio(vP.xz + vec2(e, 0.0)), qz = gonfio(vP.xz + vec2(0.0, e));
        float h = mix(q.x, q.y, lontano);
        float densa = smoothstep(mix(0.62, 0.10, sopra), mix(0.80, 0.24, sopra), h) * smoothstep(30.0, 170.0, d);
        if (densa < 0.01) discard;
        vec3 n = normalize(vec3((h - mix(qx.x, qx.y, lontano)) * 430.0, e, (h - mix(qz.x, qz.y, lontano)) * 430.0));
        float luce = smoothstep(-0.25, 1.0, dot(n, versoSole)), aperto = clamp(0.72 + (q.x - q.y) * 2.6, 0.0, 1.0) * smoothstep(-0.1, 0.55, h);      // le conche sono più scure
        vec3 alto = mix(vec3(0.19, 0.27, 0.46), vec3(0.86, 0.80, 0.72), luce * (0.3 + 0.7 * aperto));
        vec3 basso = mix(vec3(1.25, 1.27, 1.3), vec3(0.72, 0.78, 0.88), smoothstep(0.65, 1.0, h));
        gl_FragColor = vec4(mix(basso, alto, sopra) * mix(vec3(1.0), vec3(0.16, 0.19, 0.24), buio), densa * mix(0.9, 0.985, sopra));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, coloreNebbia, pow(smoothstep(5000.0, 15000.0, d), 1.0 + lineare) * 0.75);
      }`
  });
  const livelli = Array.from({ length: 5 }, (_, i) => {
    const q = m.clone(); for (const k of Object.keys(m.uniforms)) q.uniforms[k] = m.uniforms[k];
    Object.assign(q.uniforms, { passo: { value: BASE * 2 ** i }, angolo: { value: new THREE.Vector3() }, buco: { value: new THREE.Vector3(0, 0, -1) } });
    const o = new THREE.Mesh(g, q); o.frustumCulled = false; o.renderOrder = 6 - i * 0.01; scena.add(o); return q.uniforms; });
  // dentro la nuvola non si vede quasi niente: un bianco che va e viene
  const bianco = new THREE.Mesh(new THREE.SphereGeometry(20, 12, 8), new THREE.MeshBasicMaterial({ color: "#eef3f9", side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false })); bianco.renderOrder = 20; const chiaro = new THREE.Color("#eef3f9"), scuro = new THREE.Color("#4b545f"); bianco.frustumCulled = false; scena.add(bianco);
  // raggi di sole che scendono dagli squarci: lame di luce, sempre di taglio verso chi guarda
  const S = comuni.versoSole.value, raggi = Array.from({ length: leggero ? 9 : 20 }, (_, i) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { forza: { value: 0 }, rumore: comuni.rumore, tempo: comuni.tempo, seme: { value: i * 0.137 } },
      vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D rumore; uniform float forza, tempo, seme; varying vec2 v; void main() { float x = abs(v.x - 0.5) * 2.0, righe = 0.45 + 0.9 * texture2D(rumore, vec2(v.x * 0.35 + seme, seme + tempo * 0.004)).r; gl_FragColor = vec4(vec3(1.0, 0.88, 0.66) * forza * (1.0 - x * x) * righe * smoothstep(0.0, 0.35, v.y) * smoothstep(1.0, 0.9, v.y), 1.0); }" }));
    o.matrixAutoUpdate = false; o.frustumCulled = false; o.renderOrder = 7; o.userData = { x: (i * 0.618 % 1) * 7000, z: (i * 0.377 % 1) * 7000, l: 190 + (i * 0.71 % 1) * 260 }; scena.add(o); return o; });
  const lato = new THREE.Vector3(), verso = new THREE.Vector3(), giro = (v, L) => ((v % L) + L * 1.5) % L - L / 2;
  return { aggiorna(o, tempo, buio = 0) {
    for (const r of raggi) {
      const u = r.userData, x = giro(u.x - o.x, 7000), z = giro(u.z - o.z, 7000), d = Math.hypot(x, z); r.visible = o.y < NUBI.sotto && buio < 0.2; if (!r.visible) continue;
      r.material.uniforms.forza.value = 0.42 * Math.min(1, Math.max(0, (d - 700) / 900)) * Math.min(1, Math.max(0, (3500 - d) / 900)) * Math.min(1, (NUBI.sotto - o.y) / 90);
      const lungo = 640 / S.y; verso.set(x, 0, z).normalize(); lato.crossVectors(S, verso).normalize().multiplyScalar(u.l); r.matrix.makeBasis(lato, verso.copy(S).multiplyScalar(lungo), new THREE.Vector3().crossVectors(lato, S).normalize()).setPosition(o.x + x + S.x * lungo / 2, 640 - 320, o.z + z + S.z * lungo / 2); r.matrixWorldNeedsUpdate = true;
    }
    const centro = (NUBI.sotto + NUBI.sopra) / 2, mezzo = (NUBI.sopra - NUBI.sotto) / 2, k = Math.abs(o.y - centro) / mezzo;
    m.uniforms.buio.value = buio; m.uniforms.sopra.value = o.y > centro ? 1 : 0; m.uniforms.occhio.value.copy(o);
    livelli.forEach((u, i) => { const d = u.passo.value * 2, x = Math.round(o.x / d) * d, z = Math.round(o.z / d) * d; u.angolo.value.set(x, centro, z); if (livelli[i + 1]) livelli[i + 1].buco.value.set(x, z, u.passo.value * N / 2 - 2); });
    const fitto = Math.min(1, Math.max(0, (1.25 - k) / 0.45));
    // nella tempesta si vola in mezzo a brandelli grigi, che però restano dietro all'aereo
    const strappi = buio * (0.5 + 0.26 * Math.sin(tempo * 0.9) + 0.16 * Math.sin(tempo * 2.3)), fuori = strappi > fitto;
    bianco.position.copy(o); bianco.scale.setScalar(fuori ? 7 : 1); bianco.material.depthTest = fuori; bianco.material.color.copy(chiaro).lerp(scuro, buio);
    bianco.material.opacity = Math.max(strappi, fitto * (0.95 + 0.05 * Math.sin(tempo * 2.3))); bianco.visible = bianco.material.opacity > 0.005;
  } };
}

// i batuffoli sono figurine sempre rivolte a chi guarda: senza questo, in curva si inclinerebbero insieme all'aereo
export function raddrizza(figure, camera) {
  const e = camera.matrixWorld.elements, giro = Math.atan2(e[1], e[5]);
  for (const o of figure) if (o.isSprite) { o.userData.giro ??= o.material.rotation; o.material.rotation = o.userData.giro - giro; }
}
