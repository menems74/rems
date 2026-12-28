// Il mondo di Emergenza Volo visto dall'alto: campi, paesi, fiume, lago, monti e l'aeroporto con la pista.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { comuni, STRATO, matAcqua, matMontagna } from "./trame.js?v=4";
import { fondi, schiera, maglia, creaAuto } from "./modelli.js?v=4";
import { catena } from "./grafica.js?v=4";
import { creste } from "./creste.js?v=3";
import { CITTA, creaCitta } from "./volo-citta.js?v=2";
import { PISTA, planata } from "./volo-pilota.js?v=6";

const X0 = -8500, Z0 = -9500, LARGO = 17000, LUNGO = 27000;
let seme = 41;
const sorte = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
const tra = (a, b) => a + sorte() * (b - a), uno = v => v[Math.floor(sorte() * v.length)];
const sfuma = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

const VULCANO = { x: 5750, z: 1100, r: 1750, alto: 960 };
// colline dolci tra un paese e l'altro; restano in piano aeroporto, città, fiume, lago e il sentiero d'arrivo
const lontanoDa = (d, a, b) => sfuma((d - a) / (b - a));
function colline(x, z) {
  let k = lontanoDa(Math.abs(z - fiume(x)), 180, 700) * lontanoDa(Math.hypot((x - LAGO.x) / LAGO.a, (z - LAGO.z) / LAGO.b), 1.3, 1.9) * Math.max(lontanoDa(Math.abs(x), 760, 1500), lontanoDa(-z, 2700, 3500), lontanoDa(z, 7600, 8800));
  for (const c of CITTA) if (k > 0) k *= lontanoDa(Math.hypot(x - c.x, z - c.z), c.r * 1.12, c.r * 1.12 + 500);
  return k <= 0 ? 0 : k * (8 + 125 * Math.pow(0.5 + 0.28 * Math.sin(x / 390 + Math.sin(z / 700) * 1.6) + 0.22 * Math.sin(z / 330 - x / 900), 2));
}
// il corridoio attorno alla pista è in piano; ai lati e a nord si alzano i monti
export function quota(x, z) {
  const lato = sfuma((Math.abs(x) - 3700) / 3600), nord = sfuma((-7400 - z) / 1900), sud = sfuma((z - 9500) / 4500) * 0.16;
  const m = Math.max(lato * 0.62, nord, sud * (0.4 + lato));
  const monte = (m < 0.3 ? colline(x, z) * (1 - m / 0.3) : 0) + (m <= 0 ? 0 : m * (90 + 900 * creste(x / 3100 + 3.1, z / 3100 - 1.7))), d = Math.hypot(x - VULCANO.x, z - VULCANO.z);
  if (d > VULCANO.r) return monte;
  const cono = VULCANO.alto * Math.pow(1 - d / VULCANO.r, 1.35) * (1 + 0.05 * Math.sin(Math.atan2(z - VULCANO.z, x - VULCANO.x) * 9));
  return Math.max(monte * Math.min(1, d / 900), d < 190 ? Math.min(cono, 670 + d * 0.35) : cono);      // in cima c'è il cratere
}
const fiume = x => 3150 + 330 * Math.sin(x / 1050) + 120 * Math.sin(x / 390);
const LAGO = { x: -2150, z: 4700, a: 1050, b: 640 };
const nelLago = (x, z) => Math.hypot((x - LAGO.x) / LAGO.a, (z - LAGO.z) / LAGO.b) < 1 + 0.1 * Math.sin(Math.atan2(z - LAGO.z, x - LAGO.x) * 5);
export const acqua = (x, z) => nelLago(x, z) || (Math.abs(x) < 4400 && Math.abs(z - fiume(x)) < 38);
const PAESI = [...CITTA.map(c => [c.x, c.z, c.r, true]), [-1500, 7700, 380], [-2700, -600, 480], [1700, -3500, 420], [3300, 8600, 400], [900, 12600, 330], [-1500, -5200, 340], [2500, 14800, 360]];
const sgombro = (x, z) => Math.abs(x) < 640 && z > -2400 && z < 2500;                       // qui c'è l'aeroporto

