// Modelli 3D condivisi (alberi, edifici, automobili), presi dal gioco della Corsa
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
const materiali = {};
export const materiale = colore => materiali[colore] ??= new THREE.MeshLambertMaterial({ color: colore, side: THREE.DoubleSide });
// ---------- Modelli dello scenario: tanti pezzi fusi in un'unica forma colorata ----------
const cubo = new THREE.BoxGeometry(1, 1, 1);
const cono = new THREE.ConeGeometry(1, 1, 4);
const chioma = new THREE.ConeGeometry(1, 1, 7);
const sasso = new THREE.IcosahedronGeometry(1, 0);
function oggetto(gruppo, forma, colore, x, y, z, l, a, p, giro = 0) {
  const m = new THREE.Mesh(forma, materiale(colore));
  m.scale.set(l, a, p);
  m.position.set(x, y, z);
  m.rotation.y = giro;
  gruppo.add(m);
}
const caso = (da, a) => da + Math.random() * (a - da);
const scegli = elenco => elenco[Math.floor(Math.random() * elenco.length)];

const PEZZI = {
  cubo, tondo: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), fusto: new THREE.CylinderGeometry(0.35, 0.5, 1, 7),
  cono: new THREE.ConeGeometry(0.5, 1, 9), palla: new THREE.IcosahedronGeometry(0.5, 1), sasso: new THREE.IcosahedronGeometry(0.5, 0),
  quadro: new THREE.PlaneGeometry(1, 1), disco: new THREE.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2),
  timpano: (() => {                                   // tetto a due falde: base 1x1, colmo alto 1 lungo z
    const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0, 1, 0.5], d = [-0.5, 0, -0.5], e = [0.5, 0, -0.5], f = [0, 1, -0.5];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, e, d, f, b, e, f, b, f, c, d, a, c, d, c, f].flat(), 3));
    return g;
  })()
};
// pezzo: [forma, colore, [x,y,z], [larghezza,altezza,profondità], [rotazioni], irregolarità]
function fondi(pezzi) {
  const posizioni = [], colori = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), tinta = new THREE.Color();
  for (const [forma, colore, p, scala = [1, 1, 1], giro = [0, 0, 0], irregolare = 0] of pezzi) {
    const g = PEZZI[forma].index ? PEZZI[forma].toNonIndexed() : PEZZI[forma].clone();
    m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...giro)), new THREE.Vector3(...scala));
    const pos = g.getAttribute("position");
    tinta.set(colore);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const quota = v.y;                              // più scuro in basso, più chiaro in alto
      if (irregolare) {
        const n = 1 + irregolare * Math.sin(v.x * 37 + v.y * 53 + v.z * 71);
        v.multiplyScalar(n);
      }
      v.applyMatrix4(m);
      posizioni.push(v.x, v.y, v.z);
      const luce = forma === "quadro" ? 1 : 0.9 + 0.22 * Math.max(-0.5, Math.min(0.5, quota));
      colori.push(tinta.r * luce, tinta.g * luce, tinta.b * luce);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(posizioni, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colori, 3));
  g.computeVertexNormals();
  return g;
}
const matScenario = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const ombra = (l, p = l) => ["disco", "#33502a", [0, 0.02, 0], [l, 1, p]];

function abete(v1, v2) {
  return fondi([ombra(3.6), ["fusto", "#5d4029", [0, 0.8, 0], [0.7, 1.6, 0.7]],
    ["cono", v1, [0, 2.6, 0], [4.2, 3.2, 4.2], [0, 0, 0], 0.06], ["cono", v2, [0, 4.2, 0], [3.3, 2.8, 3.3], [0, 0.5, 0], 0.06],
    ["cono", v1, [0, 5.7, 0], [2.3, 2.4, 2.3], [0, 1, 0], 0.06], ["cono", v2, [0, 6.9, 0], [1.3, 1.6, 1.3]]]);
}
function latifoglia(v1, v2, v3, frutti) {
  const p = [ombra(5), ["fusto", "#6b4a2f", [0, 1.4, 0], [0.8, 2.8, 0.8]], ["fusto", "#6b4a2f", [0.5, 2.8, 0], [0.3, 1.6, 0.3], [0, 0, -0.7]],
    ["palla", v1, [0, 4.4, 0], [4.2, 3.6, 4.2], [0, 0, 0], 0.14], ["palla", v2, [1.4, 3.8, 0.5], [2.8, 2.4, 2.8], [1, 0, 0], 0.16],
    ["palla", v3, [-1.3, 4, -0.4], [2.9, 2.6, 2.9], [0, 2, 0], 0.16], ["palla", v2, [0.2, 5.8, -0.2], [2.6, 2.2, 2.6], [0, 1, 1], 0.16],
    ["palla", v1, [-0.3, 3.7, 1.3], [2.4, 2, 2.4], [2, 0, 0], 0.16]];
  if (frutti) for (let i = 0; i < 14; i++)
    p.push(["sasso", frutti, [Math.cos(i * 2.4) * 2, 3.4 + (i % 5) * 0.55, Math.sin(i * 2.4) * 2], [0.35, 0.35, 0.35]]);
  return fondi(p);
}
const cipresso = () => fondi([ombra(2), ["fusto", "#5d4029", [0, 0.5, 0], [0.4, 1, 0.4]],
  ["palla", "#25583a", [0, 4, 0], [1.7, 6.6, 1.7], [0, 0, 0], 0.07], ["cono", "#2d6944", [0, 6.9, 0], [1, 2, 1]]]);
