// Modelli 3D condivisi dai due giochi: alberi con foglie vere, edifici, persone e automobili con carrozzeria modellata.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { STRATO, METRI, RITAGLIO, matOpaco, matFoglie, matMontagna, ombraFoglie } from "./trame.js?v=5";
import { creste } from "./creste.js?v=3";
const materiali = {};
export const materiale = colore => materiali[colore] ??= new THREE.MeshLambertMaterial({ color: colore, side: THREE.DoubleSide });
const cubo = new THREE.BoxGeometry(1, 1, 1);
const chioma = new THREE.ConeGeometry(1, 1, 16);
const tubo = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
function oggetto(gruppo, forma, colore, x, y, z, l, a, p, giro = 0) {
  const m = new THREE.Mesh(forma, materiale(colore));
  m.scale.set(l, a, p);
  m.position.set(x, y, z);
  m.rotation.y = giro;
  m.castShadow = true;
  gruppo.add(m);
}
const caso = (da, a) => da + Math.random() * (a - da);
const scegli = elenco => elenco[Math.floor(Math.random() * elenco.length)];

const PEZZI = {
  cubo, tondo: new THREE.CylinderGeometry(0.5, 0.5, 1, 16), fusto: new THREE.CylinderGeometry(0.35, 0.5, 1, 9),
  cono: new THREE.ConeGeometry(0.5, 1, 14), palla: new THREE.SphereGeometry(0.5, 9, 7), massa: new THREE.IcosahedronGeometry(0.5, 1), sasso: new THREE.IcosahedronGeometry(0.5, 0),
  masso: new THREE.IcosahedronGeometry(0.5, 2), quadro: new THREE.PlaneGeometry(1, 1), disco: new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2),
  capsula: new THREE.CapsuleGeometry(0.5, 1, 2, 7), piramide: new THREE.ConeGeometry(0.5, 1, 4),
  ruota: new THREE.LatheGeometry([[0.62, -0.5], [0.92, -0.5], [1, -0.26], [1, 0.26], [0.92, 0.5], [0.62, 0.5]].map(p => new THREE.Vector2(...p)), 18).rotateZ(Math.PI / 2),
  timpano: (() => {                                   // tetto a due falde: base 1x1, colmo alto 1 lungo z
    const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0, 1, 0.5], d = [-0.5, 0, -0.5], e = [0.5, 0, -0.5], f = [0, 1, -0.5];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, e, d, f, b, e, f, b, f, c, d, a, c, d, c, f].flat(), 3));
    g.computeVertexNormals();
    return g;
  })()
};
// pezzo: [forma, colore, [x,y,z], [larghezza,altezza,profondità], [rotazioni], irregolarità, altro]
// altro: s = trama, v = quanto lo muove il vento, c = centro da cui "guardano" le foglie, assi = direzioni del foglio,
//        u = parte della trama, fine = dettaglio che da lontano si toglie, grosso = ingrandimento nella versione lontana, luce = quanto splende
function unisci(pezzi, terra, lontano) {
  const posizioni = [], normali = [], colori = [], uv = [], strati = [], venti = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), n = new THREE.Vector3(), tinta = new THREE.Color(), S = new THREE.Vector3(), P = new THREE.Vector3();
  let taglio = false;
  for (const [forma, colore, p, scala = [1, 1, 1], giro = [0, 0, 0], irregolare = 0, o = {}] of pezzi.filter(Boolean)) {
    if (lontano && o.fine) continue;
    const g = PEZZI[forma].index ? PEZZI[forma].toNonIndexed() : PEZZI[forma];
    const k = lontano && o.grosso ? o.grosso : 1, strato = STRATO[o.s ?? "bianco"], passo = METRI[o.s ?? "bianco"], intera = forma === "quadro" && !o.piastrella;
    if (strato >= RITAGLIO) taglio = true;
    if (o.assi) q.setFromRotationMatrix(m.makeBasis(...o.assi)); else q.setFromEuler(e.set(...giro));
    m.compose(P.set(...p), q, S.set(scala[0] * k, scala[1] * k, scala[2]));
    const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), tuv = g.getAttribute("uv"), inizio = posizioni.length;
    tinta.set(colore).multiplyScalar(o.luce ?? 1);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
      const quota = v.y;
      if (irregolare) v.multiplyScalar(1 + irregolare * (Math.sin(v.x * 11 + p[0] * 3) * 0.6 + Math.sin(v.y * 13 + v.z * 9 + p[2]) * 0.6 + Math.sin(v.z * 23 + v.x * 17) * 0.4));
      if (intera) uv.push(o.u ? o.u[0] + tuv.getX(i) * (o.u[1] - o.u[0]) : tuv.getX(i), tuv.getY(i));
      else {                                           // la trama segue i metri veri del pezzo
        const a = Math.abs(n.x), b = Math.abs(n.y), c = Math.abs(n.z), x = v.x * scala[0], y = v.y * scala[1], z = v.z * scala[2];
        if (o.s === "tegole") b > 0.02 ? uv.push(z / passo, Math.hypot(scala[0] / 2 - Math.abs(x), y) / passo * -1) : uv.push(x / passo, y / passo);
        else if (b > a && b > c) uv.push(x / passo, z / passo); else if (a > c) uv.push(z / passo, y / passo); else uv.push(x / passo, y / passo);
      }
      v.applyMatrix4(m);
      n.set(n.x / scala[0], n.y / scala[1], n.z / scala[2]).normalize().applyQuaternion(q);
      if (o.c) n.set(v.x - o.c[0], v.y - o.c[1], v.z - o.c[2]).normalize();
      posizioni.push(v.x, v.y, v.z); normali.push(n.x, n.y, n.z);
      const sale = Math.min(1, Math.max(0, v.y / 1.5)), luce = (o.luce ? 1 : terra ? 0.62 + 0.38 * sale * (2 - sale) : 1) * (intera || o.luce ? 1 : 0.96 + 0.1 * Math.max(-0.5, Math.min(0.5, quota)));
      colori.push(tinta.r * luce, tinta.g * luce, tinta.b * luce);
      strati.push(strato); venti.push((o.v ?? 0) * Math.min(1.6, Math.max(0, v.y) / 3));
    }
    if (forma === "masso") for (let i = inizio; i < posizioni.length; i += 9) {         // le rocce hanno facce vere
      const a = new THREE.Vector3(...posizioni.slice(i, i + 3)), b = new THREE.Vector3(...posizioni.slice(i + 3, i + 6)), c = new THREE.Vector3(...posizioni.slice(i + 6, i + 9));
      b.sub(a); c.sub(a); b.cross(c).normalize();
      for (let t = 0; t < 3; t++) { const j = i + t * 3; normali[j] = (normali[j] + b.x * 1.4) / 2; normali[j + 1] = (normali[j + 1] + b.y * 1.4) / 2; normali[j + 2] = (normali[j + 2] + b.z * 1.4) / 2; }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [nome, dati, d] of [["position", posizioni, 3], ["normal", normali, 3], ["color", colori, 3], ["uv", uv, 2], ["strato", strati, 1], ["vento", venti, 1]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(dati, d));
  g.userData.materiale = taglio ? matFoglie : matOpaco;
  return g;
}
function fondi(pezzi, terra = true) {
  const g = unisci(pezzi, terra, false);
  if (pezzi.some(p => p?.[6]?.fine)) g.userData.lontano = unisci(pezzi, terra, true);
  return g;
}
const matScenario = matOpaco;
const ombra = () => null;                              // le ombre ora sono vere: niente più macchie disegnate a terra

// ---------- Alberi ----------
const sfumato = (colore, k) => "#" + new THREE.Color(colore).multiplyScalar(k).getHexString();
function fronde(p, cx, cy, cz, r, verde, quante, centro, vento = 1) {     // un cuore scuro e tanti rametti di foglie attorno
  p.push(["sasso", sfumato(verde, 0.36), [cx, cy, cz], [r * 1.5, r * 1.35, r * 1.5], [0, 0, 0], 0.1, { v: vento, c: centro }]);
  for (let i = 0; i < quante; i++) {
    const y = 1 - 2 * (i + 0.5) / quante, a = i * 2.39996 + cx, s = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * s, y * 0.9, Math.sin(a) * s).normalize();
    const lato = new THREE.Vector3(0, 1, 0).cross(d).normalize(), su = d.clone().cross(lato), t = i * 1.7, ax = lato.clone().multiplyScalar(Math.cos(t)).addScaledVector(su, Math.sin(t)), ay = d.clone().cross(ax);
    const misura = r * (1.35 + 0.35 * Math.sin(i * 5.1));
    p.push(["quadro", sfumato(verde, 0.72 + 0.4 * (y * 0.5 + 0.5) + 0.1 * Math.sin(i * 3.3)), [cx + d.x * r * 0.74, cy + d.y * r * 0.72, cz + d.z * r * 0.74], [misura, misura, 1], undefined, 0,
      { s: "foglie", v: vento * 1.5, c: centro, assi: [ax, ay, d], fine: i % 2 === 1, grosso: 1.4 }]);
  }
}
const tronco = (alto, largo, colore = "#8a6a4c") => ["fusto", colore, [0, alto / 2, 0], [largo, alto, largo], [0, 0, 0], 0, { s: "corteccia", v: 0.2 }];
const ramo = (x, y, z, lungo, largo, gx, gz) => ["fusto", "#80624a", [x, y, z], [largo, lungo, largo], [gx, 0, gz], 0, { s: "corteccia", fine: true }];
function latifoglia(verde, chiome, alto = 2.8, frutti) {
  const c = [0, chiome[0][1] - 0.8, 0], p = [tronco(alto + 1, 0.8), ramo(0.5, alto, 0.1, 2, 0.32, 0.1, -0.6), ramo(-0.45, alto + 0.2, -0.2, 1.8, 0.28, -0.3, 0.6), ramo(0, alto + 0.2, 0.5, 1.7, 0.26, 0.6, 0)];
  for (const [x, y, z, r, k = 1] of chiome) fronde(p, x, y, z, r, sfumato(verde, k), Math.round(5 + r * 4.6), c);
  if (frutti) for (let i = 0; i < 16; i++) p.push(["sasso", frutti, [Math.cos(i * 2.4) * 2.1, 3.3 + (i % 5) * 0.6, Math.sin(i * 2.4) * 2.1], [0.3, 0.3, 0.3], undefined, 0, { fine: true }]);
  return fondi(p);
}
const CHIOME = [
  [[0, 5, 0, 2], [1.5, 4.2, 0.5, 1.45, 0.95], [-1.4, 4.4, -0.4, 1.5, 1.05], [0.1, 6.4, -0.2, 1.35, 1.1], [-0.2, 4, 1.4, 1.3, 0.92], [0.2, 4.2, -1.5, 1.3, 0.95]],
  [[0, 4.6, 0, 2.3], [1.1, 5.7, -0.3, 1.5, 1.08], [-1.2, 5.4, 0.6, 1.5, 1.02], [0.2, 4, 1.7, 1.3, 0.9], [-0.4, 3.9, -1.7, 1.3, 0.92]],
  [[0, 4.4, 0, 1.7], [0.3, 6.3, 0.1, 1.55, 1.05], [-0.2, 8, -0.1, 1.15, 1.12], [1, 5.2, 0.7, 1.15, 0.95], [-1, 5.3, -0.7, 1.15, 0.98]]];   // l'ultimo è alto e snello
