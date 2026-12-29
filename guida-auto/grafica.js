// La grafica comune ai due giochi: luce, ombre, cielo con nuvole, montagne lontane, aereo, uccelli, prati e qualità automatica.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { comuni, SOLE, STRATO, matMontagna, matFoglie } from "./trame.js?v=5";
import { fondi, impostaRiflessi } from "./modelli.js?v=5";
import { creaFinitura } from "./finitura.js?v=2";
import { creste } from "./creste.js?v=3";

const ammorbida = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const caso = (a, b) => a + Math.random() * (b - a);

// Dal più bello al più leggero: se il gioco rallenta si scende da soli di un gradino
const GRADINI = [
  { punti: 1.75, ombre: 2048, raggio: 80, ogni: 1, erba: 1, lontano: 1, finitura: 2 },
  { punti: 1.35, ombre: 2048, raggio: 70, ogni: 1, erba: 0.65, lontano: 0.9, finitura: 2 },
  { punti: 1.1, ombre: 1024, raggio: 55, ogni: 2, erba: 0.4, lontano: 0.75, finitura: 1 },
  { punti: 1.1, ombre: 1024, raggio: 55, ogni: 2, erba: 0.4, lontano: 0.75, finitura: 0 },
  { punti: 0.9, ombre: 1024, raggio: 45, ogni: 2, erba: 0.18, lontano: 0.62, finitura: 0 },
  { punti: 0.72, ombre: 0, raggio: 40, ogni: 3, erba: 0, lontano: 0.5, finitura: 0 }];
export const QUALITA = [["auto", "Automatica"], ["3", "Alta"], ["2", "Media"], ["1", "Bassa"]];
const leggi = (k, v) => { try { return localStorage.getItem(k) ?? v; } catch { return v; } };
const salva = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

function cupola(crudo) {                              // il cielo: sfumatura, sole con alone e nuvole che scorrono
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, defines: crudo ? { CRUDO: 1 } : {},
    uniforms: { rumore: comuni.rumore, tempo: comuni.tempo, coloreAlto: comuni.coloreAlto, coloreBasso: comuni.coloreBasso, coloreNebbia: comuni.coloreNebbia, versoSole: comuni.versoSole },
    vertexShader: "varying vec3 vVerso; void main() { vVerso = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; }",
    fragmentShader: `uniform sampler2D rumore; uniform float tempo; uniform vec3 coloreAlto, coloreBasso, coloreNebbia, versoSole; varying vec3 vVerso;
      #include <common>
      void main() {
        vec3 d = normalize(vVerso);
        float h = max(d.y, 0.0), s = max(dot(d, versoSole), 0.0);
        vec3 col = mix(coloreBasso, coloreAlto, pow(h, 0.52));
        col += vec3(1.0, 0.78, 0.5) * (pow(s, 6.0) * 0.16 + pow(s, 40.0) * 0.28);
        #ifdef CRUDO
          col += vec3(1.0, 0.9, 0.7) * smoothstep(0.985, 0.995, s) * 14.0;
          if (d.y < 0.0) col = mix(coloreBasso * 0.7, vec3(0.13, 0.15, 0.1), min(1.0, -d.y * 6.0));
        #else
          float disco = smoothstep(0.9993, 0.9997, s);
          vec2 p = d.xz / (d.y + 0.16) * 0.115 + tempo * vec2(0.0011, 0.0004);
          vec4 a = texture2D(rumore, p), b = texture2D(rumore, p * 3.1 + 0.3);
          float n = a.r * 0.62 + b.g * 0.28 + texture2D(rumore, p * 9.0).b * 0.1;
          float densa = smoothstep(0.57, 0.74, n) * smoothstep(0.0, 0.1, d.y);
          vec2 q = p + versoSole.xz * 0.012;                             // verso il sole la nuvola è illuminata
          float m = texture2D(rumore, q).r * 0.62 + texture2D(rumore, q * 3.1 + 0.3).g * 0.28 + 0.05;
          float luce = clamp(0.62 + (n - m) * 5.0 - (n - 0.6) * 0.9, 0.0, 1.0);
          vec3 nube = mix(vec3(0.60, 0.68, 0.80), vec3(1.25, 1.2, 1.12), luce) + vec3(1.0, 0.8, 0.5) * pow(s, 10.0) * 0.35;
          col = mix(col + vec3(1.0, 0.95, 0.8) * disco * 9.0, nube, densa * 0.94);
          float velo = smoothstep(0.45, 0.8, texture2D(rumore, p * vec2(0.35, 1.3) + 0.6).a) * smoothstep(0.12, 0.5, d.y);
          col = mix(col, vec3(1.0), velo * 0.2 * (1.0 - densa));          // cirri sottili più in alto
        #endif
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifndef CRUDO
          gl_FragColor.rgb = mix(coloreNebbia, gl_FragColor.rgb, smoothstep(-0.01, 0.13, d.y));
        #endif
      }`
  });
}