const cespuglio = (v1, fiore) => fondi([ombra(2.2), ["palla", v1, [0, 0.55, 0], [1.8, 1.2, 1.8], [0, 0, 0], 0.18],
  ["palla", v1, [0.8, 0.4, 0.3], [1.1, 0.9, 1.1], [1, 1, 0], 0.18],
  ...[0, 1, 2, 3, 4, 5].map(i => ["sasso", fiore ?? v1, [Math.cos(i) * 0.75, 0.8 + (i % 3) * 0.15, Math.sin(i * 1.7) * 0.7], [0.22, 0.22, 0.22]])]);
const fiori = () => fondi(Array.from({ length: 26 }, (_, i) => [
  "sasso", ["#ffffff", "#ffd54f", "#ef5350", "#ba68c8"][i % 4], [caso(-2, 2), 0.18, caso(-2, 2)], [0.22, 0.3, 0.22]]));
const roccia = () => fondi([ombra(3), ["sasso", "#8d9097", [0, 0.8, 0], [2.6, 2, 2.3], [0.4, 0.2, 0], 0.2],
  ["sasso", "#a3a6ad", [1.1, 0.4, 0.6], [1.4, 1.1, 1.4], [1, 2, 0], 0.2], ["sasso", "#6f747c", [-1.1, 0.3, -0.3], [1.1, 0.9, 1.3], [2, 0, 1], 0.2]]);
const fieno = () => fondi([ombra(2.4), ["tondo", "#d9b44a", [0, 0.8, 0], [1.6, 1.5, 1.6], [0, 0, Math.PI / 2]],
  ["tondo", "#b58f2f", [0, 0.8, 0], [1.1, 1.54, 1.1], [0, 0, Math.PI / 2]]]);
const recinto = () => fondi([...[-3, 0, 3].map(z => ["cubo", "#8a6842", [0, 0.6, z], [0.18, 1.2, 0.18]]),
  ["cubo", "#a57f52", [0, 0.95, 0], [0.1, 0.14, 6.4]], ["cubo", "#a57f52", [0, 0.55, 0], [0.1, 0.14, 6.4]]]);
const lampione = () => fondi([["fusto", "#5b626b", [0, 3.6, 0], [0.3, 7.2, 0.3]], ["cubo", "#5b626b", [0, 7.2, 0], [2, 0.12, 0.14]],
  ["cubo", "#fff2b0", [0.9, 7.05, 0], [0.7, 0.2, 0.35]], ["cubo", "#fff2b0", [-0.9, 7.05, 0], [0.7, 0.2, 0.35]]]);
const ombrellone = (a, b) => {
  const p = [ombra(3.6), ["fusto", "#eeeeee", [0, 1.2, 0], [0.14, 2.4, 0.14]], ["cubo", b, [1.4, 0.35, 0.4], [0.8, 0.12, 2], [0, 0.3, 0]],
    ["cubo", "#ffffff", [-1.3, 0.35, -0.3], [0.8, 0.12, 2], [0, -0.2, 0]], ["cono", a, [0, 2.45, 0], [3.6, 0.9, 3.6]],
    ["cono", "#ffffff", [0, 2.62, 0], [2.2, 0.62, 2.2]], ["cono", a, [0, 2.86, 0], [0.9, 0.34, 0.9]]];
  return fondi(p);
};