function abete(verde, piani = 9, alto = 8.4) {
  const p = [tronco(alto * 0.9, 0.62, "#77583f")];
  for (let k = 0; k < piani; k++) {
    const t = k / (piani - 1), y = 1.5 + (alto - 2.2) * t, r = 2.45 * Math.pow(1 - t, 0.9) + 0.6, n = k < 3 ? 8 : k < 6 ? 6 : 5, tinta = sfumato(verde, 0.72 + 0.5 * t);
    p.push(["cono", sfumato(verde, 0.17 + 0.1 * t), [0, y + 0.45, 0], [r * 1.0, 1.5, r * 1.0], undefined, 0, { v: 0.6 }]);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + k * 0.7, giu = 0.62 - 0.34 * t + 0.08 * Math.sin(i * 7 + k), d = new THREE.Vector3(Math.cos(a) * Math.cos(giu), -Math.sin(giu), Math.sin(a) * Math.cos(giu));
      const lato = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), su = lato.clone().cross(d).multiplyScalar(-1);
      p.push(["quadro", tinta, [d.x * r * 0.5, y + 0.35 + d.y * r * 0.5, d.z * r * 0.5], [r * 1.06, r * 1.0, 1], undefined, 0, { s: "aghi", v: 0.8, c: [0, y - r * 0.9, 0], assi: [d, lato, su], fine: (i + k) % 2 === 1, grosso: 1.3 }]);
    }
  }
  for (const a of [0, 1.57]) p.push(["quadro", sfumato(verde, 1.2), [0, alto - 0.35, 0], [1.9, 0.9, 1], undefined, 0, { s: "aghi", v: 1, c: [0, alto - 3, 0], assi: [new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), new THREE.Vector3(Math.sin(a), 0, -Math.cos(a))] }]);
  return fondi(p);
}
function cipresso(verde = "#8fb872") {
  const p = [tronco(1.4, 0.4)], alto = 8;
  p.push(["massa", sfumato(verde, 0.3), [0, 4.2, 0], [1.35, 7.2, 1.35], undefined, 0.05, { v: 0.7 }]);
  for (let k = 0; k < 22; k++) {
    const t = k / 21, y = 0.9 + t * (alto - 1.2), r = 0.62 * Math.pow(Math.sin(Math.PI * (0.16 + t * 0.8)), 0.7), a = k * 2.4, d = new THREE.Vector3(Math.cos(a), 0.25, Math.sin(a)).normalize(), lato = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    p.push(["quadro", sfumato(verde, 0.75 + 0.35 * t), [Math.cos(a) * r, y, Math.sin(a) * r], [1.25, 1.9, 1], undefined, 0, { s: "foglie", v: 0.9, c: [0, y - 0.6, 0], assi: [lato, d.clone().cross(lato), d], fine: k % 2 === 1, grosso: 1.3 }]);
  }
  return fondi(p);
}
const croce = (strato, colore, x, z, largo, alto, giro, vento = 1.2) => [0, Math.PI / 2].map(a => { const c = Math.cos(giro + a), s = Math.sin(giro + a);
  return ["quadro", colore, [x, alto * 0.48, z], [largo, alto, 1], undefined, 0, { s: strato, v: vento * 2.5, c: [x, -3, z], assi: [new THREE.Vector3(c, 0, s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-s, 0, c)] }]; });
function cespuglio(verde, fiore) {
  const p = [];
  fronde(p, 0, 0.6, 0, 0.95, verde, 9, [0, -0.2, 0]); fronde(p, 0.85, 0.45, 0.3, 0.7, sfumato(verde, 0.92), 7, [0.5, -0.2, 0]); fronde(p, -0.7, 0.42, -0.35, 0.65, sfumato(verde, 1.08), 7, [-0.4, -0.2, 0]);
  if (fiore) for (let i = 0; i < 18; i++) p.push(["sasso", fiore, [Math.cos(i * 2.4) * (0.5 + (i % 4) * 0.22), 0.75 + (i % 5) * 0.14, Math.sin(i * 2.4) * (0.5 + (i % 3) * 0.24)], [0.16, 0.16, 0.16], undefined, 0, { fine: true }]);
  return fondi(p);
}
const fiori = () => fondi(Array.from({ length: 13 }, (_, i) => croce(i % 3 ? "fiori" : "ciuffo", i % 3 ? "#ffffff" : "#b9d08a", caso(-2, 2), caso(-2, 2), caso(0.8, 1.2), caso(0.5, 0.85), i)).flat());
// una zolla di prato con tanti ciuffi: si semina vicino alla strada
const zolla = () => fondi(Array.from({ length: 22 }, (_, i) => croce(i % 9 === 4 ? "fiori" : "ciuffo", i % 9 === 4 ? "#ffffff" : scegli(["#b7cc82", "#c9d58c", "#a5bf76", "#d2d08a"]), caso(-2.4, 2.4), caso(-2.4, 2.4), caso(0.8, 1.3), caso(0.35, 0.75), i * 1.3)).flat());
const roccia = (a = "#a5a49e", b = "#8c8d8c") => fondi([["masso", a, [0, 0.6, 0], [2.7, 2, 2.3], [0.4, 0.2, 0], 0.13, { s: "roccia" }], ["masso", b, [1.15, 0.3, 0.6], [1.5, 1.2, 1.4], [1, 2, 0], 0.14, { s: "roccia", fine: true }],
  ["masso", b, [-1.1, 0.25, -0.35], [1.2, 0.9, 1.3], [2, 0, 1], 0.14, { s: "roccia", fine: true }], ...croce("ciuffo", "#a9c07a", 1.3, -0.7, 0.9, 0.6, 1), ...croce("ciuffo", "#a9c07a", -0.9, 0.9, 0.9, 0.55, 2)]);
const fieno = () => fondi([["tondo", "#e0c06a", [0, 0.8, 0], [1.6, 1.5, 1.6], [0, 0, Math.PI / 2], 0, { s: "erba" }], ["tondo", "#b99643", [0, 0.8, 0], [1.1, 1.53, 1.1], [0, 0, Math.PI / 2]], ["tondo", "#e0c06a", [0, 0.8, 0], [0.6, 1.56, 0.6], [0, 0, Math.PI / 2]]]);
const recinto = () => fondi([...[-3, 0, 3].map(z => ["cubo", "#a98a68", [0, 0.62, z], [0.17, 1.25, 0.17], undefined, 0, { s: "legno" }]),
  ...[1.0, 0.6, 0.25].map(y => ["cubo", "#b99a76", [0.09, y, 0], [0.06, 0.15, 6.4], undefined, 0, { s: "legno" }])]);
const lampione = () => fondi([["fusto", "#3b4149", [0, 3.4, 0], [0.24, 6.8, 0.24]], ["tondo", "#3b4149", [0, 0.35, 0], [0.42, 0.7, 0.42]], ["tondo", "#3b4149", [0, 1, 0], [0.3, 0.12, 0.3]],
  ...[-1, 1].flatMap(l => [["tondo", "#3b4149", [l * 0.55, 6.95, 0], [0.1, 1.2, 0.1], [0, 0, l * 1.25]], ["cubo", "#2f343b", [l * 1.3, 7.12, 0], [1, 0.12, 0.36], [0, 0, l * 0.08]], ["cubo", "#fff3cf", [l * 1.32, 7.04, 0], [0.8, 0.05, 0.26], [0, 0, l * 0.08], 0, { luce: 3 }]])]);