// ---------- Catene montuose attorno all'orizzonte ----------
// restituisce [spicchi con x > 0, spicchi con x < 0] così il lato del mare si può spegnere
export function catena(gruppo, { raggio, spessore, minimo, massimo, fase, materiale, dove = () => 1, tavola = 1 }) {
  const SPICCHI = 8, GIRO = 56, FILE = 15, meta = [[], []];
  const altezza = (x, z, a, t) => {
    const n = Math.min(tavola, creste(x / spessore * 1.15 + fase, z / spessore * 1.15 - fase)) / tavola;
    return -58 + (minimo + 58 + (massimo - minimo) * n) * Math.pow(Math.sin(Math.PI * t), 0.95) * dove(a);
  };
  const forma = (a, t) => { const r = raggio + (t - 0.5) * spessore, x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, altezza(x, z, a, t), z]; };
  for (let q = 0; q < SPICCHI; q++) {
    const v = [], n = [], alt = [], indici = [];
    for (let i = 0; i <= GIRO; i++) for (let j = 0; j <= FILE; j++) {
      const a = (q + i / GIRO) / SPICCHI * Math.PI * 2, t = j / FILE, p = forma(a, t), e = 0.004;
      const pa = forma(a + e, t), pt = forma(a, Math.min(1, t + 0.02)), pq = forma(a, Math.max(0, t - 0.02));
      const u = new THREE.Vector3(pa[0] - p[0], pa[1] - p[1], pa[2] - p[2]), w = new THREE.Vector3(pt[0] - pq[0], pt[1] - pq[1], pt[2] - pq[2]);
      const norma = w.cross(u).normalize(); if (norma.y < 0) norma.negate();
      v.push(...p); n.push(norma.x, norma.y, norma.z); alt.push(Math.max(0, p[1] / massimo));
    }
    for (let i = 0; i < GIRO; i++) for (let j = 0; j < FILE; j++) { const a = i * (FILE + 1) + j, b = a + FILE + 1; indici.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute("alt", new THREE.Float32BufferAttribute(alt, 1));
    g.setIndex(indici);
    const m = new THREE.Mesh(g, materiale);
    gruppo.add(m);
    meta[q < SPICCHI / 2 ? 0 : 1].push(m);
  }
  return meta;
}