// Edifici: il lato lungo sta sull'asse z, finestre su tutti i lati
function finestra(p, x, y, z, faccia, persiana, accesa) {
  const gira = [0, faccia === "x" ? Math.PI / 2 : 0, 0], fuori = v => faccia === "x" ? [x + Math.sign(x) * v, y, z] : [x, y, z + Math.sign(z) * v];
  const lungo = d => faccia === "x" ? [fuori(0.07)[0], y, z + d] : [x + d, y, fuori(0.07)[2]];
  p.push(["quadro", "#f7f3ea", fuori(0.04), [1.35, 1.85, 1], gira], ["quadro", accesa ? "#ffdf8a" : "#3f6788", fuori(0.06), [1.05, 1.55, 1], gira],
    ["quadro", "#f7f3ea", fuori(0.08), [0.09, 1.55, 1], gira]);
  if (persiana) p.push(["quadro", persiana, lungo(-0.95), [0.5, 1.85, 1], gira], ["quadro", persiana, lungo(0.95), [0.5, 1.85, 1], gira]);
  p.push(["cubo", "#cfc6b8", fuori(0.12).map((c, i) => i === 1 ? y - 1.02 : c), faccia === "x" ? [0.26, 0.14, 1.6] : [1.6, 0.14, 0.26]]);
}
function palazzo({ muro, persiana, tettoColore, piani, largo = 10, lungo = 14, negozio, balconi }) {
  const H = piani * 3 + 0.6, p = [ombra(largo + 3, lungo + 3),
    ["cubo", muro, [0, H / 2, 0], [largo, H, lungo]], ["cubo", "#9c9287", [0, 0.45, 0], [largo + 0.15, 0.9, lungo + 0.15]],
    ["cubo", "#f1ece0", [0, H, 0], [largo + 0.5, 0.3, lungo + 0.5]],
    ["timpano", tettoColore, [0, H + 0.12, 0], [largo + 1.1, 3.2, lungo + 0.7]],
    ["cubo", muro, [largo * 0.2, H + 2.4, lungo * 0.25], [0.9, 2.2, 0.9]], ["cubo", "#5a4a42", [largo * 0.2, H + 3.55, lungo * 0.25], [1.15, 0.2, 1.15]],
    ["cubo", muro, [-largo * 0.18, H + 2.3, -lungo * 0.3], [0.8, 2, 0.8]]];
  for (let piano = negozio ? 1 : 0; piano < piani; piano++) {
    const y = 2 + piano * 3;
    for (const x of [-largo / 2, largo / 2]) for (let z = -lungo / 2 + 2; z <= lungo / 2 - 1.8; z += 3.3) {
      if (piano === 0 && Math.abs(z) < 1.5) continue;            // lì c'è il portone
      finestra(p, x, y, z, "x", persiana, Math.random() < 0.18);
      if (balconi && piano > 0 && piano % 2) p.push(["cubo", "#d8d0c2", [x + Math.sign(x) * 0.55, y - 1.15, z], [1.1, 0.16, 2.3]],
        ["cubo", "#3d434b", [x + Math.sign(x) * 1.05, y - 0.6, z], [0.07, 0.08, 2.3]], ["cubo", "#3d434b", [x + Math.sign(x) * 1.05, y - 0.9, z], [0.05, 0.5, 2.2]],
        ["sasso", "#d84354", [x + Math.sign(x) * 0.8, y - 0.85, z + 0.7], [0.45, 0.45, 0.45]]);
    }
    for (const z of [-lungo / 2, lungo / 2]) for (let x = -largo / 2 + 2.3; x <= largo / 2 - 2; x += 2.9) finestra(p, x, y, z, "z", persiana, false);
  }
  for (let piano = 1; piano < piani; piano++) p.push(["cubo", "#e6ded0", [0, 0.55 + piano * 3, 0], [largo + 0.18, 0.14, lungo + 0.18]]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(["cubo", "#ece5d8", [x * largo / 2, H / 2 + 0.4, z * lungo / 2], [0.35, H - 0.8, 0.35]]);
  for (const x of [-1, 1]) p.push(["cubo", muro, [x * largo * 0.3, H + 1.45, -lungo * 0.1], [1.3, 1.1, 1.4]],
    ["cubo", "#3f6788", [x * (largo * 0.3 + 0.67), H + 1.45, -lungo * 0.1], [0.05, 0.75, 0.9]], ["cubo", tettoColore, [x * largo * 0.3, H + 2.08, -lungo * 0.1], [1.7, 0.18, 1.7]]);
  p.push(["cubo", "#4a4f58", [0, H + 4, lungo * 0.1], [0.08, 1.8, 0.08]], ["cubo", "#4a4f58", [0, H + 4.7, lungo * 0.1], [0.9, 0.07, 0.07]], ["cubo", "#4a4f58", [0, H + 4.35, lungo * 0.1], [0.65, 0.07, 0.07]]);
  for (const x of [-largo / 2, largo / 2]) {
    const d = Math.sign(x);
    if (negozio) {
      for (const z of [-lungo / 4 - 0.6, lungo / 4 + 0.6]) {
        p.push(["quadro", "#2c4a63", [x + d * 0.09, 1.55, z], [lungo / 2.8, 2.1, 1], [0, Math.PI / 2, 0]]);
        for (let k = 0; k < 6; k++) p.push(["cubo", k % 2 ? "#ffffff" : negozio, [x + d * 0.75, 2.95, z - lungo / 5.6 + (k + 0.5) * lungo / 16.8], [1.4, 0.12, lungo / 16.8], [0, 0, -d * 0.3]]);
      }
    }
    p.push(["quadro", "#f7f3ea", [x + d * 0.08, 1.5, 0], [1.9, 3, 1], [0, Math.PI / 2, 0]], ["quadro", "#6b3f2a", [x + d * 0.1, 1.4, 0], [1.4, 2.7, 1], [0, Math.PI / 2, 0]]);
  }
  return fondi(p);
}
function chiesa() {
  const p = [ombra(16, 24), ["cubo", "#e9ddc3", [0, 4.5, 0], [10, 9, 16]], ["timpano", "#b0533c", [0, 9, 0], [11, 3.6, 16.6]],
    ["cubo", "#ddcdae", [0, 10, 11], [4.6, 20, 4.6]], ["cono", "#8f3d2c", [0, 23, 11], [6.4, 6, 6.4], [0, Math.PI / 4, 0]],
    ["cubo", "#f7f3ea", [0, 26.6, 11], [0.2, 1.8, 0.2]], ["cubo", "#f7f3ea", [0, 26.9, 11], [1, 0.2, 0.2]]];
  for (const x of [-1, 1]) {
    for (let z = -5.5; z <= 5.5; z += 3.6) p.push(["quadro", "#6d8fb8", [x * 5.05, 5, z], [1.1, 3.4, 1], [0, Math.PI / 2, 0]],
      ["disco", "#6d8fb8", [x * 5.06, 6.7, z], [1.1, 1, 1.1], [0, 0, Math.PI / 2]]);
    p.push(["quadro", "#4b3426", [x * 2.33, 17.5, 11], [1.5, 2.4, 1], [0, Math.PI / 2, 0]],
      ["disco", "#ffffff", [x * 2.34, 14, 11], [2, 1, 2], [0, 0, Math.PI / 2]], ["cubo", "#222222", [x * 2.36, 14.35, 11], [0.02, 0.8, 0.1]]);
  }
  return fondi(p);
}
function chalet(legno, scuro) {
  const p = [ombra(12, 13), ["cubo", "#8b8580", [0, 0.7, 0], [8.2, 1.4, 10.2]], ["cubo", legno, [0, 3.9, 0], [8, 5, 10]],
    ["timpano", scuro, [0, 6.4, 0], [8.2, 3, 10]], ["timpano", "#5a3525", [0, 6.55, 0], [11, 3.6, 11.4]], ["cubo", "#9a938c", [2, 9.3, 2], [0.9, 2.4, 0.9]]];
  for (const x of [-4, 4]) {
    for (const z of [-2.8, 2.8]) for (const y of [2.7, 5.1]) finestra(p, x, y, z, "x", "#2f6b45", Math.random() < 0.4);
    p.push(["cubo", scuro, [x * 1.2, 3.9, 0], [1.3, 0.18, 9.4]], ["cubo", scuro, [x * 1.33, 4.7, 0], [0.12, 0.14, 9.4]]);
    for (let z = -4.5; z <= 4.5; z += 0.9) p.push(["cubo", scuro, [x * 1.33, 4.3, z], [0.1, 0.8, 0.14]]);
  }
  for (const z of [-5, 5]) for (const x of [-2, 2]) finestra(p, x, 3.6, z, "z", "#2f6b45", false);
  return fondi(p);
}
function palmaModello() {
  const p = [ombra(4)];
  for (let i = 0; i < 6; i++) p.push(["fusto", i % 2 ? "#9a7548" : "#83613b", [i * i * 0.05, 0.6 + i * 1.15, 0], [0.75 - i * 0.05, 1.2, 0.75 - i * 0.05], [0, 0, -i * 0.045]]);
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2, verde = k % 2 ? "#3aa85a" : "#24844a";
    for (const [r, y, pende, l] of [[1.1, 7.6, 0.25, 2.3], [2.8, 7.25, -0.55, 1.9]])
      p.push(["sasso", verde, [1.8 + Math.cos(a) * r, y, -Math.sin(a) * r], [l, 0.14, 0.8 - r * 0.12], [0, a, pende]]);
  }
  for (const [x, z] of [[1.6, 0.3], [2.1, 0], [1.7, -0.35]]) p.push(["palla", "#7a4d22", [x, 6.9, z], [0.55, 0.6, 0.55]]);
  return fondi(p);
}
function barca(vela) {
  return fondi([["cubo", "#ffffff", [0, 0.4, 0], [3, 1.2, 8]], ["cono", "#ffffff", [0, 0.4, -5], [3, 2.4, 1.2], [-Math.PI / 2, 0, 0]],
    ["cubo", "#1f4e8c", [0, -0.1, 0], [3.1, 0.35, 8.1]], ["fusto", "#8a6842", [0, 5, 0], [0.22, 9, 0.22]],
    ["timpano", vela, [0, 2, 1.9], [0.12, 7, 3.6]], ["timpano", "#ffffff", [0, 1.8, -1.6], [0.12, 5.6, 2.6]]]);
}
function rupe() {                                     // montagna vicina: roccia, pascolo in basso e neve in cima
  const g = new THREE.ConeGeometry(1, 1, 22, 14, true).translate(0, 0.5, 0).toNonIndexed();
  const pos = g.getAttribute("position"), colori = [], tinta = new THREE.Color();
  const rumore = (x, y, z) => Math.sin(x * 9 + y * 17) * 0.5 + Math.sin(z * 13 - y * 23) * 0.3 + Math.sin((x - z) * 29 + y * 41) * 0.2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), n = rumore(x, y, z);
    const k = 1 + (y < 0.98 ? n * 0.22 : 0);
    pos.setXYZ(i, x * k, y + n * 0.035 * (y > 0.02 && y < 0.98), z * k);
    tinta.set(y + n * 0.1 > 0.68 ? "#f4f7fb" : y + n * 0.16 > 0.24 ? (n > 0 ? "#8a8d95" : "#6e727b") : (n > 0 ? "#3f6e42" : "#345c39"));
    colori.push(tinta.r, tinta.g, tinta.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colori, 3));
  g.computeVertexNormals();
  return g;
}