function ombrellone(a, b) {
  const p = [["fusto", "#eeeeee", [0, 1.2, 0], [0.12, 2.4, 0.12]]];
  for (const [x, z, g, c] of [[1.4, 0.4, 0.3, b], [-1.3, -0.3, -0.2, "#ffffff"]]) p.push(["cubo", "#c79a63", [x, 0.28, z], [0.8, 0.08, 1.9], [0, g, 0], 0, { s: "legno" }], ["cubo", c, [x, 0.36, z + 0.25], [0.74, 0.08, 1.3], [0, g, 0]], ["cubo", c, [x + Math.sin(g) * -0.7, 0.62, z - 0.72], [0.74, 0.08, 0.75], [0.75, g, 0]]);
  p.push(["cono", a, [0, 2.5, 0], [3.7, 0.85, 3.7]], ["cono", "#ffffff", [0, 2.66, 0], [2.5, 0.6, 2.5]], ["cono", a, [0, 2.8, 0], [1.3, 0.36, 1.3]], ["palla", "#ffffff", [0, 3, 0], [0.16, 0.16, 0.16]]);
  return fondi(p);
}

// ---------- Edifici: il lato lungo sta sull'asse z, finestre su tutti i lati ----------
const GX = [0, Math.PI / 2, 0];
function finestra(p, x, y, z, faccia, persiana, accesa, alta = 1.95) {
  const d = Math.sign(faccia === "x" ? x : z), suX = faccia === "x", gira = suX ? [0, d * Math.PI / 2, 0] : [0, d > 0 ? 0 : Math.PI, 0];
  const a = (fuori, lungo = 0, su = 0) => suX ? [x + d * fuori, y + su, z + lungo] : [x + lungo, y + su, z + d * fuori], misura = (l, h, s) => suX ? [s, h, l] : [l, h, s];
  p.push(["quadro", "#ffffff", a(0.03), [1.4, alta, 1], gira, 0, { s: accesa ? "finestraAccesa" : "finestra" }]);
  if (persiana) for (const l of [-1.02, 1.02]) p.push(["quadro", persiana, a(0.09, l), [0.62, alta, 1], gira, 0, { s: "persiana" }]);
  p.push(["cubo", "#e6dfd0", a(0.12, 0, -alta / 2 - 0.06), misura(1.7, 0.12, 0.28), undefined, 0, { fine: true }], ["cubo", "#ece5d6", a(0.07, 0, alta / 2 + 0.1), misura(1.75, 0.16, 0.18), undefined, 0, { fine: true }]);
}
function balcone(p, x, y, z, d, largo, moderno) {
  p.push(["cubo", "#dcd5c7", [x + d * 0.6, y - 1.1, z], [1.2, 0.16, largo]]);
  if (moderno) p.push(["cubo", "#a9c3cf", [x + d * 1.16, y - 0.55, z], [0.05, 0.95, largo]], ["cubo", "#3a4048", [x + d * 1.16, y - 0.05, z], [0.09, 0.07, largo]]);
  else {
    p.push(["cubo", "#2e333a", [x + d * 1.14, y - 0.12, z], [0.07, 0.07, largo]], ["cubo", "#2e333a", [x + d * 1.14, y - 0.95, z], [0.05, 0.05, largo]]);
    for (let k = 0; k <= 6; k++) p.push(["cubo", "#2e333a", [x + d * 1.14, y - 0.55, z - largo / 2 + k * largo / 6], [0.04, 0.85, 0.04], undefined, 0, { fine: true }]);
    for (const l of [-1, 1]) p.push(["cubo", "#2e333a", [x + d * 0.6, y - 0.12, z + l * largo / 2], [1.1, 0.06, 0.06], undefined, 0, { fine: true }]);
  }
  if (!moderno && Math.random() < 0.7) {                // gerani
    p.push(["cubo", "#a4563a", [x + d * 1.02, y - 0.9, z], [0.24, 0.24, largo * 0.8], undefined, 0, { fine: true }]);
    const tinta = scegli(["#e0405a", "#f06292", "#ff7043"]);
    for (let k = 0; k < 7; k++) p.push(["sasso", k % 3 ? tinta : "#5f8f45", [x + d * 1.04, y - 0.7 + (k % 2) * 0.05, z - largo * 0.34 + k * largo * 0.113], [0.4, 0.36, 0.5], [k, k * 2, 0], 0, { fine: true }]);
  }
}
function tetto(p, largo, lungo, H, colore, alto = 3) {
  p.push(["cubo", "#efe8da", [0, H + 0.05, 0], [largo + 0.6, 0.35, lungo + 0.6]], ["timpano", "#e7dfcf", [0, H + 0.2, 0], [largo, alto, lungo]],
    ["timpano", colore, [0, H + 0.22, 0], [largo + 1.4, alto + 0.32, lungo + 1.1], undefined, 0, { s: "tegole" }], ["cubo", sfumato(colore, 0.7), [0, H + alto + 0.52, 0], [0.36, 0.2, lungo + 1.1], undefined, 0, { fine: true }]);
  for (const l of [-1, 1]) p.push(["tondo", "#8b6a55", [l * (largo / 2 + 0.72), H + 0.2, 0], [0.2, lungo + 1.1, 0.2], [Math.PI / 2, 0, 0], 0, { fine: true }], ["tondo", "#8b6a55", [l * (largo / 2 + 0.09), H / 2, lungo / 2 - 0.25], [0.13, H, 0.13], undefined, 0, { fine: true }]);
}
function comignolo(p, x, y, z) {
  p.push(["cubo", "#c9b7a2", [x, y, z], [0.85, 2.2, 0.85], undefined, 0, { s: "pietra" }], ["cubo", "#8d5a44", [x, y + 1.2, z], [1.1, 0.16, 1.1]], ["cubo", "#8d5a44", [x, y + 1.45, z], [0.6, 0.35, 0.6], undefined, 0, { fine: true }]);
}
function palazzo({ muro, persiana, tettoColore, piani, largo = 10, lungo = 14, negozio, balconi }) {
  const H = piani * 3 + 0.6, p = [["cubo", muro, [0, H / 2, 0], [largo, H, lungo], undefined, 0, { s: "intonaco" }], ["cubo", "#c3b8a6", [0, 0.45, 0], [largo + 0.16, 0.9, lungo + 0.16], undefined, 0, { s: "pietra" }]];
  tetto(p, largo, lungo, H, tettoColore);
  comignolo(p, largo * 0.22, H + 2.3, lungo * 0.27); comignolo(p, -largo * 0.2, H + 2.2, -lungo * 0.3);
  for (let piano = negozio ? 1 : 0; piano < piani; piano++) {
    const y = 2.05 + piano * 3;
    for (const x of [-largo / 2, largo / 2]) for (let z = -lungo / 2 + 2, i = 0; z <= lungo / 2 - 1.8; z += 3.3, i++) {
      if (piano === 0 && Math.abs(z) < 1.5) continue;            // lì c'è il portone
      finestra(p, x, y, z, "x", persiana, Math.random() < 0.14);
      if (balconi && piano > 0 && (piano + i) % 2) balcone(p, x, y, z, Math.sign(x), 2.7);
    }
    for (const z of [-lungo / 2, lungo / 2]) for (let x = -largo / 2 + 2.2; x <= largo / 2 - 1.9; x += 2.9) finestra(p, x, y, z, "z", persiana, false);
  }
  for (let piano = 1; piano < piani; piano++) p.push(["cubo", "#efe7d8", [0, 0.55 + piano * 3, 0], [largo + 0.2, 0.16, lungo + 0.2], undefined, 0, { fine: true }]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(["cubo", "#e9e1d2", [x * largo / 2, H / 2 + 0.4, z * lungo / 2], [0.42, H - 0.8, 0.42], undefined, 0, { s: "pietra" }]);
  for (const x of [-1, 1]) p.push(["cubo", muro, [x * largo * 0.29, H + 1.5, -lungo * 0.08], [1.5, 1.25, 1.5], undefined, 0, { s: "intonaco" }], ["quadro", "#ffffff", [x * (largo * 0.29 + 0.77), H + 1.55, -lungo * 0.08], [1, 0.95, 1], [0, x * Math.PI / 2, 0], 0, { s: "finestra" }],
    ["cubo", sfumato(tettoColore, 0.9), [x * largo * 0.3, H + 2.2, -lungo * 0.08], [2, 0.14, 1.95], [0, 0, -x * 0.12]]);
  p.push(["tondo", "#59616b", [largo * 0.3, H + 3.4, -lungo * 0.3], [0.06, 2.2, 0.06], undefined, 0, { fine: true }], ["disco", "#e8ebee", [largo * 0.3, H + 3.9, -lungo * 0.3], [0.9, 1, 0.9], [1.1, 0.6, 0], 0, { fine: true }]);
  for (const x of [-largo / 2, largo / 2]) {
    const d = Math.sign(x), g = [0, d * Math.PI / 2, 0];
    if (negozio) for (const z of [-lungo / 4 - 0.6, lungo / 4 + 0.6]) {
      const l = lungo / 2.7;
      p.push(["quadro", "#ffffff", [x + d * 0.1, 1.5, z], [l, 2.5, 1], g, 0, { s: "vetrina" }], ["cubo", sfumato(negozio, 0.8), [x + d * 0.12, 3.02, z], [0.2, 0.5, l + 0.2]]);
      for (let k = 0; k < 8; k++) p.push(["cubo", k % 2 ? "#f6f2ea" : negozio, [x + d * 0.85, 2.72, z - l / 2 + (k + 0.5) * l / 8], [1.55, 0.05, l / 8], [0, 0, -d * 0.36], 0, {}], ["cubo", k % 2 ? "#f6f2ea" : negozio, [x + d * 1.58, 2.34, z - l / 2 + (k + 0.5) * l / 8], [0.04, 0.28, l / 8], undefined, 0, { fine: true }]);
    }
    p.push(["quadro", "#ffffff", [x + d * 0.11, 1.5, 0], [1.9, 3, 1], g, 0, { s: "porta" }], ["cubo", "#e6dfd0", [x + d * 0.4, 0.08, 0], [0.9, 0.16, 2.3]], ["cubo", "#e6dfd0", [x + d * 0.3, 3.1, 0], [0.6, 0.16, 2.3]]);
  }
  return fondi(p);
}
function moderno({ muro, legno, piani, largo = 10, lungo = 14 }) {       // condominio nuovo: vetro, legno e tetto piano
  const H = piani * 3.1 + 0.5, p = [["cubo", muro, [0, H / 2, 0], [largo, H, lungo], undefined, 0, { s: "intonaco" }], ["cubo", "#5b6169", [0, 0.3, 0], [largo + 0.14, 0.6, lungo + 0.14], undefined, 0, { s: "pietra" }],
    ["cubo", legno, [0, H / 2 + 0.2, -lungo * 0.28], [largo + 0.24, H + 0.4, 3.1], undefined, 0, { s: "legno" }], ["cubo", "#eceff1", [0, H + 0.2, 0], [largo + 0.5, 0.4, lungo + 0.5]], ["cubo", "#6b7178", [0, H + 0.42, 0], [largo - 0.3, 0.05, lungo - 0.3], undefined, 0, { s: "asfalto" }],
    ["cubo", "#dfe3e6", [-1.5, H + 1.4, -lungo * 0.28], [3.4, 2, 3], undefined, 0, { s: "intonaco" }]];
  for (let k = 0; k < 4; k++) p.push(["cubo", "#1c3358", [largo * 0.2, H + 0.95, k * 1.7 - 0.6], [3, 0.07, 1.5], [0, 0, 0.35]], ["cubo", "#c9d0d6", [largo * 0.2, H + 0.9, k * 1.7 - 0.6], [3.1, 0.05, 1.58], [0, 0, 0.35], 0, { fine: true }]);
  for (let piano = 0; piano < piani; piano++) {
    const y = 1.95 + piano * 3.1;
    for (const x of [-largo / 2, largo / 2]) {
      const d = Math.sign(x);
      for (const z of [0.4, 3.6, lungo / 2 - 1.6]) if (piano || z > 1) finestra(p, x, y, z, "x", null, Math.random() < 0.16, 2.2);
      if (piano) balcone(p, x, y, lungo * 0.2, d, 7.4, true);
      p.push(["quadro", "#ffffff", [x + d * 0.17, y, -lungo * 0.28], [1.5, 2.2, 1], [0, d * Math.PI / 2, 0], 0, { s: "finestra" }]);
    }
    for (const z of [-lungo / 2, lungo / 2]) for (const x of [-2.4, 2.4]) finestra(p, x, y, z, "z", null, false, 2.2);
  }
  for (const d of [-1, 1]) p.push(["quadro", "#dfe8ee", [d * (largo / 2 + 0.12), 1.6, 0.4], [2, 2.9, 1], [0, d * Math.PI / 2, 0], 0, { s: "porta" }], ["cubo", "#3a4048", [d * (largo / 2 + 0.8), 3.15, 0.4], [1.7, 0.14, 3]]);
  return fondi(p);
}
function chiesa() {
  const p = [["cubo", "#eadfc8", [0, 4.5, 0], [10, 9, 16], undefined, 0, { s: "intonaco" }], ["cubo", "#c9bda6", [0, 0.6, 0], [10.3, 1.2, 16.3], undefined, 0, { s: "pietra" }], ["cubo", "#dccfb4", [0, 10, 11], [4.6, 20, 4.6], undefined, 0, { s: "pietra" }],
    ["piramide", "#a5563e", [0, 23.2, 11], [6.9, 6, 6.9], [0, Math.PI / 4, 0], 0, { s: "tegole" }], ["cubo", "#f1ebdd", [0, 20, 11], [5.1, 0.5, 5.1]], ["cubo", "#f1ebdd", [0, 15.4, 11], [4.9, 0.3, 4.9]],
    ["cubo", "#e8c45a", [0, 27, 11], [0.16, 1.9, 0.16]], ["cubo", "#e8c45a", [0, 27.3, 11], [0.9, 0.16, 0.16]], ["quadro", "#ffffff", [0, 1.9, 13.35], [2, 3.6, 1], [0, 0, 0], 0, { s: "porta" }]];
  tetto(p, 10, 16, 9, "#b86547", 3.6);
  for (const x of [-1, 1]) {
    for (let z = -5.5; z <= 5.5; z += 3.6) p.push(["quadro", "#9fc0ff", [x * 5.06, 5, z], [1.2, 3.6, 1], [0, x * Math.PI / 2, 0], 0, { s: "finestra" }], ["cubo", "#d8ccb4", [x * 5.3, 3.6, z + 1.8], [0.7, 7.2, 0.8], undefined, 0, { s: "pietra" }]);
    p.push(["quadro", "#3a2d24", [x * 2.33, 17.8, 11], [1.6, 2.8, 1], GX], ["disco", "#fbf8ef", [x * 2.35, 13.6, 11], [2.2, 1, 2.2], [0, 0, Math.PI / 2]], ["cubo", "#222222", [x * 2.38, 14, 11], [0.03, 0.85, 0.1]], ["cubo", "#222222", [x * 2.38, 13.6, 11.3], [0.03, 0.1, 0.6]]);
  }
  return fondi(p);
}
function chalet(legno, scuro) {
  const p = [["cubo", "#b9b3aa", [0, 0.7, 0], [8.2, 1.4, 10.2], undefined, 0, { s: "pietra" }], ["cubo", legno, [0, 3.9, 0], [8, 5, 10], undefined, 0, { s: "legno" }], ["timpano", legno, [0, 6.4, 0], [8, 3, 10], undefined, 0, { s: "legno" }],
    ["timpano", "#6f5445", [0, 6.6, 0], [11.4, 3.7, 12], undefined, 0, { s: "legno" }], ["cubo", scuro, [0, 10.25, 0], [0.4, 0.2, 12.1]]];
  comignolo(p, 2, 9.2, 2);
  for (const z of [-1, 1]) for (const l of [-1, 1]) p.push(["cubo", scuro, [l * 2.75, 8.4, z * 5.95], [6.6, 0.3, 0.16], [0, 0, -l * 0.575]]);
  for (const x of [-4, 4]) {
    for (const z of [-2.8, 2.8]) for (const y of [2.7, 5.15]) finestra(p, x, y, z, "x", "#4c7a55", Math.random() < 0.4, 1.7);
    p.push(["cubo", scuro, [x * 1.2, 3.7, 0], [1.5, 0.16, 9.6], undefined, 0, { s: "legno" }], ["cubo", scuro, [x * 1.37, 4.65, 0], [0.12, 0.14, 9.6]]);
    for (let z = -4.6; z <= 4.6; z += 0.66) p.push(["cubo", scuro, [x * 1.37, 4.2, z], [0.08, 0.9, 0.2], undefined, 0, { fine: true }]);
    for (const z of [-3, 0, 3]) p.push(["cubo", "#8a4a30", [x * 1.42, 4.75, z], [0.26, 0.22, 1.6], undefined, 0, { fine: true }], ["massa", scegli(["#e53950", "#ff5c8a"]), [x * 1.42, 4.98, z], [0.42, 0.4, 1.7], undefined, 0.15]);
  }
  for (const z of [-5, 5]) { for (const x of [-2.2, 2.2]) finestra(p, x, 3.6, z, "z", "#4c7a55", false, 1.7); finestra(p, 0, 6.6, z, "z", null, true, 1.4); }
  for (let k = 0; k < 8; k++) p.push(["tondo", "#b48a5c", [-3.4 + (k % 4) * 0.42, 0.24 + Math.floor(k / 4) * 0.4, 5.6], [0.4, 1, 0.4], [Math.PI / 2, 0, 0], 0, { s: "corteccia", fine: true }]);   // catasta di legna
  return fondi(p);
}
function palmaModello(curva = 1) {
  const p = [], cima = [1.75 * curva, 7.3, 0];
  for (let i = 0; i < 8; i++) { const t = i / 7; p.push(["fusto", i % 2 ? "#a98d68" : "#97795a", [cima[0] * t * t, 0.5 + i * 0.95, 0], [0.62 - t * 0.2, 1.1, 0.62 - t * 0.2], [0, 0, -t * 0.42 * curva], 0, { s: "corteccia", v: 0.15 }]); }
  for (let k = 0; k < 13; k++) {
    const a = k * 2.39996, su = 0.75 - (k / 13) * 0.95, lungo = 2.1, lato = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    let q = new THREE.Vector3(...cima), pende = su;
    for (let s = 0; s < 3; s++) {                                       // ogni fronda si piega sotto il suo peso
      const d = new THREE.Vector3(Math.cos(a) * Math.cos(pende), Math.sin(pende), Math.sin(a) * Math.cos(pende)), l = lungo * (s === 2 ? 0.75 : 0.72), m = q.clone().addScaledVector(d, l / 2);
      p.push(["quadro", sfumato("#cfe39a", 0.75 + 0.3 * (su + 0.2)), [m.x, m.y, m.z], [l * 1.03, 1.75, 1], undefined, 0, { s: "palma", u: [s / 3, (s + 1) / 3], v: 0.7 + s * 0.5, c: [cima[0], cima[1] - 3, 0], assi: [d, lato, lato.clone().cross(d).multiplyScalar(-1)] }]);
      q.addScaledVector(d, l); pende -= 0.55;
    }
  }
  for (const [x, z] of [[-0.1, 0.35], [0.3, 0], [-0.1, -0.35], [-0.35, 0.05]]) p.push(["palla", "#8a5a2c", [cima[0] + x, 6.95, z], [0.42, 0.46, 0.42], undefined, 0, { fine: true }]);
  return fondi(p);
}
function barca(vela) {
  return fondi([["capsula", "#fbfbfb", [0, 0.35, 0], [2.7, 4.2, 1.3], [Math.PI / 2, 0, 0]], ["cubo", "#c99b62", [0, 0.98, 0.4], [2.1, 0.08, 5.6], undefined, 0, { s: "legno" }], ["cubo", "#f1f4f6", [0, 1.35, -0.4], [1.5, 0.75, 2.4]], ["cubo", "#22303c", [0, 1.42, -0.4], [1.54, 0.3, 1.9]],
    ["capsula", "#1f4e8c", [0, 0.1, 0], [2.78, 4.24, 1.1], [Math.PI / 2, 0, 0]], ["fusto", "#dfe4e8", [0, 5.6, 0], [0.18, 10, 0.18]], ["timpano", vela, [0.05, 1.9, 1.95], [0.1, 7.6, 3.8]], ["timpano", "#ffffff", [-0.05, 1.8, -1.7], [0.1, 6, 2.8]]], false);
}
function rupe(fase = 0) {                              // montagna vicina: rilievo a creste, il colore lo mette il materiale
  const RAGGI = 40, FILE = 16, v = [], indici = [], alt = [];
  for (let j = 0; j <= FILE; j++) for (let i = 0; i <= RAGGI; i++) {
    const a = i % RAGGI / RAGGI * Math.PI * 2, r = 1 - j / FILE, x = Math.cos(a) * r, z = Math.sin(a) * r, n = creste(x * 1.7 + 5 + fase, z * 1.7 + fase * 2, 3);
    const y = Math.max(0, Math.pow(1 - r, 0.95) * (0.58 + 0.46 * n) + (n - 0.45) * 0.42 * Math.sin(Math.PI * r));
    v.push(x * (1 + 0.13 * Math.sin(a * 3 + fase)), j ? y : -0.06, z * (1 + 0.1 * Math.cos(a * 4 + fase))); alt.push(Math.min(1, y));
  }
  for (let j = 0; j < FILE; j++) for (let i = 0; i < RAGGI; i++) { const a = j * (RAGGI + 1) + i, b = a + RAGGI + 1; indici.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("alt", new THREE.Float32BufferAttribute(alt, 1));
  g.setIndex(indici); g.computeVertexNormals();
  const n = g.getAttribute("normal");
  for (let j = 0; j <= FILE; j++) { const a = j * (RAGGI + 1), b = a + RAGGI, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const i of [a, b]) n.setXYZ(i, x / l, y / l, z / l); }
  g.userData.materiale = matRupe; g.userData.monte = true;
  return g;
}
const matRupe = matMontagna({ nebbia: true, quotaNeve: 0.66, scala: 0.035 });

const cactus = rami => fondi([["capsula", "#5d9a55", [0, 2.4, 0], [0.8, 2.4, 0.8], undefined, 0, { s: "corteccia" }],
  ...[[1, 2.2, 1.9], [-1, 3, 1.4]].slice(0, rami).flatMap(([v, y, alto]) => [
    ["capsula", "#55904d", [v * 0.7, y, 0], [0.42, 0.7, 0.42], [0, 0, Math.PI / 2], 0, { s: "corteccia" }], ["capsula", "#5d9a55", [v * 1.2, y + alto / 2, 0], [0.48, alto * 0.62, 0.48], undefined, 0, { s: "corteccia" }],
    ["massa", "#ff6f91", [v * 1.2, y + alto + 0.1, 0], [0.24, 0.2, 0.24], undefined, 0, { fine: true }]]), ["massa", "#ff6f91", [0, 4.85, 0], [0.34, 0.26, 0.34], undefined, 0, { fine: true }]]);
const secco = () => fondi(Array.from({ length: 5 }, (_, i) => croce("ciuffo", i % 2 ? "#ffc98a" : "#ffdba0", Math.cos(i * 2.4) * 0.5, Math.sin(i * 2.4) * 0.5, 1.2, 1, i)).flat());
const torrione = () => fondi([["masso", "#c0643c", [0, 3.6, 0], [17, 10, 15], [0, 0.3, 0], 0.07, { s: "roccia" }], ["masso", "#d98a55", [0.4, 9, 0.2], [12, 6, 10.5], [0, 1, 0], 0.07, { s: "roccia" }], ["masso", "#bd6238", [0.2, 13.5, 0], [9.5, 9, 8.6], [0, 2, 0], 0.08, { s: "roccia" }], ["masso", "#e0a06a", [0.4, 17.6, 0.1], [7.6, 3, 7], [0, 0.5, 0], 0.06, { s: "roccia" }]]);

// Arredo dei marciapiedi (il fronte guarda +x)
const panchina = () => fondi([ombra(2.6), ...[-0.8, 0.8].map(z => ["cubo", "#3d434b", [0, 0.28, z], [0.5, 0.55, 0.1]]),
  ["cubo", "#c08a58", [0, 0.58, 0], [0.6, 0.1, 2]], ["cubo", "#c08a58", [-0.3, 1.0, 0], [0.1, 0.45, 2]],
  ["tondo", "#2f6b45", [0, 0.55, 1.7], [0.6, 1.1, 0.6]], ["tondo", "#1d4a2f", [0, 1.13, 1.7], [0.68, 0.1, 0.68]],
  ["cubo", "#b9735a", [0, 0.35, -1.9], [0.8, 0.7, 0.8]], ["palla", "#3f8a3c", [0, 0.95, -1.9], [0.95, 0.8, 0.95], [0, 0, 0], 0.18],
  ...[0, 1, 2, 3].map(i => ["sasso", ["#ff5252", "#ffd54f"][i % 2], [Math.cos(i * 1.6) * 0.35, 1.25, -1.9 + Math.sin(i * 1.6) * 0.35], [0.22, 0.22, 0.22]])]);
const fermata = () => fondi([ombra(3.6), ...[-1.5, 1.5].map(z => ["tondo", "#5b626b", [-0.4, 1.25, z], [0.12, 2.5, 0.12]]),
  ["cubo", "#9fd3ec", [-0.45, 1.35, 0], [0.06, 1.7, 2.9]], ["cubo", "#e53935", [0, 2.56, 0], [1.3, 0.14, 3.4]],
  ["cubo", "#c08a58", [-0.15, 0.55, 0], [0.45, 0.1, 2.4]], ["tondo", "#5b626b", [0.3, 1.3, 2.3], [0.1, 2.6, 0.1]], ["tondo", "#1e63d0", [0.3, 2.7, 2.3], [0.7, 0.08, 0.7], [0, 0, Math.PI / 2]]]);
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
  cactus: [cactus(2), cactus(1), cactus(0)], pietra: [roccia("#c9784a", "#dc9560"), roccia("#d08a58", "#b9663c")], secco: [secco()], torrione: [torrione(), torrione()],
  abete: [abete("#c0d8a4"), abete("#b4d09a", 10, 9.6), abete("#cfe0a8", 8, 7.6)],
  albero: [latifoglia("#d3e59c", CHIOME[0]), latifoglia("#e6eb9a", CHIOME[1]), latifoglia("#bcd792", CHIOME[2], 3), latifoglia("#c6de98", CHIOME[1], 2.8, "#d8342c"),
           latifoglia("#c0da9c", CHIOME[0]), latifoglia("#ffd070", CHIOME[1])],
  cipresso: [cipresso()],
  cespuglio: [cespuglio("#a9cc82"), cespuglio("#b7d88c", "#f48fb1"), cespuglio("#9cc07a", "#ffffff")], zolla: [zolla(), zolla(), zolla()],
  fiori: [fiori(), fiori()], roccia: [roccia(), roccia("#979c9f", "#b0a893")], fieno: [fieno()], recinto: [recinto()], lampione: [lampione()],
  palazzo: [
    palazzo({ muro: "#f0c479", persiana: "#4f7f5f", tettoColore: "#c46a4c", piani: 4, balconi: true }),
    palazzo({ muro: "#d98a6c", persiana: "#5d7a58", tettoColore: "#a85a44", piani: 3, negozio: "#2e7d32" }),
    palazzo({ muro: "#eebfae", persiana: "#7a4a3a", tettoColore: "#c06a4a", piani: 4, negozio: "#c62828" }),
    palazzo({ muro: "#f4e8cd", persiana: "#8a5a36", tettoColore: "#cc7450", piani: 5, balconi: true }),
    palazzo({ muro: "#b9d0df", persiana: "#2f5275", tettoColore: "#8a665c", piani: 3, balconi: true }),
    palazzo({ muro: "#d5dab0", persiana: "#5d6b34", tettoColore: "#c26c4c", piani: 2, lungo: 11, negozio: "#1565c0" }),
    moderno({ muro: "#f3f1ec", legno: "#b98a5e", piani: 4 }), moderno({ muro: "#cfd5d8", legno: "#8f6a4a", piani: 5 })],
  cascina: [palazzo({ muro: "#e7c992", persiana: "#6b4a2f", tettoColore: "#b8654a", piani: 2, largo: 9, lungo: 16 })],
  villa: [palazzo({ muro: "#fbf7ee", persiana: "#4a93cf", tettoColore: "#d8805a", piani: 2, largo: 9, lungo: 11, balconi: true }),
          palazzo({ muro: "#ffd9b0", persiana: "#2e9e8f", tettoColore: "#c25a3e", piani: 3, largo: 8, lungo: 10, balconi: true }),
          palazzo({ muro: "#bfe3df", persiana: "#ffffff", tettoColore: "#c96a48", piani: 2, largo: 8, lungo: 12, negozio: "#f57c00" })],
  chiesa: [chiesa()], chalet: [chalet("#a5713f", "#6e4526"), chalet("#8c5a34", "#563520")],
  palma: [palmaModello(), palmaModello(0.35), palmaModello(-0.8)],
  ombrellone: [ombrellone("#e53935", "#1e88e5"), ombrellone("#fbc02d", "#e53935"), ombrellone("#1e88e5", "#fbc02d")],
  barca: [barca("#fff3d0"), barca("#ef5350"), barca("#42a5f5")],
  rupe: [rupe(), rupe(3.7), rupe(8.2)]
};