// ---------- la foto dall'alto: campi, boschi, strade ----------
function fotoAerea(alta) {
  const t = document.createElement("canvas"), K = alta / LUNGO;
  t.width = Math.round(LARGO * K); t.height = alta;
  const c = t.getContext("2d");
  c.scale(K, K); c.translate(-X0, -Z0);
  c.fillStyle = "#7f9f52"; c.fillRect(X0, Z0, LARGO, LUNGO);
  const CAMPI = ["#9db55c", "#c9b85f", "#d8c67a", "#7d9c4a", "#a8a052", "#8fae58", "#b89a5e", "#6f9147", "#dccb6a", "#94784c", "#86a552"];
  for (let i = 0; i < 260; i++) {                          // ogni zona ha i campi girati a modo suo
    const x = tra(X0, X0 + LARGO), z = tra(Z0 + 2500, Z0 + LUNGO), r = tra(500, 1000);
    c.save(); c.translate(x, z); c.rotate(tra(0, 3.1));
    c.beginPath(); for (let a = 0; a < 7; a++) { const g = a / 7 * 6.283, q = r * (0.75 + 0.35 * sorte()); c.lineTo(Math.cos(g) * q, Math.sin(g) * q); } c.clip();
    const lx = tra(110, 230);
    for (let u = -r * 1.1; u < r * 1.1; u += lx) for (let w = -r * 1.1; w < r * 1.1;) {
      const lz = tra(130, 430);
      c.fillStyle = uno(CAMPI); c.fillRect(u, w, lx, lz);
      c.strokeStyle = sorte() < 0.5 ? "#0000001c" : "#ffffff20"; c.lineWidth = 5;
      if (sorte() < 0.75) for (let k = 14; k < lx; k += 16) { c.beginPath(); c.moveTo(u + k, w + 6); c.lineTo(u + k, w + lz - 6); c.stroke(); }
      c.strokeStyle = "#4f6b33"; c.lineWidth = sorte() < 0.4 ? 12 : 4; c.strokeRect(u, w, lx, lz);
      w += lz;
    }
    c.restore();
  }
  const bosco = (x, z, r) => { for (let i = 0; i < r * r / 420; i++) { const a = tra(0, 6.283), d = Math.sqrt(sorte()) * r * (0.8 + 0.25 * Math.sin(a * 3 + x)), g = tra(10, 24); c.fillStyle = uno(["#3f6a34", "#4a7739", "#355c30", "#55823f"]); c.beginPath(); c.arc(x + Math.cos(a) * d, z + Math.sin(a) * d, g, 0, 7); c.fill(); } };
  for (let i = 0; i < 150; i++) { const x = tra(X0, X0 + LARGO), z = tra(Z0, Z0 + LUNGO); if (!sgombro(x, z)) bosco(x, z, quota(x, z) > 60 ? tra(260, 520) : tra(70, 190)); }
  // strade
  const via = (punti, larga, colore = "#cfcabb") => { c.lineJoin = c.lineCap = "round"; for (const [l, k] of [[larga + 10, "#6d7a4a"], [larga, colore]]) { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); punti.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); } };
  const curva = (a, b, s) => Array.from({ length: 25 }, (_, i) => { const t = i / 24, o = Math.sin(t * 3.1416) * s + Math.sin(t * 9) * 45 * Math.sin(t * 3.1416), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz); return [a[0] + dx * t - dz / d * o, a[1] + dz * t + dx / d * o]; });
  PAESI.forEach((p, i) => PAESI.forEach((q, j) => { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 5200 && !(p[0] * q[0] < 0 && Math.min(p[1], q[1]) < 2500 && Math.max(p[1], q[1]) > -2400)) via(curva(p, q, tra(-350, 350)), 13); }));
  via(curva([X0, 6300], [X0 + LARGO, 5900], 500), 34, "#8d9096"); via(curva([X0, 6300], [X0 + LARGO, 5900], 500), 2, "#ffffff");
  via([[330, 0], [900, 300], [1700, 900], [2700, 1700]], 18, "#a9aaa6");
  for (const [x, z, r, citta] of PAESI) if (!citta) {      // paesi: giardini chiari e strade
    c.fillStyle = "#a7a78a"; c.beginPath(); for (let a = 0; a < 14; a++) { const g = a / 14 * 6.283, q = r * tra(0.85, 1.12); c.lineTo(x + Math.cos(g) * q, z + Math.sin(g) * q); } c.fill();
    c.strokeStyle = "#8b8b88"; c.lineWidth = 11;
    for (let k = -r; k <= r; k += 95) { const h = Math.sqrt(Math.max(0, r * r - k * k)) * 0.95; c.beginPath(); c.moveTo(x + k, z - h); c.lineTo(x + k, z + h); c.moveTo(x - h, z + k); c.lineTo(x + h, z + k); c.stroke(); }
  }
  // rive e prato dell'aeroporto
  c.strokeStyle = "#5f8446"; c.lineWidth = 120; c.beginPath(); for (let x = -4400; x <= 4400; x += 60) c.lineTo(x, fiume(x)); c.stroke();
  c.fillStyle = "#cdbf8c"; c.beginPath(); for (let a = 0; a < 6.3; a += 0.05) { const k = 1.05 + 0.1 * Math.sin(a * 5); c.lineTo(LAGO.x + Math.cos(a) * LAGO.a * k, LAGO.z + Math.sin(a) * LAGO.b * k); } c.fill();
  c.fillStyle = "#86ad55"; c.beginPath(); c.roundRect(-560, -2000, 1200, 4000, 160); c.fill();
  c.strokeStyle = "#ffffff16"; c.lineWidth = 26; for (let z = -1980; z < 1980; z += 52) { c.beginPath(); c.moveTo(-550, z); c.lineTo(630, z); c.stroke(); }
  const m = new THREE.CanvasTexture(t);
  m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; m.flipY = false;
  return m;
}
function terreno(scena, alta) {
  const nx = 170, nz = 270, v = [], u = [], q = [], indici = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + LARGO * i / nx, z = Z0 + LUNGO * j / nz, h = quota(x, z); v.push(x, h - 0.5, z); u.push(i / nx, j / nz); q.push(h); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; indici.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setAttribute("alta", new THREE.Float32BufferAttribute(q, 1));
  g.setIndex(indici); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ map: fotoAerea(alta) });
  m.onBeforeCompile = s => {                               // da vicino si aggiunge l'erba vera, in alto roccia e neve
    s.uniforms.trame = comuni.trame; s.uniforms.rumore = comuni.rumore;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float alta; varying float vAlta; varying vec3 vDove; varying float vRipido;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlta = alta; vDove = position; vRipido = normal.y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform mediump sampler2DArray trame; uniform sampler2D rumore; varying float vAlta; varying vec3 vDove; varying float vRipido;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float vicino = smoothstep(900.0, 60.0, length(vViewPosition));
        vec3 filo = texture(trame, vec3(vDove.xz / 7.0, ${STRATO.erba}.0)).rgb * 1.5, largo = texture(trame, vec3(vDove.zx / 90.0, ${STRATO.erba}.0)).rgb * 1.4;
        diffuseColor.rgb *= mix(vec3(1.0), filo, vicino) * mix(vec3(0.94), largo, 0.55);
        diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.33))), diffuseColor.rgb, 0.92) * 0.88;
        float n = texture2D(rumore, vDove.xz / 900.0).r - 0.5;
        vec3 sasso = texture(trame, vec3(vDove.xz / 60.0, ${STRATO.roccia}.0)).rgb * vec3(0.62, 0.6, 0.57);
        float ombra = texture2D(rumore, vDove.xz / 5200.0 + 0.2).g * 0.7 + texture2D(rumore, vDove.xz / 1500.0).b * 0.3;      // le ombre delle nuvole sui campi
        diffuseColor.rgb *= 1.06 - 0.36 * smoothstep(0.50, 0.62, ombra);
        float r = smoothstep(260.0, 430.0, vAlta + n * 260.0 + (0.9 - vRipido) * 500.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, sasso, r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), smoothstep(560.0, 660.0, vAlta + n * 220.0));`);
  };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; scena.add(o);
}

// ---------- la pista, disegnata metro per metro ----------
function pista() {
  const t = document.createElement("canvas"); t.width = 256; t.height = 4096;
  const c = t.getContext("2d"), K = 4096 / 2600, L = 256 / 60;                             // z della pista: in alto nella tela c'è il nord
  c.fillStyle = "#50535a"; c.fillRect(0, 0, 256, 4096);
  for (let i = 0; i < 26000; i++) { c.fillStyle = sorte() < 0.5 ? "#ffffff0d" : "#00000014"; c.fillRect(sorte() * 256, sorte() * 4096, 2, tra(2, 9)); }
  const r = (x, z, l, p, col = "#f4f4ee") => { c.fillStyle = col; c.fillRect((x + 30 - l / 2) * L, (1300 + z - p / 2) * K, l * L, p * K); };
  for (const verso of [1, -1]) {                           // le due testate
    for (let k = 0; k < 6; k++) for (const l of [-1, 1]) r(l * (4 + k * 3.8), verso * 1262, 1.9, 40);
    for (const l of [-1, 1]) { r(l * 11, verso * 950, 9, 48); for (const [z, n] of [[1110, 3], [800, 2], [650, 1]]) for (let k = 0; k < n; k++) r(l * (8 + k * 3.4), verso * z, 1.9, 24); }
    c.fillStyle = "#15161a55"; for (let i = 0; i < 90; i++) c.fillRect((30 + uno([-5, 5]) + tra(-3, 3)) * L, (1300 + verso * tra(620, 1080)) * K, tra(2, 5), tra(30, 120));       // gomme di chi è atterrato prima
  }
  for (let z = -1140; z <= 1140; z += 50) if (Math.abs(z) < 1130) r(0, z, 0.9, 30);
  for (const l of [-1, 1]) r(l * 28.6, 0, 0.9, 2600);
  c.fillStyle = "#f4f4ee"; c.font = "900 54px system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.save(); c.translate(128, (1300 + 1205) * K); c.scale(1.35, 0.95); c.fillText("36", 0, 0); c.restore();
  c.save(); c.translate(128, (1300 - 1205) * K); c.rotate(Math.PI); c.scale(1.35, 0.95); c.fillText("18", 0, 0); c.restore();
  const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 16; m.flipY = false;
  return m;
}
const piatto = (g, y, o = {}) => { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, ...o })); m.position.y = y; m.receiveShadow = true; return m; };
function aeroporto(scena) {
  const g = new THREE.PlaneGeometry(60, 2600).rotateX(-Math.PI / 2), u = g.getAttribute("uv");
  for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i));                              // la tela non è capovolta
  const p = piatto(g, 0.02, { map: pista(), polygonOffsetUnits: -14 });
  const grigio = "#7c7f85", rett = (x, z, l, lu, col = grigio) => { const m = piatto(new THREE.PlaneGeometry(l, lu).rotateX(-Math.PI / 2), -0.12, { color: col }); m.position.x = x; m.position.z = z; scena.add(m); };
  scena.add(p);
  rett(0, 1340, 60, 80, "#6b6e74"); rett(0, -1340, 60, 80, "#6b6e74");
  rett(190, 0, 32, 2500); for (const z of [1200, 600, 0, -600, -1200]) rett(102, z, 146, 34); rett(330, 0, 250, 900, "#9a9ca0");
  // torre di controllo, terminal e hangar
  const muro = "#eef0f2", vetro = "#33475c";
  scena.add(maglia(fondi([
    ["tondo", "#e8eaed", [420, 18, 330], [9, 36, 9]], ["tondo", "#d9dce0", [420, 37, 330], [15, 3, 15]], ["tondo", vetro, [420, 41, 330], [17, 5.5, 17]], ["tondo", "#d92b2b", [420, 44.6, 330], [18.5, 1.8, 18.5]], ["fusto", "#cc3333", [420, 51, 330], [0.6, 11, 0.6]],
    ["cubo", muro, [492, 9, 0], [44, 18, 380]], ["cubo", vetro, [469.6, 9, 0], [0.6, 9, 360]], ["cubo", "#1565c0", [492, 18.8, 0], [48, 1.6, 386]],
    ...[-150, -50, 50, 150].flatMap(z => [["cubo", "#cfd4da", [452, 6, z], [38, 4, 4]], ["tondo", "#b8bec6", [434, 3, z], [2, 6, 2]]]),
    ...[-330, -410].flatMap(z => [["cubo", "#c9d2dc", [430, 9, z], [60, 18, 62]], ["cubo", "#8e9aa8", [399.6, 7.5, z], [0.6, 14, 48]], ["cubo", "#d92b2b", [430, 18.6, z], [62, 1.4, 64]]])])));
  // luci: bordo pista, soglia, sentiero d'avvicinamento
  const luci = (punti, colore, misura) => { const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(punti.flat(), 3)); const o = new THREE.Points(b, new THREE.PointsMaterial({ color: colore, size: misura, sizeAttenuation: false, fog: false, map: tondino(), transparent: true, depthWrite: false })); scena.add(o); return o; };
  const bordi = []; for (let z = -1300; z <= 1300; z += 60) bordi.push([-31.5, 0.6, z], [31.5, 0.6, z]);
  luci(bordi, "#fff3c4", 4); luci(Array.from({ length: 17 }, (_, i) => [-32 + i * 4, 0.6, 1303]), "#3dff7a", 5); luci(Array.from({ length: 17 }, (_, i) => [-32 + i * 4, 0.6, -1303]), "#ff3b30", 5);
  const via = []; for (let z = 1400; z <= 2200; z += 60) for (let k = -2; k <= 2; k++) via.push([k * 3, 1.2, z]); for (let k = -10; k <= 10; k++) via.push([k * 3, 1.2, 1700]);
  luci(via, "#ffffff", 5);
  const corre = luci([[0, 1.5, 2200]], "#ffffff", 16);     // il lampo che corre verso la pista
  // le quattro luci dell'altezza: bianche = troppo alto, rosse = troppo basso
  const papi = Array.from({ length: 4 }, (_, i) => luci([[-44 - i * 6, 1.6, PISTA.mira]], "#ff3b30", 11));
  const manica = maglia(fondi([["fusto", "#dddddd", [-75, 4, 1000], [0.4, 8, 0.4]], ["cono", "#ff7a1a", [-72.4, 7.6, 1000], [1.6, 5, 1.6], [0, 0, -1.45]]])); scena.add(manica);
  return { aggiorna(tempo, x, y, z) {
    corre.position.z = -(tempo * 900 % 900);
    const angolo = Math.atan2(y - 1, Math.hypot(x, z - PISTA.mira)) * 57.3;
    papi.forEach((o, i) => o.material.color.set(angolo > 2.5 + i * 0.47 ? "#ffffff" : "#ff2a1f"));
  } };
}
let punto;
export function tondino() {
  if (punto) return punto;
  const t = document.createElement("canvas"); t.width = t.height = 64; const c = t.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff"); g.addColorStop(0.35, "#ffffffee"); g.addColorStop(1, "#fff0"); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return punto = new THREE.CanvasTexture(t);
}

// ---------- case, alberi e nuvole ----------
function paesi(scena, k) {
  const posa = new THREE.Object3D(), tinta = new THREE.Color();
  const casa = fondi([["cubo", "#f3e6cd", [0, 3.2, 0], [11, 6.4, 9], undefined, 0, { s: "intonaco" }], ["timpano", "#c56a48", [0, 6.4, 0], [12, 3.4, 10], undefined, 0, { s: "tegole" }], ["cubo", "#8a6a55", [3, 9, 1.5], [1, 2.4, 1]]]);
  const palazzo = fondi([["cubo", "#ece2d2", [0, 8, 0], [16, 16, 13], undefined, 0, { s: "intonaco" }], ["cubo", "#9a5f48", [0, 16.4, 0], [17, 0.9, 14]], ...[3, 7, 11].flatMap(y => [["cubo", "#4b6478", [0, y + 1, 0], [16.2, 1.6, 10]], ["cubo", "#4b6478", [0, y + 1, 0], [13, 1.6, 13.2]]])]);
  const chiesa = fondi([["cubo", "#f0e4cc", [0, 6, 0], [12, 12, 24], undefined, 0, { s: "pietra" }], ["timpano", "#b0583e", [0, 12, 0], [13, 5, 25], undefined, 0, { s: "tegole" }], ["cubo", "#ead9b8", [9, 14, 8], [5, 28, 5], undefined, 0, { s: "pietra" }], ["piramide", "#a04a36", [9, 31, 8], [7, 7, 7], [0, 0.785, 0]]]);
  for (const [x, z, r, citta] of PAESI) if (!citta) {
    const A = [], B = [];
    for (let a = -r; a < r; a += 95) for (let b = -r; b < r; b += 95) for (const [da, db] of [[24, 24], [70, 24], [24, 70], [70, 70]]) {
      const px = x + a + da + tra(-5, 5), pz = z + b + db + tra(-5, 5), d = Math.hypot(px - x, pz - z);
      if (d > r * 0.96 || d < 40 || sorte() > 0.86 * k || acqua(px, pz)) continue;
      const alto = d < r * 0.38 && sorte() < 0.6;
      posa.position.set(px, quota(px, pz) - 0.4, pz); posa.rotation.y = Math.floor(tra(0, 4)) * Math.PI / 2 + tra(-0.06, 0.06); posa.scale.setScalar(tra(0.85, 1.2)); if (alto) posa.scale.y *= tra(0.8, 1.7); posa.updateMatrix();
      (alto ? B : A).push(posa.matrix.clone());
    }
    const tinte = () => tinta.set(uno(["#ffffff", "#ffe3b8", "#ffd2b8", "#fff2c9", "#e8f0ff", "#f7c9a8"]));
    scena.add(schiera(casa, A, tinte)); if (B.length) scena.add(schiera(palazzo, B, tinte));
    const c = maglia(chiesa); c.position.set(x, quota(x, z) - 0.3, z); scena.add(c);
  }
}
function alberi(scena, k) {
  const chioma = fondi([["fusto", "#77583f", [0, 1.4, 0], [0.9, 2.8, 0.9]], ["massa", "#5e8f43", [0, 5, 0], [6, 6, 6], undefined, 0.06], ["massa", "#6fa04c", [1.4, 6.8, 0.6], [3.8, 3.8, 3.8], undefined, 0.06]]);
  const abete = fondi([["fusto", "#6d4f38", [0, 1, 0], [0.8, 2, 0.8]], ["cono", "#39663a", [0, 4.6, 0], [5.4, 6, 5.4]], ["cono", "#447544", [0, 8, 0], [3.8, 5, 3.8]]]);
  const posa = new THREE.Object3D(), tinta = new THREE.Color(), gruppi = new Map();
  const pianta = (x, z, m) => {
    if (acqua(x, z) || sgombro(x, z) || CITTA.some(c => Math.hypot(x - c.x, z - c.z) < c.r * 1.08)) return;
    posa.position.set(x, quota(x, z) - 0.6, z); posa.rotation.y = tra(0, 6); posa.scale.setScalar(tra(0.8, 1.7)); posa.updateMatrix();
    const c = (m ? "a" : "c") + Math.floor(x / 1700) + "," + Math.floor(z / 1700);
    if (!gruppi.has(c)) gruppi.set(c, [m ? abete : chioma, []]);
    gruppi.get(c)[1].push(posa.matrix.clone());
  };
  for (let i = 0; i < 70 * k; i++) { const x = tra(-3600, 3600), z = tra(-6500, 12500), r = tra(40, 130); for (let j = 0; j < r * 0.42; j++) { const a = tra(0, 6.283), d = Math.sqrt(sorte()) * r; pianta(x + Math.cos(a) * d, z + Math.sin(a) * d, quota(x, z) > 40); } }
  for (let i = 0; i < 1500 * k; i++) pianta(tra(-2200, 2200), tra(-4000, 8500), false);
  for (let x = -4300; x < 4300; x += 60 / k) pianta(x, fiume(x) + uno([-56, 56]) + tra(-6, 6), false);
  for (const [g, m] of gruppi.values()) scena.add(schiera(g, m, () => tinta.setScalar(tra(0.8, 1.15))));
}
export function nuvole(scena, { quante, basse, alte, scure }) {
  const t = document.createElement("canvas"); t.width = t.height = 256; const c = t.getContext("2d");
  for (let i = 0; i < 46; i++) { const a = tra(0, 6.283), d = tra(0, 62), x = 128 + Math.cos(a) * d * 1.25, y = 138 + Math.sin(a) * d * 0.62, r = tra(22, 48), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "#ffffff42"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  const mappa = new THREE.CanvasTexture(t), gruppo = new THREE.Group();
  for (let i = 0; i < quante; i++) {
    const x = tra(-5200, 5200), z = tra(-6500, 16000), y = tra(basse, alte);
    if (Math.abs(x) < 500 && z < 6500 && z > -2500) continue;                              // la pista si deve vedere
    for (let k = 0; k < 4; k++) {
      const luce = scure ? tra(0.32, 0.5) : tra(0.9, 1), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mappa, color: new THREE.Color(luce, luce * 1.01, luce * 1.04), transparent: true, depthWrite: false, opacity: scure ? 0.85 : 0.8, rotation: tra(-0.3, 0.3) }));
      const l = tra(240, 520); m.scale.set(l, l * 0.62, 1); m.position.set(x + tra(-190, 190), y + tra(-40, 40), z + tra(-160, 160)); gruppo.add(m);
    }
  }
  scena.add(gruppo);
  return gruppo;
}

// ---------- i posti da riconoscere dal finestrino ----------
function meraviglie(scena, grafica) {
  const metti = (pezzi, x, z, k = 1, giro = 0) => { const o = maglia(fondi(pezzi)); o.position.set(x, quota(x, z) - 1, z); o.scale.setScalar(k); o.rotation.y = giro; scena.add(o); return o; };
  // il castello, con torri e mura, sulla sua collinetta
  const T = "#d9c8a4", R = "#b0483a", torre = (x, z, h, r) => [["tondo", T, [x, h / 2, z], [r * 2, h, r * 2], undefined, 0, { s: "pietra" }], ["tondo", T, [x, h, z], [r * 2.35, 2.4, r * 2.35], undefined, 0, { s: "pietra" }], ["cono", R, [x, h + r * 1.7, z], [r * 2.5, r * 3.2, r * 2.5]]];
  metti([["cono", "#7d8a55", [0, -12, 0], [190, 60, 190]], ["tondo", "#8d9a62", [0, 8, 0], [92, 6, 92]], ...[[-28, -28], [28, -28], [-28, 28], [28, 28]].flatMap(([x, z]) => torre(x, z, 36, 6)), ...torre(0, 0, 58, 9), ...torre(-13, 9, 44, 5),
    ...[[0, -28, 56, 3], [0, 28, 56, 3], [-28, 0, 3, 56], [28, 0, 3, 56]].map(([x, z, l, q]) => ["cubo", T, [x, 19, z], [l, 20, q], undefined, 0, { s: "pietra" }]), ["cubo", T, [4, 22, -6], [30, 26, 24], undefined, 0, { s: "pietra" }], ["timpano", R, [4, 35, -6], [32, 12, 26]], ["cubo", "#4a2f1c", [0, 16, 29.8], [9, 13, 1]]], 2750, 8500, 2.6, 0.5);
  // le pale eoliche
  const pale = [];
  for (let i = 0; i < 9; i++) {
    const x = -3500 + (i % 3) * 330 + (i > 5 ? 90 : 0), z = -2650 + Math.floor(i / 3) * 360; metti([["fusto", "#f4f6f8", [0, 45, 0], [5, 92, 5]], ["cubo", "#e6eaee", [0, 91, 0], [5, 5, 12]]], x, z, 1.5);
    const g = new THREE.Group(); g.add(maglia(fondi([["palla", "#d9dee4", [0, 0, 0], [6, 6, 6]], ...[0, 1, 2].map(k => ["cubo", "#ffffff", [Math.sin(k * 2.094) * 24, Math.cos(k * 2.094) * 24, 0], [3.4, 46, 0.8], [0, 0, -k * 2.094]])], false))); g.position.set(x, quota(x, z) + 135, z + 12); g.scale.setScalar(1.5); g.rotation.z = i; scena.add(g); pale.push(g);
  }
  // il cono scuro del vulcano, con le colate di lava
  { const punti = [], tinte = [], facce = [], A = 72, B = 26, col = new THREE.Color();
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const a = i / A * Math.PI * 2, r = j / B * (1120 + Math.sin(a * 5) * 90 + Math.sin(a * 11 + 1) * 50), x = VULCANO.x + Math.cos(a) * r, z = VULCANO.z + Math.sin(a) * r;
      punti.push(x, quota(x, z) + (j === B ? -6 : r < 620 ? 34 : 34 - (r - 620) * 0.054), z);
      const colata = [2.5, 3.25, 3.9, 0.6, 5.3].some((c, k) => r > 120 && r < 760 - k * 90 && Math.abs(Math.atan2(Math.sin(a - c - Math.sin(r / 130 + k) * 0.07), Math.cos(a - c - Math.sin(r / 130 + k) * 0.07))) < 0.05);
      if (r < 150 || colata) col.set(r < 150 ? "#ff7a1f" : r < 420 ? "#ff5a14" : "#d93a10"); else col.set("#4a3f3d").lerp(new THREE.Color("#7a6a55"), Math.min(1, r / 1150) ** 2).multiplyScalar(0.88 + 0.2 * Math.abs(Math.sin(i * 7.3 + j * 3.1)));
      tinte.push(col.r, col.g, col.b);
      if (i < A && j < B) { const p = j * (A + 1) + i, q = p + A + 1; facce.push(p, p + 1, q, p + 1, q + 1, q); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(punti, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(tinte, 3)); g.setIndex(facce); g.computeVertexNormals();
    scena.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: "#2a1008" }))); }
  // il fumo del vulcano
  const fumo = Array.from({ length: 14 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tondino(), color: "#8f8a8c", transparent: true, depthWrite: false })); o.userData.i = i / 14; scena.add(o); return o; });
  const brace = new THREE.Sprite(new THREE.SpriteMaterial({ map: tondino(), color: "#ff5a1f", transparent: true, depthWrite: false, opacity: 0.85 })); brace.position.set(VULCANO.x, 800, VULCANO.z); brace.scale.set(330, 130, 1); scena.add(brace);
  // una barca a vela sul lago e le mongolfiere sopra i campi
  const vele = [[-2300, 4550, 0.4], [-1700, 4900, 2.2], [-2700, 4800, 4]].map(([x, z, g]) => metti([["capsula", "#ffffff", [0, 1.5, 0], [7, 11, 5], [Math.PI / 2, 0, 0]], ["fusto", "#8a6a4c", [0, 16, 0], [0.7, 30, 0.7]], ["piramide", "#ff5a4a", [0, 17, 4], [1, 26, 14]]], x, z, 1.8, g));
  const palloni = [[700, 330, 6300], [-900, 420, 9800], [3700, 460, 6600], [600, 380, 13200], [-2900, 380, 1700], [2250, 930, 14500], [2900, 860, 14900], [1900, 800, 15100], [2600, 1010, 15300], [3300, 960, 14300], [1500, 900, 13900], [2150, 1060, 14950]].map(([x, y, z], i) => { const o = grafica.palloni[i % 3].clone(); o.visible = true; o.scale.setScalar(4.5); o.position.set(x, y, z); o.userData = { y, i }; scena.add(o); return o; });
  // il saluto tagliato nel grano, sotto il sentiero d'arrivo
  const t = document.createElement("canvas"); t.width = 1024; t.height = 256; const mappa = new THREE.CanvasTexture(t); mappa.colorSpace = THREE.SRGBColorSpace; mappa.anisotropy = 8;
  const campo = new THREE.Mesh(new THREE.PlaneGeometry(760, 190).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: mappa, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 })); campo.position.set(-290, 0, 5250); scena.add(campo);
  return {
    saluta(nome) { const c = t.getContext("2d"); c.fillStyle = "#dcb951"; c.fillRect(0, 0, 1024, 256); c.strokeStyle = "#c9a43f"; c.lineWidth = 3; for (let x = 0; x < 1024; x += 14) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); } c.fillStyle = "#5f8a35"; c.textAlign = "center"; c.textBaseline = "middle"; let k = 170; do c.font = `900 ${k -= 6}px system-ui,sans-serif`; while (c.measureText("CIAO " + nome).width > 960); c.fillText("CIAO " + nome, 512, 136); mappa.needsUpdate = true; },
    aggiorna(tempo, dt) {
      pale.forEach((g, i) => g.rotation.z -= dt * (1.1 + (i % 3) * 0.12));
      fumo.forEach(o => { const a = (o.userData.i + tempo * 0.022) % 1; o.position.set(VULCANO.x + a * a * 700 + Math.sin(o.userData.i * 40) * 40, 780 + a * 1000, VULCANO.z + Math.sin(o.userData.i * 25 + tempo * 0.2) * 60); o.scale.setScalar(170 + a * 620); o.material.opacity = Math.min(1, a * 6) * (1 - a) * 0.85; });
      brace.material.opacity = 0.6 + Math.sin(tempo * 3) * 0.2;
      palloni.forEach(o => o.position.y = o.userData.y + Math.sin(tempo * 0.35 + o.userData.i * 2) * 14);
      vele.forEach((o, i) => o.rotation.z = Math.sin(tempo + i) * 0.05);
    } };
}

export function creaMondo(scena, grafica, leggero) {
  terreno(scena, leggero ? 2048 : 4096);
  // prato lontano, oltre il bordo, e monti all'orizzonte che seguono chi vola
  const attorno = new THREE.Mesh(new THREE.CircleGeometry(15500, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#7d9a55" })); attorno.position.y = -14; grafica.cielo.add(attorno);
  catena(grafica.cielo, { raggio: 12600, spessore: 3300, minimo: 250, massimo: 1900, fase: 2.3, materiale: matMontagna({ foschia: 0.66, quotaNeve: 0.45, scala: 0.0016 }) });
  grafica.palloni.forEach(p => p.visible = false);
  // acqua
  const lago = new THREE.Shape(); for (let a = 0; a < 6.283; a += 0.06) { const k = 1 + 0.1 * Math.sin(a * 5); lago.lineTo(Math.cos(a) * LAGO.a * k, -Math.sin(a) * LAGO.b * k); }
  const acq = matAcqua({ fondo: "#15566a", chiaro: "#2f93a0" }); Object.assign(acq, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const l = new THREE.Mesh(new THREE.ShapeGeometry(lago).rotateX(-Math.PI / 2), acq); l.position.set(LAGO.x, -0.15, LAGO.z);
  const v = [], ind = []; let n = 0; for (let x = -4400; x <= 4400; x += 50, n++) { const z = fiume(x), dz = (fiume(x + 5) - z) / 5, k = 38 / Math.hypot(1, dz); v.push(x + dz * k, -0.2, z - k, x - dz * k, -0.2, z + k); if (n) ind.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); fg.setIndex(ind);
  scena.add(l, new THREE.Mesh(fg, acq));
  const campo = aeroporto(scena);
  paesi(scena, leggero ? 0.6 : 1); alberi(scena, leggero ? 0.5 : 1);
  // ponti sul fiume, giusto per dare la misura
  for (const x of [-1300, 1500]) scena.add(maglia(fondi([["cubo", "#b9b2a3", [x, 3, fiume(x)], [12, 1.4, 150]], ["cubo", "#a49d8f", [x, 0.5, fiume(x) - 18], [9, 6, 5]], ["cubo", "#a49d8f", [x, 0.5, fiume(x) + 18], [9, 6, 5]]])));
  // i soccorsi aspettano accanto alla pista
  const mezzi = [["#ffffff", 5], ["#d32f2f", 5], ["#d32f2f", 5], ["#1565c0", 0]].map(([colore, tipo], i) => { const a = creaAuto(colore, tipo); a.scale.setScalar(1.35); a.position.set(66 + i * 9, 0, 420); a.rotation.y = Math.PI / 2; const luce = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: "#2f7dff" })); luce.position.set(0, i < 3 ? 2.7 : 1.7, 0); a.add(luce); a.userData.luce = luce; scena.add(a); return a; });
  return { quota, acqua, campo, mezzi, planata, posti: meraviglie(scena, grafica), citta: creaCitta(scena, quota, acqua, leggero) };
}