const cactus = rami => fondi([ombra(2.4), ["fusto", "#3f8a4a", [0, 2.4, 0], [0.9, 4.8, 0.9]], ["palla", "#3f8a4a", [0, 4.8, 0], [0.64, 0.7, 0.64]],
  ...[[1, 2.2, 1.9], [-1, 3, 1.4]].slice(0, rami).flatMap(([v, y, alto]) => [
    ["cubo", "#37803f", [v * 0.75, y, 0], [1.1, 0.5, 0.5]], ["fusto", "#3f8a4a", [v * 1.25, y + alto / 2, 0], [0.55, alto, 0.55]],
    ["palla", "#3f8a4a", [v * 1.25, y + alto, 0], [0.4, 0.5, 0.4]]])]);
const pietra = () => fondi([ombra(3), ["sasso", "#b8683c", [0, 0.7, 0], [2.6, 1.8, 2.2], [0.4, 0.2, 0], 0.2],
  ["sasso", "#cf8550", [1.2, 0.35, 0.5], [1.3, 1, 1.3], [1, 2, 0], 0.2]]);
const secco = () => fondi(Array.from({ length: 14 }, (_, i) => ["cubo", i % 2 ? "#9a7a45" : "#b89a5c",
  [Math.cos(i * 2.4) * 0.3, 0.45, Math.sin(i * 2.4) * 0.3], [0.07, 1.1, 0.07], [Math.sin(i * 1.7) * 0.8, 0, Math.cos(i * 2.9) * 0.8]]));