// ---------- Persone: 8 posizioni del passo, con ginocchia e gomiti che si piegano (davanti = -z) ----------
function sagomaPersona(x, z, alta, maglia, capelli, { passo = 0, pelle = "#e8b48c", gambe = "#2b3a5c", gonna, lunghi, zaino, borsa } = {}) {
  const k = alta, p = [];
  const P = (forma, colore, px, py, pz, l, h, f, giro) => p.push([forma, colore, [x + px * k, py * k, z + pz * k], [l * k, h * k, f * k], giro]);
  // un pezzo d'arto da (y,z) con angolo a: restituisce dove finisce
  const osso = (forma, colore, px, y, zz, a, lungo, grosso) => { const y2 = y - Math.cos(a) * lungo, z2 = zz - Math.sin(a) * lungo; P(forma, colore, px, (y + y2) / 2, (zz + z2) / 2, grosso, lungo / 2 * 1.16, grosso, [a, 0, 0]); return [y2, z2]; };
  for (const lato of [-1, 1]) {
    const f = passo + (lato > 0 ? Math.PI : 0), a = 0.5 * Math.sin(f), piega = 0.75 * Math.max(0, Math.cos(f)), chiaro = gonna ? pelle : gambe;
    let [y, zz] = osso("capsula", chiaro, lato * 0.105, 0.94, 0, a, 0.44, 0.19);
    [y, zz] = osso("capsula", chiaro, lato * 0.105, y, zz, a - piega, 0.42, 0.15);
    P("capsula", "#26211f", lato * 0.105, y - 0.0, zz - 0.06, 0.12, 0.15, 0.1, [Math.PI / 2 + (a - piega) * 0.6, 0, 0]);
    [y, zz] = osso("capsula", maglia, lato * 0.29, 1.47, 0, -a * 0.9, 0.29, 0.14);
    [y, zz] = osso("capsula", pelle, lato * 0.3, y, zz, -a * 0.9 + 0.35, 0.27, 0.1);
    P("palla", pelle, lato * 0.3, y, zz, 0.1, 0.13, 0.11);
  }
  if (gonna) P("fusto", gonna, 0, 0.82, 0, 0.6, 0.48, 0.46); else P("palla", gambe, 0, 0.96, 0, 0.42, 0.3, 0.3);
  P("capsula", maglia, 0, 1.24, 0, 0.42, 0.33, 0.27); P("capsula", maglia, 0, 1.45, 0, 0.19, 0.29, 0.21, [0, 0, Math.PI / 2]);
  P("tondo", pelle, 0, 1.6, 0, 0.12, 0.14, 0.12);
  P("palla", pelle, 0, 1.77, -0.005, 0.25, 0.32, 0.28); P("palla", pelle, 0, 1.76, -0.15, 0.045, 0.06, 0.06);
  P("palla", capelli, 0, 1.83, 0.025, 0.285, 0.27, 0.3); P("palla", capelli, 0, 1.76, 0.07, 0.27, 0.27, 0.2);
  if (lunghi) P("capsula", capelli, 0, 1.6, 0.11, 0.25, 0.2, 0.1);
  for (const lato of [-1, 1]) P("palla", "#2b1d14", lato * 0.055, 1.78, -0.128, 0.035, 0.04, 0.03);
  if (zaino) { P("capsula", zaino, 0, 1.3, 0.22, 0.34, 0.27, 0.22); P("palla", sfumato(zaino, 0.75), 0, 1.2, 0.33, 0.24, 0.22, 0.1); }
  if (borsa) { P("cubo", borsa, 0.38, 0.98, 0, 0.1, 0.22, 0.28); P("cubo", borsa, 0.2, 1.3, 0, 0.03, 0.62, 0.05, [0, 0, 0.55]); }
  return p;
}