// ---------- Aereo di linea con le scie, mongolfiere e stormi ----------
function aereo() {
  const g = new THREE.Group(), bianco = "#f3f5f8", rosso = "#d92b2b";
  g.add(new THREE.Mesh(fondi([
    ["tondo", bianco, [0, 0, 0], [3.6, 26, 3.6], [Math.PI / 2, 0, 0]], ["palla", bianco, [0, 0, -13], [3.6, 3.6, 7]], ["cono", bianco, [0, 0.5, 16], [3.5, 8, 3.2], [Math.PI / 2, 0, 0]],
    ["cubo", "#d8dde4", [-8.5, -0.8, 2.6], [15, 0.35, 3.6], [0, 0.42, -0.06]], ["cubo", "#d8dde4", [8.5, -0.8, 2.6], [15, 0.35, 3.6], [0, -0.42, 0.06]],
    ["cubo", rosso, [0, 4.2, 15.5], [0.35, 6, 3.4], [-0.5, 0, 0]], ["cubo", "#d8dde4", [-3, 1, 17], [6, 0.25, 2.2], [0, 0.4, 0]], ["cubo", "#d8dde4", [3, 1, 17], [6, 0.25, 2.2], [0, -0.4, 0]],
    ["tondo", "#8a929c", [-6, -2, 0.4], [1.9, 4, 1.9], [Math.PI / 2, 0, 0]], ["tondo", "#8a929c", [6, -2, 0.4], [1.9, 4, 1.9], [Math.PI / 2, 0, 0]],
    ["cubo", rosso, [0, 0.2, 0], [3.66, 0.7, 24]], ["cubo", "#1d2836", [0, 0.9, -14.6], [2.2, 0.6, 1.6]]], false), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, emissive: "#28303c" })));
  const tela = document.createElement("canvas"); tela.width = 256; tela.height = 16;
  const c = tela.getContext("2d");
  for (let x = 0; x < 256; x++) { const s = c.createLinearGradient(0, 0, 0, 16), k = Math.pow(1 - x / 256, 1.4) * Math.min(1, x / 10); s.addColorStop(0, "#fff0"); s.addColorStop(0.5, `rgba(255,255,255,${k * 0.85})`); s.addColorStop(1, "#fff0"); c.fillStyle = s; c.fillRect(x, 0, 1, 16); }
  const scia = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tela), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  for (const x of [-6, 6]) for (const giro of [0, Math.PI / 2]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(330, 5).translate(165, 0, 0).rotateY(-Math.PI / 2).rotateZ(giro), scia);
    m.position.set(x, -2, 8); g.add(m);
  }
  g.visible = false;
  return g;
}
function mongolfiera(a, b) {
  const profilo = [[0.5, -7], [1.5, -5.5], [4.3, -1.5], [5.6, 2], [5.2, 5], [3.4, 7.6], [1.2, 8.8], [0.01, 9]].map(p => new THREE.Vector2(...p));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(profilo).getPoints(16), 24), colori = [], u = g.getAttribute("uv"), ta = new THREE.Color(a), tb = new THREE.Color(b);
  for (let i = 0; i < u.count; i++) { const t = Math.floor(u.getX(i) * 12 + 0.01) % 2 ? ta : tb; colori.push(t.r, t.g, t.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colori, 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, emissive: "#201810" }));
  const cesta = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.8).translate(0, -10, 0), new THREE.MeshLambertMaterial({ color: "#7a5230", fog: false }));
  m.add(cesta);
  return m;
}
function stormo() {
  const ala = s => [0, 0, -0.5, s * 1.5, 0.6, 0, 0, 0, 0.4, s * 1.5, 0.6, 0, s * 2.8, 0.2, 0.5, 0, 0, 0.4];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...ala(1), ...ala(-1)], 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: "#2b323c", side: THREE.DoubleSide, fog: false }), 13);
  m.frustumCulled = false;
  return m;
}