const torrione = () => fondi([ombra(16), ["fusto", "#a8522f", [0, 4, 0], [15, 8, 13], [0, 0, 0], 0.08], ["tondo", "#d9824a", [0, 9, 0], [9.5, 2, 8.5], [0, 0.4, 0], 0.08],
  ["fusto", "#b85c34", [0.4, 13, 0], [9, 6, 8], [0, 1, 0], 0.08], ["tondo", "#e39a5c", [0.4, 16.4, 0], [6.8, 0.9, 6.2]]]);

// Arredo dei marciapiedi (il fronte guarda +x)
const panchina = () => fondi([ombra(2.6), ...[-0.8, 0.8].map(z => ["cubo", "#3d434b", [0, 0.28, z], [0.5, 0.55, 0.1]]),
  ["cubo", "#a5713f", [0, 0.58, 0], [0.6, 0.1, 2]], ["cubo", "#a5713f", [-0.3, 1.0, 0], [0.1, 0.45, 2]],
  ["tondo", "#2f6b45", [0, 0.55, 1.7], [0.6, 1.1, 0.6]], ["tondo", "#1d4a2f", [0, 1.13, 1.7], [0.68, 0.1, 0.68]],
  ["cubo", "#b9735a", [0, 0.35, -1.9], [0.8, 0.7, 0.8]], ["palla", "#3f8a3c", [0, 0.95, -1.9], [0.95, 0.8, 0.95], [0, 0, 0], 0.18],
  ...[0, 1, 2, 3].map(i => ["sasso", ["#ff5252", "#ffd54f"][i % 2], [Math.cos(i * 1.6) * 0.35, 1.25, -1.9 + Math.sin(i * 1.6) * 0.35], [0.22, 0.22, 0.22]])]);
const fermata = () => fondi([ombra(3.6), ...[-1.5, 1.5].map(z => ["tondo", "#5b626b", [-0.4, 1.25, z], [0.12, 2.5, 0.12]]),
  ["cubo", "#9fd3ec", [-0.45, 1.35, 0], [0.06, 1.7, 2.9]], ["cubo", "#e53935", [0, 2.56, 0], [1.3, 0.14, 3.4]],
  ["cubo", "#a5713f", [-0.15, 0.55, 0], [0.45, 0.1, 2.4]], ["tondo", "#5b626b", [0.3, 1.3, 2.3], [0.1, 2.6, 0.1]], ["tondo", "#1e63d0", [0.3, 2.7, 2.3], [0.7, 0.08, 0.7], [0, 0, Math.PI / 2]]]);