// ---------- Automobili ----------
let riflessi = null;
const vetroAuto = new THREE.MeshStandardMaterial({ color: "#0b1118", roughness: 0.06, metalness: 0.1, side: THREE.DoubleSide, envMapIntensity: 1.5 });
const misto = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
const lucido = {}, telefono = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900;
const vernice = colore => lucido[colore] ??= telefono ? new THREE.MeshStandardMaterial({ color: colore, roughness: 0.24, metalness: 0.25, side: THREE.DoubleSide, envMap: riflessi, envMapIntensity: 1.05 })
  : new THREE.MeshPhysicalMaterial({ color: colore, roughness: 0.42, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide, envMap: riflessi, envMapIntensity: 1.15 });      // vernice metallizzata sotto, trasparente lucido sopra
export const cieloRiflesso = () => riflessi;
export function impostaRiflessi(t) {                   // il cielo che si specchia sulle carrozzerie
  riflessi = t;
  for (const m of [vetroAuto, misto, ...Object.values(lucido)]) { m.envMap = t; m.needsUpdate = true; }
}
const TIPI = [
  { nome: "berlina", W: 0.93, linea: [[-2.38, 0.5], [-2.28, 0.64], [-1.9, 0.75], [-1, 0.9], [0, 0.93], [1.5, 0.98], [2.15, 0.99], [2.33, 0.86], [2.38, 0.62]], cab: [-1.08, -0.2, 0.95, 1.85], h: 1.44, sopra: 0.68, assi: [-1.45, 1.4], R: 0.35 },
  { nome: "compatta", W: 0.9, linea: [[-2.05, 0.52], [-1.96, 0.68], [-1.6, 0.8], [-0.95, 0.93], [0.6, 0.97], [1.6, 1.02], [1.9, 0.92], [1.95, 0.6]], cab: [-1.05, -0.3, 1.2, 1.78], h: 1.5, sopra: 0.68, assi: [-1.28, 1.24], R: 0.34 },
  { nome: "suv", W: 0.98, linea: [[-2.3, 0.66], [-2.22, 0.88], [-1.85, 0.99], [-1, 1.08], [0.5, 1.12], [1.8, 1.16], [2.15, 1.06], [2.22, 0.7]], cab: [-1.05, -0.25, 1.45, 2.08], h: 1.78, sopra: 0.74, assi: [-1.42, 1.38], R: 0.42, alto: 0.1 },
  { nome: "coupé", W: 0.97, linea: [[-2.4, 0.42], [-2.28, 0.54], [-1.8, 0.68], [-1.35, 0.74], [-0.7, 0.8], [0.5, 0.84], [1.5, 0.94], [2.1, 0.93], [2.25, 0.8], [2.3, 0.55]], cab: [-0.85, 0.12, 0.8, 1.95], h: 1.21, sopra: 0.6, assi: [-1.45, 1.4], R: 0.36, alettone: true },
  { nome: "cittadina", W: 0.84, linea: [[-1.75, 0.55], [-1.68, 0.72], [-1.35, 0.86], [-0.9, 0.95], [0.4, 0.99], [1.3, 1.02], [1.62, 0.92], [1.66, 0.6]], cab: [-1.05, -0.35, 1, 1.5], h: 1.56, sopra: 0.66, assi: [-1.08, 1.04], R: 0.32 },
  { nome: "furgone", W: 0.99, linea: [[-2.78, 0.62], [-2.7, 0.86], [-2.45, 1.02], [-2.1, 1.14], [-1.4, 1.2], [2.5, 1.2], [2.72, 1.2], [2.76, 0.7]], cab: [-2.2, -1.35, 2.62, 2.74], h: 2.36, sopra: 0.93, assi: [-1.85, 1.75], R: 0.38, alto: 0.06, chiuso: true }];