export function creaGrafica({ disegno, scena, camera, nebbia, vista = 2600, catene = true, pulviscolo = true }) {
  const cellulare = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900;
  disegno.toneMapping = THREE.ACESFilmicToneMapping;
  disegno.toneMappingExposure = 1.02;
  disegno.shadowMap.enabled = true;
  disegno.shadowMap.type = THREE.PCFSoftShadowMap;
  disegno.shadowMap.autoUpdate = false;
  camera.far = vista; camera.updateProjectionMatrix();
  scena.background = null;
  scena.fog = new THREE.Fog("#cbe0f3", ...nebbia);

  scena.add(new THREE.HemisphereLight("#cfe0fb", "#a39a78", 2.35));
  const sole = new THREE.DirectionalLight("#ffe9c8", 3.7);
  sole.castShadow = true;
  sole.shadow.bias = -0.0006;
  scena.add(sole, sole.target);

  // il cielo segue chi guida; lo stesso cielo fa da riflesso sulle carrozzerie
  const cielo = new THREE.Group(), volta = new THREE.Mesh(new THREE.SphereGeometry(vista * 0.96, 32, 20), cupola(false));
  volta.renderOrder = 5; volta.frustumCulled = false;
  cielo.add(volta);
  scena.add(cielo);
  {
    const sala = new THREE.Scene(), p = new THREE.PMREMGenerator(disegno);
    sala.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), cupola(true)));
    impostaRiflessi(p.fromScene(sala, 0.015).texture);
    p.dispose();
  }

  const volo = aereo(), uccelli = stormo(), palloni = [["#e53935", "#ffd54f"], ["#1e88e5", "#ffffff"], ["#43a047", "#ffb300"]].map(c => mongolfiera(...c));
  scena.add(volo, uccelli);
  palloni.forEach((p, i) => { p.scale.setScalar(2.4); p.userData = { a: i * 2.1 + 2.4, r: 620 + i * 160, y: 120 + i * 38 }; cielo.add(p); });
  let prossimoVolo = 6, rotta = null, tempo = 0, prossimoStormo = 3, giroStormo = null;

  // ---------- pulviscolo: granelli e semini che galleggiano nella luce attorno a chi guida ----------
  const N = pulviscolo ? cellulare ? 60 : 170 : 0, polvere = new THREE.BufferGeometry(); polvere.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: N * 3 }, Math.random), 3));
  const mPolvere = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tempo: comuni.tempo, alto: { value: 720 } },
    vertexShader: "uniform float tempo, alto; varying float v; void main() { vec3 T = vec3(36.0, 11.0, 36.0), p = position * T + vec3(sin(tempo * 0.5 + position.y * 40.0) * 0.8 + tempo * 0.5, sin(tempo * 0.7 + position.x * 50.0) * 0.4 - tempo * 0.12, cos(tempo * 0.4 + position.z * 30.0) * 0.8); p = mod(p - cameraPosition, T) - T * 0.5; vec4 m = viewMatrix * vec4(p + cameraPosition, 1.0); float d = length(p); v = smoothstep(1.2, 3.5, d) * smoothstep(17.0, 8.0, d) * (0.45 + 0.55 * sin(tempo * 1.7 + position.x * 90.0)); gl_PointSize = alto * (0.028 + 0.03 * fract(position.z * 7.0)) / -m.z; gl_Position = projectionMatrix * m; }",
    fragmentShader: "varying float v; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(1.5, 1.35, 1.0, max(0.0, 1.0 - r * r) * max(0.0, v) * 0.55); }" });
  if (N) { const o = new THREE.Points(polvere, mPolvere); o.frustumCulled = false; o.renderOrder = 8; scena.add(o); }

  // ---------- qualità ----------
  const finitura = creaFinitura(disegno, comuni, sole);
  let scelta = leggi("grafica", "auto"), gradino = 0, tetto = 0, fermo = false, prova = null;
  const ascolta = [];
  const applica = g => {
    gradino = Math.max(0, Math.min(GRADINI.length - 1, g));
    const q = GRADINI[gradino];
    disegno.setPixelRatio(Math.min(devicePixelRatio, q.punti));
    if (disegno.domElement.isConnected) disegno.setSize(innerWidth, innerHeight);
    sole.castShadow = q.ombre > 0;
    if (q.ombre && sole.shadow.mapSize.x !== q.ombre) { sole.shadow.mapSize.set(q.ombre, q.ombre); sole.shadow.map?.dispose(); sole.shadow.map = null; }
    const R = q.raggio, c = sole.shadow.camera;
    Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 420 }); c.updateProjectionMatrix();
    sole.shadow.normalBias = q.ombre ? 1.6 * 2 * R / q.ombre : 0;
    scena.fog.near = nebbia[0] * q.lontano; scena.fog.far = nebbia[1] * q.lontano;
    finitura.imposta(q.finitura); mPolvere.uniforms.alto.value = innerHeight * disegno.getPixelRatio();
    tempi.length = 0; attesa = 1.5;
    ascolta.forEach(f => f(q));
  };
  const tempi = []; let attesa = 4, buoni = 0;
  function scegliQualita(v) {
    scelta = v; salva("grafica", v); fermo = false; prova = null;
    applica(v === "3" ? 0 : v === "2" ? 2 : v === "1" ? 5 : +leggi("grafica.gradino", cellulare ? 2 : 0));
  }
  function misura(vera) {                             // conta i fotogrammi: se arranca alleggerisce, se vola abbellisce
    if (scelta !== "auto" || fermo || document.hidden || vera > 0.5) return;
    if ((attesa -= vera) > 0) return;
    tempi.push(vera);
    if (tempi.length < 80) return;
    const medio = tempi.sort((a, b) => a - b)[48];
    tempi.length = 0;
    if (prova && medio > prova * 0.93) { fermo = true; applica(gradino - 1); salva("grafica.gradino", gradino); return; }   // non è servito: il limite è altrove
    prova = null;
    if (medio > 0.0225 && gradino < GRADINI.length - 1) { prova = medio; tetto = gradino + 1; buoni = 0; applica(gradino + 1); salva("grafica.gradino", gradino); }
    else if (medio < 0.0175 && gradino > tetto && ++buoni > 3) { buoni = 0; applica(gradino - 1); }
  }

  const base = { d: new THREE.Vector3(), l: new THREE.Vector3(), s: new THREE.Vector3() };
  base.l.crossVectors(new THREE.Vector3(0, 1, 0), SOLE).normalize(); base.s.crossVectors(SOLE, base.l).normalize();
  let conta = 0;
  const posa = new THREE.Object3D();
  function aggiorna(durata, vera, x, y, z, angolo) {
    tempo += durata; comuni.tempo.value = tempo % 3600;
    comuni.coloreNebbia.value.copy(scena.fog.color).convertLinearToSRGB();
    misura(vera);
    cielo.position.set(camera.position.x, 0, camera.position.z);
    volta.position.y = camera.position.y;
    // l'ombra copre la zona davanti all'auto e si sposta a scatti di un pixel, così non trema
    const q = GRADINI[gradino];
    if (q.ombre) {
      const R = q.raggio, passo = 2 * R / q.ombre, c = base.d.set(x + Math.sin(angolo) * R * 0.62, y, z - Math.cos(angolo) * R * 0.62);
      const a = Math.round(c.dot(base.l) / passo) * passo, b = Math.round(c.dot(base.s) / passo) * passo, k = c.dot(SOLE);
      sole.target.position.set(0, 0, 0).addScaledVector(base.l, a).addScaledVector(base.s, b).addScaledVector(SOLE, k);
      sole.position.copy(sole.target.position).addScaledVector(SOLE, 200);
      if (conta++ % q.ogni === 0) disegno.shadowMap.needsUpdate = true;
    }
    // un aereo di linea ogni tanto, sempre da una parte del cielo che si vede
    if (!rotta && (prossimoVolo -= durata) < 0) {
      const lato = Math.random() < 0.5 ? -1 : 1, a = angolo + caso(-0.15, 0.15), v = a + lato * caso(1.2, 1.75);
      rotta = { x: x + Math.sin(a) * 720 - Math.sin(v) * 700, z: z - Math.cos(a) * 720 + Math.cos(v) * 700, y: y + caso(150, 210), v, t: 0 };
      volo.rotation.set(0.03, -v, 0, "YXZ");
      volo.scale.setScalar(1.5);
    }
    volo.visible = !!rotta;
    if (rotta) {
      rotta.t += durata;
      rotta.x += Math.sin(rotta.v) * 72 * durata; rotta.z -= Math.cos(rotta.v) * 72 * durata; rotta.y += 1.5 * durata;
      volo.position.set(rotta.x, rotta.y, rotta.z);
      if (rotta.t > 26) { rotta = null; prossimoVolo = caso(30, 70); }
    }
    if (!giroStormo && (prossimoStormo -= durata) < 0) {
      const a = angolo + caso(-0.6, 0.6), v = a + (Math.random() < 0.5 ? -1 : 1) * caso(0.9, 1.7);
      giroStormo = { x: x + Math.sin(a) * 130 - Math.sin(v) * 110, z: z - Math.cos(a) * 130 + Math.cos(v) * 110, y: y + caso(30, 55), v, t: 0 };
    }
    uccelli.visible = !!giroStormo;
    if (giroStormo) {
      const u = giroStormo; u.t += durata; u.x += Math.sin(u.v) * 13 * durata; u.z -= Math.cos(u.v) * 13 * durata;
      for (let i = 0; i < uccelli.count; i++) {                          // volano a V, ognuno col suo battito
        const fila = Math.ceil(i / 2), lato = i % 2 ? 1 : -1, d = fila * 3.2, l = lato * fila * 2.6;
        posa.position.set(u.x - Math.sin(u.v) * d + Math.cos(u.v) * l, u.y + Math.sin(u.t * 1.3 + i) * 0.7, u.z + Math.cos(u.v) * d + Math.sin(u.v) * l);
        posa.rotation.set(0, -u.v, 0); posa.scale.set(0.75, Math.sin(u.t * 9 + i * 0.9) * 0.9 + 0.2, 0.75); posa.updateMatrix(); uccelli.setMatrixAt(i, posa.matrix);
      }
      uccelli.instanceMatrix.needsUpdate = true;
      if (u.t > 24) { giroStormo = null; prossimoStormo = caso(8, 25); }
    }
    for (const p of palloni) { const u = p.userData; u.a += durata * 0.0025; p.position.set(Math.sin(u.a) * u.r, u.y + Math.sin(tempo * 0.2 + u.r) * 6, Math.cos(u.a) * u.r); }
  }
  scegliQualita(scelta);
  return {
    leggero: cellulare, aggiorna, disegna: finitura.disegna, cielo, sole, palloni, scegliQualita, qualita: () => scelta, gradino: () => gradino,
    quandoCambia(f) { ascolta.push(f); f(GRADINI[gradino]); },
    chiamaAereo() { prossimoVolo = 0; prossimoStormo = 0; rotta = giroStormo = null; }
  };
}