const dehors = () => fondi([ombra(4), ...[-1.3, 1.3].flatMap((z, n) => [
  ["tondo", "#dddddd", [0, 0.4, z], [0.1, 0.8, 0.1]], ["tondo", "#f4f1ea", [0, 0.82, z], [0.95, 0.07, 0.95]],
  ["tondo", "#eeeeee", [0, 1.5, z], [0.07, 1.4, 0.07]], ["cono", n ? "#1e88e5" : "#e53935", [0, 2.35, z], [2.2, 0.6, 2.2]],
  ...[-0.75, 0.75].flatMap(dz => [["cubo", "#8a5a36", [0, 0.45, z + dz], [0.45, 0.08, 0.45]], ["cubo", "#8a5a36", [0, 0.75, z + dz * 1.3], [0.45, 0.55, 0.07]], ["cubo", "#3d434b", [0, 0.22, z + dz], [0.3, 0.44, 0.3]]])])]);
const mucca = macchia => fondi([ombra(3), ["cubo", "#f4f1ea", [0, 1.05, 0], [0.9, 0.9, 1.8]], ["cubo", macchia, [0.02, 1.2, 0.35], [0.93, 0.5, 0.6]],
  ["cubo", macchia, [-0.02, 0.95, -0.5], [0.93, 0.45, 0.4]], ["cubo", "#f4f1ea", [0, 1.45, -1.15], [0.55, 0.55, 0.65]], ["cubo", "#e8a9a0", [0, 1.3, -1.5], [0.45, 0.28, 0.14]],
  ...[-1, 1].flatMap(l => [["cono", "#d9c9a0", [l * 0.2, 1.85, -1.1], [0.14, 0.3, 0.14]], ["cubo", macchia, [l * 0.38, 1.65, -1.05], [0.24, 0.12, 0.1]],
    ...[-0.65, 0.65].map(z => ["cubo", "#e8e4da", [l * 0.3, 0.32, z], [0.2, 0.65, 0.2]])])]);
const chiosco = tenda => fondi([ombra(7), ["cubo", "#f4e8cd", [0, 1.3, 0], [3.4, 2.6, 4]], ["cubo", "#6b3f2a", [1.75, 1.1, 0], [0.3, 0.14, 3.6]],
  ["cubo", "#33475c", [1.72, 1.75, 0], [0.06, 1.1, 3.2]], ["timpano", tenda, [0, 2.6, 0], [4.6, 1.3, 4.8]],
  ...[0, 1, 2, 3, 4, 5, 6].map(i => ["cubo", i % 2 ? "#ffffff" : tenda, [2.3, 2.45, -1.8 + i * 0.6], [1.2, 0.1, 0.6], [0, 0, -0.3]])]);
const faro = () => fondi([ombra(10), ...[0, 1, 2, 3, 4].map(i => ["tondo", i % 2 ? "#d32f2f" : "#f7f3ea", [0, 2 + i * 4, 0], [5 - i * 0.45, 4, 5 - i * 0.45]]),
  ["tondo", "#3d434b", [0, 20.3, 0], [4, 0.5, 4]], ["tondo", "#ffe27a", [0, 21.4, 0], [2.4, 1.8, 2.4]], ["cono", "#d32f2f", [0, 23.2, 0], [3.4, 1.9, 3.4]]]);
const MODELLI = {
  arredo: [panchina(), fermata(), dehors()], mucca: [mucca("#2b2b2b"), mucca("#8a5030")], chiosco: [chiosco("#e53935"), chiosco("#1e88e5")], faro: [faro()],
  cactus: [cactus(2), cactus(1), cactus(0)], pietra: [pietra(), pietra()], secco: [secco()], torrione: [torrione(), torrione()],
  abete: [abete("#1f5c33", "#2a7040"), abete("#27663a", "#347d48"), abete("#1a4d30", "#23603a")],
  albero: [latifoglia("#3f9447", "#57ab4f", "#347f3d"), latifoglia("#5aa63c", "#77bd46", "#468a34"),
           latifoglia("#2f7d44", "#459556", "#276b3a"), latifoglia("#4a9a40", "#62b04a", "#3c8437", "#e53935"),
           latifoglia("#d99a2b", "#e8b53c", "#c27d22")],
  cipresso: [cipresso()],
  cespuglio: [cespuglio("#3f8a3c"), cespuglio("#4f9e44", "#f48fb1"), cespuglio("#35763a", "#ffffff")],
  fiori: [fiori(), fiori()], roccia: [roccia(), roccia()], fieno: [fieno()], recinto: [recinto()], lampione: [lampione()],
  palazzo: [
    palazzo({ muro: "#f0b64e", persiana: "#2f6b45", tettoColore: "#b9523a", piani: 4, balconi: true }),
    palazzo({ muro: "#d9694a", persiana: "#41603f", tettoColore: "#8f3f30", piani: 3, negozio: "#2e7d32" }),
    palazzo({ muro: "#f0aa9e", persiana: "#7a4a3a", tettoColore: "#a8492f", piani: 4, negozio: "#c62828" }),
    palazzo({ muro: "#f4e8cd", persiana: "#8a5a36", tettoColore: "#c0603f", piani: 5, balconi: true }),
    palazzo({ muro: "#9fc2dd", persiana: "#2f5275", tettoColore: "#6d4a45", piani: 3, balconi: true }),
    palazzo({ muro: "#c9d69a", persiana: "#5d6b34", tettoColore: "#b35a3c", piani: 2, lungo: 11, negozio: "#1565c0" })],
  cascina: [palazzo({ muro: "#e7c992", persiana: "#6b4a2f", tettoColore: "#a94f36", piani: 2, largo: 9, lungo: 16 })],
  villa: [palazzo({ muro: "#fbf7ee", persiana: "#1e88e5", tettoColore: "#d0704a", piani: 2, largo: 9, lungo: 11, balconi: true }),
          palazzo({ muro: "#ffd9b0", persiana: "#2e9e8f", tettoColore: "#c25a3e", piani: 3, largo: 8, lungo: 10, balconi: true }),
          palazzo({ muro: "#bfe3df", persiana: "#ffffff", tettoColore: "#c96a48", piani: 2, largo: 8, lungo: 12, negozio: "#f57c00" })],
  chiesa: [chiesa()], chalet: [chalet("#a5713f", "#6e4526"), chalet("#8c5a34", "#563520")],
  palma: [palmaModello(), palmaModello()],
  ombrellone: [ombrellone("#e53935", "#1e88e5"), ombrellone("#fbc02d", "#e53935"), ombrellone("#1e88e5", "#fbc02d")],
  barca: [barca("#fff3d0"), barca("#ef5350"), barca("#42a5f5")],
  rupe: [rupe()]
};