function curva(punti) {                                // linea morbida che passa per i punti senza sbordare
  const n = punti.length, m = punti.map((p, i) => { if (!i || i === n - 1) return 0; const a = (p[1] - punti[i - 1][1]) / (p[0] - punti[i - 1][0]), b = (punti[i + 1][1] - p[1]) / (punti[i + 1][0] - p[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  m[0] = (punti[1][1] - punti[0][1]) / (punti[1][0] - punti[0][0]); m[n - 1] = (punti[n - 1][1] - punti[n - 2][1]) / (punti[n - 1][0] - punti[n - 2][0]);
  return z => { let i = 0; while (i < n - 2 && z > punti[i + 1][0]) i++; const [z0, y0] = punti[i], [z1, y1] = punti[i + 1], h = z1 - z0, t = Math.min(1, Math.max(0, (z - z0) / h)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m[i + 1]; };
}
// superficie da una griglia di punti; "scegli" dice in quale lista (vernice o vetro) finisce ogni riquadro
function griglia(liste, righe, quale) {
  const R = righe.length, C = righe[0].length, P = righe.flat(), N = P.map(() => new THREE.Vector3()), a = new THREE.Vector3(), b = new THREE.Vector3(), tri = [];
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const p = i * C + j; for (const t of [[p, p + 1, p + C], [p + 1, p + C + 1, p + C]]) tri.push([t, quale(i, j)]); }
  for (const [[p, q, r]] of tri) { a.subVectors(P[q], P[p]); b.subVectors(P[r], P[p]); a.cross(b); for (const i of [p, q, r]) N[i].add(a); }
  N.forEach(n => n.normalize());
  for (const [t, chi] of tri) for (const i of t) { const l = liste[chi]; l.p.push(P[i].x, P[i].y, P[i].z); l.n.push(N[i].x, N[i].y, N[i].z); }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), misto2 = (a, b, t) => a + (b - a) * t;
function carrozzeria(t, leggera = false) {
  const passi = leggera ? 12 : 42;
  const liste = { vernice: { p: [], n: [] }, vetro: { p: [], n: [] } }, alto = curva(t.linea), z0 = t.linea[0][0], z1 = t.linea.at(-1)[0], sotto = 0.24 + (t.alto ?? 0), W = t.W;
  const pianta = z => { const k = Math.max(0, (z0 + 0.75 - z) / 0.75, (z - z1 + 0.6) / 0.6); return W * (1 - 0.17 * k * k * k - 0.03 * k); };
  const raggio = t.R + 0.075, arco = z => { let y = sotto; for (const a of t.assi) { const d = Math.abs(z - a); if (d < raggio) y = Math.max(y, t.R + Math.sqrt(raggio * raggio - d * d)); } return y; };
  const zeta = []; for (let i = 0; i <= passi; i++) zeta.push(misto2(z0, z1, i / passi));
  const sezione = z => {
    const w = pianta(z), yt = alto(z), yb = arco(z), Y = f => Math.max(yb, misto2(sotto, yt, f)), gonfio = t.assi.some(a => Math.abs(z - a) < raggio + 0.12) ? 0.022 : 0;
    return [[w * 0.94, yb], [w * 0.99 + gonfio, Math.max(yb, sotto + 0.12)], [w + gonfio, Y(0.42)], [w * 0.985 + gonfio, Y(0.62)], [w * 0.972, Y(0.72)], [w * 0.95, Y(0.86)], [w * 0.89, Y(0.965)], [w * 0.74, Math.max(yb, yt + 0.004)], [w * 0.4, yt + 0.024], [0, yt + 0.032]];
  };
  for (const lato of [1, -1]) griglia(liste, zeta.map(z => sezione(z).map(([x, y]) => V3(x * lato, y, z))), () => "vernice");
  for (const z of [z0, z1]) for (const lato of [1, -1]) griglia(liste, [sezione(z).map(([x, y]) => V3(x * lato, y, z)), sezione(z).map(([, y]) => V3(0, y, z + (z < 0 ? -0.035 : 0.03)))], () => "vernice");
  // abitacolo: fianchi inclinati verso l'interno, montanti in vernice, vetri scuri
  const [A, B, C, D] = t.cab, n = leggera ? 6 : 20, tetto = u => t.h - 0.05 * Math.pow(Math.abs(u * 2 - 0.9), 2.2), larghi = u => t.sopra * (1 - 0.05 * Math.pow(Math.abs(u * 2 - 1), 3));
  const base = u => { const z = misto2(A, D, u); return V3(pianta(z) * (t.chiuso ? 0.965 : 0.885), alto(z) - 0.02, z); }, cima = u => V3(larghi(u), tetto(u) - 0.05, misto2(B, C, u));
  const montante = u => t.chiuso ? u < 0.035 || u > 0.235 : u < 0.05 || u > 0.93 || Math.abs(u - 0.47) < 0.022;
  for (const lato of [1, -1]) {
    const fianchi = [], sopra = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = base(u), b = cima(u);
      fianchi.push([0, 0.12, 0.5, 0.86, 1].map(k => { const p = a.clone().lerp(b, k); p.x += Math.sin(Math.PI * k) * 0.022; p.x *= lato; return p; }));
      sopra.push([[1, 0], [0.96, 0.03], [0.8, 0.052], [0.45, 0.07], [0, 0.078]].map(([k, y]) => V3(b.x * k * lato, b.y + y, b.z)));
    }
    griglia(liste, fianchi, (i, j) => montante((i + 0.5) / n) || j === 0 || j === 3 ? "vernice" : "vetro");
    griglia(liste, sopra, () => "vernice");
  }
  for (const [u, fuori] of [[0, -1], [1, 1]]) {         // parabrezza e lunotto, un po' bombati
    const a = base(u), b = cima(u), righe = [];
    for (let i = 0; i <= 8; i++) { const k = i / 8; righe.push([-1, -0.92, -0.6, -0.3, 0, 0.3, 0.6, 0.92, 1].map(s => { const p = a.clone().lerp(b, k); return V3(p.x * s, p.y + (1 - s * s) * misto2(0.02, 0.075, k), p.z + fuori * (1 - s * s) * misto2(t.chiuso && fuori > 0 ? 0 : 0.13, 0.05, k)); })); }
    griglia(liste, righe, (i, j) => j === 0 || j === 7 || i === 7 || (fuori > 0 && t.chiuso && (i < 2 || i > 5 || j === 3 || j === 4)) ? "vernice" : "vetro");
  }
  const geo = l => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(l.n, 3)); return g; };
  if (leggera) {                                        // vista da lontano bastano ruote, luci e fondo
    const f = [["cubo", "#0c0d10", [0, sotto + 0.24, (z0 + z1) / 2], [W * 1.45, 0.5, z1 - z0 - 0.5]]];
    for (const l of [-1, 1]) {
      f.push(["cubo", "#fdf6e0", [l * pianta(z0) * 0.72, alto(z0 + 0.12) - 0.05, z0 + 0.04], [0.4, 0.1, 0.12], undefined, 0, { luce: 1.7 }], ["cubo", "#e02a24", [l * pianta(z1) * 0.72, alto(z1 - 0.06) - 0.12, z1 - 0.01], [0.44, 0.14, 0.08], undefined, 0, { luce: 1.2 }]);
      for (const z of t.assi) f.push(["tondo", "#17181b", [l * (W - 0.115), t.R, z], [t.R * 2, 0.26, t.R * 2], [0, 0, Math.PI / 2]], ["tondo", "#c3c9cf", [l * (W - 0.1), t.R, z], [t.R * 1.1, 0.26, t.R * 1.1], [0, 0, Math.PI / 2]]);
    }
    return { vernice: geo(liste.vernice), vetro: geo(liste.vetro), completa: fondi(f, false) };
  }
  // dettagli: fondo scuro, griglia, fari, fanali, targhe, specchi, maniglie
  const f = [["cubo", "#0c0d10", [0, sotto + 0.24, (z0 + z1) / 2], [W * 1.45, 0.5, z1 - z0 - 0.5]], ["cubo", "#17191d", [0, sotto + 0.03, (z0 + z1) / 2], [W * 1.82, 0.08, t.assi[1] - t.assi[0] - raggio * 2]]];
  const yf = alto(z0 + 0.12), yr = alto(z1 - 0.06), larga = pianta(z0) , dietro = pianta(z1);
  f.push(["cubo", "#101216", [0, sotto + 0.13, z0 + 0.0], [larga * 1.25, 0.16, 0.1]], ["cubo", "#15181c", [0, yf - 0.13, z0 - 0.02], [larga * 0.85, 0.1, 0.08]], ["cubo", "#c9ced4", [0, yf - 0.13, z0 - 0.05], [larga * 0.7, 0.014, 0.05]],
    ["cubo", "#f4f4f4", [0, sotto + 0.26, z0 - 0.045], [0.42, 0.1, 0.03]], ["cubo", "#f4f4f4", [0, yr - 0.32, z1 + 0.035], [0.46, 0.11, 0.03]], ["cubo", "#16181c", [0, sotto + 0.1, z1 - 0.01], [dietro * 1.6, 0.2, 0.09]]);
  for (const l of [-1, 1]) {
    f.push(["cubo", "#0d0f12", [l * larga * 0.76, yf - 0.05, z0 + 0.09], [0.42, 0.14, 0.16], [0, -l * 0.5, 0]], ["cubo", "#fdf6e0", [l * larga * 0.76, yf - 0.02, z0 + 0.065], [0.36, 0.045, 0.14], [0, -l * 0.5, 0], 0, { luce: 4.5 }], ["palla", "#fffbe8", [l * larga * 0.72, yf - 0.075, z0 + 0.045], [0.1, 0.07, 0.1], undefined, 0, { luce: 1.7 }],
      ["cubo", "#5c0a0c", [l * dietro * 0.74, yr - 0.12, z1 - 0.035], [0.46, 0.15, 0.12], [0, l * 0.35, 0]], ["cubo", "#ff2a22", [l * dietro * 0.74, yr - 0.09, z1 - 0.025], [0.4, 0.045, 0.12], [0, l * 0.35, 0], 0, { luce: 3 }],
      ["cubo", "#8f979f", [l * 0.52, sotto + 0.05, z1 + 0.02], [0.16, 0.06, 0.1]]);
    const zs = A + 0.32, ys = alto(zs);
    f.push(["palla", "#15181c", [l * (W + 0.075), ys + 0.1, zs], [0.2, 0.15, 0.12]], ["cubo", "#15181c", [l * (W - 0.04), ys + 0.05, zs + 0.01], [0.2, 0.03, 0.05]]);
    const corpo = t.chiuso ? [-1.5, -0.62] : [A + 0.42, misto2(A, D, 0.47) , D - 0.45];
    for (const zz of corpo) f.push(["cubo", "#121418", [l * (pianta(zz) + 0.004), (alto(zz) + sotto) / 2 + 0.1, zz], [0.006, alto(zz) - sotto - 0.36, 0.009]]);
    for (const zz of corpo.slice(0, -1)) f.push(["cubo", "#aeb5bc", [l * (pianta(zz) - 0.005), alto(zz) - 0.17, zz + (corpo[1] - corpo[0]) - 0.14], [0.03, 0.03, 0.17]]);
  }
  if (t.alettone) f.push(["cubo", "#14161a", [0, 1.12, 2.08], [1.62, 0.035, 0.3], [-0.1, 0, 0]], ["cubo", "#14161a", [0.6, 1.02, 2.05], [0.04, 0.2, 0.18]], ["cubo", "#14161a", [-0.6, 1.02, 2.05], [0.04, 0.2, 0.18]]);
  if (t.chiuso) f.push(["cubo", "#121418", [0, 1.5, z1 + 0.01], [0.014, 1.6, 0.02]], ["cubo", "#23262b", [0, sotto + 0.18, z1 + 0.05], [1.7, 0.12, 0.12]]);
  t.muso = z0; t.coda = z1;
  return { vernice: geo(liste.vernice), vetro: geo(liste.vetro), pezzi: f };
}
function pezziRuota(x, z, R, largo = 0.24) {           // gomma, cerchio a cinque razze doppie, disco del freno
  const d = Math.sign(x) || 1, p = [["ruota", "#17181b", [x, R, z], [largo, R, R]], ["tondo", "#26292e", [x - d * 0.02, R, z], [R * 1.3, largo * 0.8, R * 1.3], [0, 0, Math.PI / 2]], ["tondo", "#dfe4e9", [x + d * largo * 0.44, R, z], [R * 0.34, 0.05, R * 0.34], [0, 0, Math.PI / 2]]];
  for (let k = 0; k < 10; k++) { const a = Math.floor(k / 2) * Math.PI * 0.4 + (k % 2 ? 0.13 : -0.13); p.push(["cubo", "#d5dbe1", [x + d * largo * 0.42, R + Math.cos(a) * R * 0.36, z + Math.sin(a) * R * 0.36], [0.045, R * 0.62, R * 0.1], [a, 0, 0]]); }
  return p;
}
const pronte = {};
function creaAuto(colore, tipo, { vive = false, ruota = 1 } = {}) {     // vive = ruote separate, che girano e sterzano
  const i = tipo % TIPI.length, t = TIPI[i], auto = new THREE.Group(), g = pronte[i] ??= carrozzeria(t), x = t.W - 0.115;
  const quattro = [-x, x].flatMap(a => t.assi.map(z => [a, z]));
  if (!vive) g.completa ??= fondi([...g.pezzi, ...quattro.flatMap(([a, z]) => pezziRuota(a, z, t.R))], false);
  else g.nuda ??= fondi(g.pezzi, false);
  const corpo = new THREE.Group();
  for (const [forma, m, ombra] of [[g.vernice, vernice(colore), true], [g.vetro, vetroAuto, false], [vive ? g.nuda : g.completa, misto, !vive]]) {
    const o = new THREE.Mesh(forma, m); o.castShadow = ombra; o.receiveShadow = true; corpo.add(o);
  }
  auto.add(corpo);
  auto.userData = { corpo, ruote: [], raggio: t.R * ruota, tipo: t };
  if (vive) for (const [a, z] of quattro) {
    const perno = new THREE.Group(), m = new THREE.Mesh(fondi(pezziRuota(Math.sign(a) * 1e-6, 0, t.R).map(p => { p[2] = [p[2][0], p[2][1] - t.R, p[2][2]]; return p; }), false), misto);
    m.castShadow = true; perno.position.set(a * (ruota > 1 ? 1.22 : 1), t.R * ruota, z); perno.scale.setScalar(ruota); if (ruota > 1) perno.scale.x = ruota * 1.15;
    perno.add(m); auto.add(perno); auto.userData.ruote.push({ perno, m, davanti: z < 0 });
  }
  return auto;
}
// le auto lontane usano una carrozzeria semplificata
const leggere = {};
function dettaglioAuto(auto, vicina) {
  const u = auto.userData; if (!u.corpo || u.vicina === vicina) return;
  u.vicina = vicina;
  const i = TIPI.indexOf(u.tipo), g = vicina ? pronte[i] : leggere[i] ??= carrozzeria(u.tipo, true);
  [g.vernice, g.vetro, g.completa].forEach((forma, k) => u.corpo.children[k].geometry = forma);
}
// fa rotolare e sterzare le ruote e dondola la carrozzeria
function muoviAuto(auto, velocita, sterzo, durata, spinta = 0) {
  const u = auto.userData; if (!u.ruote) return;
  for (const r of u.ruote) { r.m.rotation.x -= velocita * durata / u.raggio; if (r.davanti) r.perno.rotation.y += (-sterzo * 0.5 - r.perno.rotation.y) * Math.min(1, durata * 10); }
  const k = Math.min(1, durata * 6), v = Math.min(1, Math.abs(velocita) / 12);
  u.corpo.rotation.z += (sterzo * v * 0.045 - u.corpo.rotation.z) * k;
  u.corpo.rotation.x += (spinta * 0.022 - u.corpo.rotation.x) * k;
}
let mezzaMoto;
function creaMoto(colore) {
  mezzaMoto ??= { vernice: fondi([["capsula", "#ffffff", [0, 0.86, -0.22], [0.36, 0.42, 0.36], [1.25, 0, 0]], ["palla", "#ffffff", [0, 0.82, -0.72], [0.36, 0.5, 0.55], [0.5, 0, 0]], ["capsula", "#ffffff", [0, 0.96, 0.72], [0.2, 0.32, 0.16], [1.3, 0, 0]], ["palla", "#ffffff", [0, 1.82, -0.36], [0.34, 0.36, 0.38]]], false),
    resto: fondi([...[-0.76, 0.76].flatMap(z => [...pezziRuota(0.001, z, 0.36, 0.16)]), ["cubo", "#24272c", [0, 0.55, 0], [0.26, 0.42, 0.6]], ["tondo", "#aab1b8", [0.2, 0.42, 0.5], [0.13, 0.7, 0.13], [1.4, 0, 0]], ["capsula", "#1c1f24", [0, 0.86, 0.34], [0.26, 0.36, 0.14], [1.45, 0, 0]],
      ["tondo", "#8d949b", [-0.1, 0.62, -0.66], [0.06, 0.7, 0.06], [-0.35, 0, 0]], ["tondo", "#8d949b", [0.1, 0.62, -0.66], [0.06, 0.7, 0.06], [-0.35, 0, 0]], ["tondo", "#1c1f24", [0, 1.08, -0.52], [0.05, 0.72, 0.05], [0, 0, Math.PI / 2]],
      ["capsula", "#22262e", [0, 1.3, 0.02], [0.4, 0.36, 0.28], [-0.75, 0, 0]], ["palla", "#0c1016", [0, 1.83, -0.48], [0.27, 0.16, 0.2]], ["palla", "#ff2a22", [0, 0.98, 1.06], [0.16, 0.07, 0.06], undefined, 0, { luce: 3 }], ["palla", "#fff6da", [0, 0.86, -0.97], [0.16, 0.12, 0.08], undefined, 0, { luce: 2 }],
      ...[-1, 1].flatMap(l => [["capsula", "#22262e", [l * 0.27, 1.32, -0.3], [0.13, 0.29, 0.13], [0.95, 0, l * 0.1]], ["capsula", "#2b3038", [l * 0.2, 0.82, 0.1], [0.17, 0.26, 0.17], [1.15, 0, 0]], ["capsula", "#2b3038", [l * 0.22, 0.56, 0.14], [0.14, 0.24, 0.14], [-0.35, 0, 0]], ["palla", "#111318", [l * 0.23, 0.34, 0.16], [0.12, 0.12, 0.3]]])], false) };
  const moto = new THREE.Group();
  for (const [forma, m] of [[mezzaMoto.vernice, vernice(colore)], [mezzaMoto.resto, misto]]) { const o = new THREE.Mesh(forma, m); o.castShadow = o.receiveShadow = true; moto.add(o); }
  return moto;
}
const palla = new THREE.SphereGeometry(0.5, 20, 14);
function solido(gruppo, forma, m, x, y, z, l = 1, a = 1, p = 1) {
  const o = new THREE.Mesh(forma, typeof m === "string" ? materiale(m) : m);
  o.position.set(x, y, z);
  o.scale.set(l, a, p);
  gruppo.add(o);
  return o;
}
const coloriTraffico = ["#1f5fb8", "#b8bec6", "#b3202a", "#f2f2f2", "#1b1e23", "#2f6f5a", "#e8941a", "#5e6b7a", "#7a2f4a"];
// una copia "strumentale" di un modello: tanti esemplari in un colpo solo, con ombre e materiale giusti
function schiera(forma, matrici, tinte) {
  const m = new THREE.InstancedMesh(forma, forma.userData.materiale ?? matOpaco, matrici.length);
  matrici.forEach((x, k) => m.setMatrixAt(k, x));
  if (tinte) matrici.forEach((_, k) => m.setColorAt(k, tinte(k)));
  m.castShadow = !forma.userData.monte; m.receiveShadow = true;
  if (forma.userData.materiale === matFoglie) m.customDepthMaterial = ombraFoglie;
  m.userData.vicino = forma; m.userData.lontano = forma.userData.lontano;
  return m;
}
// da lontano si usa la versione leggera del modello
function dettaglio(m, vicino) { const g = vicino || !m.userData.lontano ? m.userData.vicino : m.userData.lontano; if (m.geometry !== g) m.geometry = g; }
function maglia(forma, m = forma.userData.materiale) { const o = new THREE.Mesh(forma, m); o.castShadow = o.receiveShadow = true; if (m === matFoglie) o.customDepthMaterial = ombraFoglie; return o; }
export { cubo, chioma, tubo, palla, caso, scegli, fondi, ombra, matScenario, MODELLI, oggetto, solido, creaAuto, creaMoto, muoviAuto, dettaglioAuto, coloriTraffico, sagomaPersona, schiera, dettaglio, maglia };