// ---------- Prato vero: ciuffi d'erba attorno all'auto, solo dove la "maschera" è bianca ----------
export function creaPrato(maschera, limiti, quotaGLSL, quanti = 26000, largo = 116) {
  const g = new THREE.InstancedBufferGeometry(), v = [], u = [], indici = [];
  for (const a of [0, 1.05, 2.1]) {
    const c = Math.cos(a) * 0.4, s = Math.sin(a) * 0.4, k = v.length / 3;
    v.push(-c, 0, -s, c, 0, s, c, 0.4, s, -c, 0.4, -s); u.push(0.03, 0.01, 0.97, 0.01, 0.97, 0.97, 0.03, 0.97);
    indici.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(indici);
  const dati = new Float32Array(quanti * 4);
  for (let i = 0; i < quanti; i++) dati.set([Math.random() * largo, Math.random() * largo, Math.random(), Math.random()], i * 4);
  g.setAttribute("ciuffo", new THREE.InstancedBufferAttribute(dati, 4));
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true });
  const propri = { maschera: { value: maschera }, limiti: { value: new THREE.Vector4(...limiti) }, centro: { value: new THREE.Vector2() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, comuni, propri);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 ciuffo; uniform sampler2D maschera; uniform vec4 limiti; uniform vec2 centro; uniform float tempo; varying vec3 vTrama; varying vec3 vTinta;
      ${quotaGLSL}`)
      .replace("#include <begin_vertex>", `
        const float T = ${largo.toFixed(1)};
        vec2 p = ciuffo.xy + T * floor((centro - ciuffo.xy) / T + 0.5);
        float d = distance(p, centro);
        vec2 dove = (p - limiti.xy) / limiti.zw;
        float buono = texture2D(maschera, dove).r;
        float alto = step(0.75, buono) * (1.0 - smoothstep(T * 0.36, T * 0.49, d)) * (0.65 + ciuffo.z * 0.8);
        float g = ciuffo.w * 6.283, cg = cos(g), sg = sin(g);
        vec3 q = vec3(position.x * cg - position.z * sg, position.y, position.x * sg + position.z * cg) * alto;
        float onda = sin(tempo * 1.9 + p.x * 0.18 + p.y * 0.13) + 0.5 * sin(tempo * 4.3 + p.x * 0.9);
        q.xz += vec2(0.13, 0.08) * onda * position.y * alto;
        vec3 transformed = vec3(p.x, quotaTerra(p) - 0.33, p.y) + q;
        vTrama = vec3(uv, fract(ciuffo.w * 7.0) < 0.05 ? ${STRATO.fiori}.0 : ${STRATO.ciuffo}.0);
        float fiorito = step(vTrama.z, ${STRATO.fiori - 0.5}) * -1.0 + 1.0;
        vTinta = mix(vec3(0.50, 0.62, 0.27), vec3(0.74, 0.79, 0.36), ciuffo.z) * (0.62 + 1.0 * position.y);
        vTinta = mix(vTinta, vec3(0.95), fiorito * smoothstep(0.15, 0.4, position.y)); `);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform mediump sampler2DArray trame; varying vec3 vTrama; varying vec3 vTinta;")
      .replace("#include <color_fragment>", `vec4 tela = texture(trame, vec3(vTrama.xy, floor(vTrama.z + 0.5)));
        vec2 dx = dFdx(vTrama.xy) * 512.0; float a = tela.a * (1.0 + max(0.0, 0.5 * log2(dot(dx, dx))) * 0.2);
        diffuseColor = vec4(tela.rgb * 1.63 * vTinta, clamp((a - 0.45) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0));
        if (diffuseColor.a < 0.05) discard;`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);");
  };
  const erba = new THREE.Mesh(g, m);
  erba.frustumCulled = false;
  erba.receiveShadow = true;
  g.instanceCount = quanti;
  return { oggetto: erba, sposta(x, z) { propri.centro.value.set(x, z); }, densita(k) { g.instanceCount = Math.round(quanti * k); erba.visible = k > 0; } };
}