// Modelli originali: il fianco è un profilo arrotondato, estruso per tutta la larghezza
const lucido = {};
const vernice = colore => lucido[colore] ??= new THREE.MeshPhongMaterial({ color: colore, shininess: 90, specular: "#666666", side: THREE.DoubleSide });
function fianco(punti, larghezza, smusso = 0.12) {
  // ogni punto: [z, y] oppure [z, y, zControllo, yControllo] per una curva; il muso è a z negativa
  const forma = new THREE.Shape();
  forma.moveTo(punti[0][0], punti[0][1]);
  for (const [z, y, cz, cy] of punti.slice(1)) cz === undefined ? forma.lineTo(z, y) : forma.quadraticCurveTo(cz, cy, z, y);
  const g = new THREE.ExtrudeGeometry(forma, { depth: larghezza - smusso * 2, bevelThickness: smusso, bevelSize: smusso, bevelSegments: 3, curveSegments: 8 });
  return g.rotateY(-Math.PI / 2).translate(larghezza / 2 - smusso, 0, 0);
}
const scocca = (muso, coda, cofano, spalla) => [
  [muso, 0.42], [muso + 0.25, cofano, muso - 0.05, cofano - 0.05], [-0.8, spalla, -1.6, cofano + 0.12],
  [coda - 0.45, spalla + 0.02], [coda, 0.75, coda + 0.02, spalla], [coda - 0.1, 0.38, coda, 0.4], [muso + 0.15, 0.36], [muso, 0.42, muso, 0.36]];
const TIPI = [
  { nome: "berlina", scocca: scocca(-2.3, 2.3, 0.82, 1.02),
    vetri: [[-0.95, 0.98], [0.05, 1.55, -0.45, 1.5], [1.6, 1.05, 1.05, 1.58]],
    tetto: [[-0.3, 1.46], [0.9, 1.45, 0.3, 1.66], [0.3, 1.55, 0.6, 1.56], [-0.3, 1.46, 0, 1.55]] },
  { nome: "compatta", scocca: scocca(-2.05, 1.95, 0.85, 1.05),
    vetri: [[-0.9, 1.0], [0, 1.6, -0.4, 1.55], [1.3, 1.6, 0.7, 1.68], [1.8, 1.03, 1.7, 1.45]],
    tetto: [[-0.2, 1.54], [1.3, 1.56, 0.6, 1.74], [1.2, 1.64], [-0.2, 1.54, 0.5, 1.66]] },
  { nome: "suv", scocca: scocca(-2.25, 2.2, 1.02, 1.24),
    vetri: [[-0.95, 1.2], [-0.05, 1.86, -0.5, 1.8], [1.55, 1.82, 0.8, 1.98], [2.0, 1.22, 1.95, 1.65]],
    tetto: [[-0.25, 1.79], [1.55, 1.78, 0.7, 2.02], [1.4, 1.9], [-0.25, 1.79, 0.5, 1.93]] },
  { nome: "coupé", scocca: scocca(-2.35, 2.2, 0.72, 0.96),
    vetri: [[-0.75, 0.92], [0.35, 1.38, -0.15, 1.36], [1.95, 0.99, 1.1, 1.42]],
    tetto: [[0, 1.32], [1.1, 1.29, 0.55, 1.49], [0.5, 1.4], [0, 1.32, 0.25, 1.4]] },
  { nome: "cittadina", scocca: scocca(-1.65, 1.6, 0.9, 1.07),
    vetri: [[-0.95, 1.02], [-0.15, 1.68, -0.55, 1.62], [1.15, 1.68, 0.5, 1.78], [1.48, 1.05, 1.45, 1.5]],
    tetto: [[-0.35, 1.62], [1.15, 1.64, 0.4, 1.84], [1.05, 1.73], [-0.35, 1.62, 0.4, 1.75]] },
  { nome: "furgone", scocca: scocca(-2.35, 2.35, 0.98, 1.2),
    vetri: [[-1.5, 1.15], [-0.7, 2.1, -1.2, 2.0], [2.15, 2.15], [2.28, 1.2, 2.3, 2.0]],
    tetto: [[-0.8, 2.07], [2.15, 2.1, 0.7, 2.34], [2.2, 1.2], [0.3, 1.2], [0.2, 2.05], [-0.8, 2.07]] }
];
for (const t of TIPI) {
  t.geo = { scocca: fianco(t.scocca, 1.96, 0.16), vetri: fianco(t.vetri, 1.68, 0.08), tetto: fianco(t.tetto, 1.76, 0.06) };
  t.muso = t.scocca[0][0] - 0.15;                      // lo smusso sporge oltre il profilo
  t.coda = Math.max(...t.scocca.map(p => p[0])) + 0.15;
}
const gomma = new THREE.CylinderGeometry(0.39, 0.39, 0.3, 18).rotateZ(Math.PI / 2);
const cerchio = new THREE.CylinderGeometry(0.23, 0.23, 0.32, 10).rotateZ(Math.PI / 2);
const palla = new THREE.SphereGeometry(0.5, 14, 10);
const capsula = new THREE.CapsuleGeometry(0.26, 0.45, 4, 10);
function solido(gruppo, forma, m, x, y, z, l = 1, a = 1, p = 1) {
  const o = new THREE.Mesh(forma, typeof m === "string" ? materiale(m) : m);
  o.position.set(x, y, z);
  o.scale.set(l, a, p);
  gruppo.add(o);
  return o;
}
function creaAuto(colore, tipo) {
  const auto = new THREE.Group(), t = TIPI[tipo % TIPI.length], tinta = vernice(colore);
  solido(auto, t.geo.scocca, tinta, 0, 0, 0);
  solido(auto, t.geo.vetri, vernice("#1b2b3d"), 0, 0, 0);
  solido(auto, t.geo.tetto, tinta, 0, 0.07, 0);        // appena sopra i vetri
  for (const x of [-0.9, 0.9]) for (const z of [t.muso + 0.9, t.coda - 0.9]) {
    solido(auto, gomma, "#141414", x, 0.39, z);
    solido(auto, cerchio, "#c9ced6", x, 0.39, z);
  }
  // dietro: fanali, targa e fascia scura; davanti: fari
  for (const x of [-0.66, 0.66]) {
    solido(auto, cubo, "#ff2222", x, 0.87, t.coda + 0.05, 0.46, 0.15, 0.1);
    solido(auto, cubo, "#fff3c4", x, 0.72, t.muso + 0.02, 0.42, 0.14, 0.1);
    solido(auto, palla, tinta, x * 1.62, 1.12, t.vetri[0][0] + 0.15, 0.24, 0.18, 0.3);   // specchietti
  }
  solido(auto, cubo, "#f5f5f5", 0, 0.68, t.coda + 0.06, 0.62, 0.17, 0.08);
  solido(auto, cubo, "#1e2126", 0, 0.45, t.coda - 0.04, 1.7, 0.18, 0.12);
  return auto;
}
function creaMoto(colore) {
  const moto = new THREE.Group(), tinta = vernice(colore);
  for (const z of [-0.78, 0.78]) {
    solido(moto, gomma, "#141414", 0, 0.39, z, 0.55, 1, 1);
    solido(moto, cerchio, "#c9ced6", 0, 0.39, z, 0.58, 1, 1);
  }
  solido(moto, palla, tinta, 0, 0.82, -0.2, 0.52, 0.55, 1.2);          // serbatoio
  solido(moto, palla, tinta, 0, 0.9, 0.62, 0.34, 0.3, 0.8);            // codino
  solido(moto, capsula, "#252a33", 0, 1.38, 0.08).rotation.x = -0.45;  // pilota
  solido(moto, palla, tinta, 0, 1.92, -0.14, 0.46, 0.46, 0.48);        // casco
  for (const x of [-0.19, 0.19]) solido(moto, cubo, "#252a33", x, 0.8, 0.28, 0.14, 0.55, 0.2);
  solido(moto, cubo, "#333333", 0, 1.12, -0.6, 0.85, 0.07, 0.07);      // manubrio
  solido(moto, cubo, "#ff2222", 0, 0.92, 1.03, 0.18, 0.12, 0.06);
  return moto;
}
const coloriTraffico = ["#1f6fd9", "#b8bec6", "#c62828", "#f2f2f2", "#23262b", "#2e7d5b", "#f0a000", "#5e6b7a", "#6a3d9a"];
export { cubo, caso, scegli, fondi, ombra, matScenario, MODELLI, creaAuto, creaMoto, coloriTraffico };
