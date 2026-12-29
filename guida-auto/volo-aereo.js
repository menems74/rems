// L'aereo visto da fuori e la cabina di pilotaggio, con gli strumenti veri e il comandante svenuto accanto.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { cieloRiflesso } from "./modelli.js?v=5";
import { PISTA, DISCESA, planata } from "./volo-pilota.js?v=6";
const G = Math.PI / 180, stringi = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- l'aereo di linea: muso verso -z, le ruote toccano y = 0 ----------
function livrea() {
  const t = document.createElement("canvas"); t.width = 1024; t.height = 2048;             // in orizzontale il giro della fusoliera, in verticale dal muso alla coda
  const c = t.getContext("2d");
  c.fillStyle = "#f6f8fb"; c.fillRect(0, 0, 1024, 2048);
  c.fillStyle = "#c3cad4"; c.fillRect(0, 0, 150, 2048); c.fillRect(874, 0, 150, 2048);     // pancia
  // u = 0 sotto, 0.25 lato destro... il disegno è simmetrico rispetto al centro (dorso)
  for (const lato of [-1, 1]) {
    const x = u => 512 + lato * u;
    c.fillStyle = "#d92b2b"; c.fillRect(x(290) - 26, 150, 52, 1898); c.fillStyle = "#1565c0"; c.fillRect(x(330) - 9, 230, 18, 1818);
    for (let i = 0; i < 44; i++) { const y = 430 + i * 28; if (y > 1010 && y < 1040) continue; c.fillStyle = "#22384f"; c.beginPath(); c.roundRect(x(232) - 11, y, 22, 13, 5); c.fill(); }
    c.strokeStyle = "#7f8b99"; c.lineWidth = 3; for (const y of [360, 1690]) c.strokeRect(x(240) - 42, y, 84, 34);
    c.save(); c.translate(x(150), 640); c.rotate(-lato * Math.PI / 2); c.scale(-1, 1); c.fillStyle = "#d92b2b"; c.font = "900 78px system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ITO AIR", 0, 0); c.restore();
    c.fillStyle = "#16202c"; c.beginPath(); c.moveTo(x(12), 168); c.lineTo(x(128), 184); c.lineTo(x(190), 232); c.lineTo(x(150), 262); c.lineTo(x(12), 226); c.fill();       // vetri della cabina
    c.strokeStyle = "#f6f8fb"; c.lineWidth = 7; c.beginPath(); c.moveTo(x(82), 170); c.lineTo(x(74), 250); c.stroke();
  }
  c.strokeStyle = "#f6f8fb"; c.lineWidth = 7; c.beginPath(); c.moveTo(512, 160); c.lineTo(512, 240); c.stroke();
  const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; m.flipY = false;
  return m;
}
// un'ala: contorno in pianta con uno spessore che si assottiglia
function lama(radice, punta, spesso, m) {                  // radice e punta: [x, y, z davanti, z dietro]
  const v = [], idx = [], sez = ([x, y, a, b], s) => [[0, 0], [0.12, 0.8], [0.38, 1], [0.7, 0.55], [1, 0], [0.7, -0.25], [0.38, -0.5], [0.12, -0.45]].map(([t, h]) => [x, y + h * s, a + (b - a) * t]);
  const A = sez(radice, spesso), B = sez(punta, spesso * 0.35);
  for (const p of [...A, ...B]) v.push(...p);
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; idx.push(i, i + 8, j, j, i + 8, j + 8); }
  for (let i = 1; i < 7; i++) idx.push(8, 8 + i, 9 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); const n = g.toNonIndexed(); n.computeVertexNormals();
  return new THREE.Mesh(n, m);
}
let sfumatura;
function alone() {
  if (sfumatura) return sfumatura;
  const t = document.createElement("canvas"); t.width = t.height = 64; const c = t.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(0.3, "#fffc"); g.addColorStop(1, "#fff0"); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return sfumatura = new THREE.CanvasTexture(t);
}
let disegnoLivrea;
export function creaAereo() {
  const g = new THREE.Group(), lucida = (color, { ruvida = 0.26, metallo = 0.12, ...altro } = {}) => new THREE.MeshStandardMaterial({ color, roughness: ruvida, metalness: metallo, envMap: cieloRiflesso(), envMapIntensity: 0.85, side: THREE.DoubleSide, ...altro });
  const bianca = lucida("#eef1f5"), grigia = lucida("#b9c2cc", { ruvida: 0.34, metallo: 0.7 }), rossa = lucida("#d92b2b"), scura = lucida("#59616c", { ruvida: 0.3, metallo: 0.85 }), gomma = new THREE.MeshLambertMaterial({ color: "#1a1b1d" });
  const profilo = [[0.02, -19], [0.55, -18.75], [1.05, -18.2], [1.5, -17.2], [1.85, -15.6], [2, -13.5], [2, 7], [1.9, 9.5], [1.6, 12.5], [1.15, 15.5], [0.65, 18], [0.3, 19.2], [0.02, 19.5]];
  const giro = 40, v = [], u = [], idx = [];
  profilo.forEach(([r, z], i) => { for (let k = 0; k <= giro; k++) { const a = k / giro * Math.PI * 2 - Math.PI / 2, su = z > 7 ? (z - 7) * 0.09 : z < -14 ? (z + 14) * 0.1 : 0; v.push(Math.cos(a) * r, Math.sin(a) * r + su, z); u.push(k / giro, (z + 19) / 38.5); } if (i) for (let k = 0; k < giro; k++) { const a = (i - 1) * (giro + 1) + k, b = a + giro + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } });
  const f = new THREE.BufferGeometry(); f.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); f.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); f.setIndex(idx); f.computeVertexNormals();
  const corpo = new THREE.Group(); corpo.position.y = 3.9; g.add(corpo);
  corpo.add(new THREE.Mesh(f, lucida("#ffffff", { map: disegnoLivrea ??= livrea() })));
  const flap = [], ventole = [];
  for (const l of [-1, 1]) {
    corpo.add(lama([l * 1.5, -0.9, -5.2, 2.4], [l * 17, 0.6, 3.2, 5], 0.42, grigia));
    corpo.add(lama([l * 17, 0.6, 3.2, 5], [l * 17.5, 2.5, 4.4, 5.3], 0.1, rossa));                 // alette in punta
    corpo.add(lama([l * 0.4, 1.5, 14.2, 17.6], [l * 6.2, 2, 17, 18.6], 0.2, bianca));
    const fl = new THREE.Group(); fl.position.set(l * 2, -0.75, 2.2); fl.add(lama([0, 0, 0, 1.6], [l * 8.4, 0.72, 1.3, 2.6], 0.14, bianca)); corpo.add(fl); flap.push(fl);
    const mot = new THREE.Group(); mot.position.set(l * 5.7, -1.75, -3.6); corpo.add(mot);
    const gondola = new THREE.Mesh(new THREE.LatheGeometry([[0.95, -2.1], [1.12, -1.95], [1.18, -1], [1.1, 0.8], [0.75, 2.2], [0.6, 2.2]].map(p => new THREE.Vector2(...p)), 26).rotateX(Math.PI / 2), bianca);
    const labbro = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.1, 8, 26), lucida("#dfe5ec", { ruvida: 0.08, metallo: 1 })); labbro.position.z = -2.05;
    const ventola = new THREE.Group(); ventola.position.z = -1.75;
    for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.9).translate(0, 0.5, 0), scura); p.rotation.set(0, 0.6, 0); const q = new THREE.Group(); q.add(p); q.rotation.z = i / 12 * 6.283; ventola.add(q); }
    ventola.add(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 12).rotateX(-Math.PI / 2), grigia), new THREE.Mesh(new THREE.CircleGeometry(0.98, 24).translate(0, 0, 0.12), new THREE.MeshBasicMaterial({ color: "#14171b", side: THREE.DoubleSide })));
    const pilone = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 3), grigia); pilone.position.set(0, 1.35, 0.7);
    mot.add(gondola, labbro, ventola, pilone); ventole.push(ventola);
  }
  corpo.add(lama([0, 2, 11.6, 17.8], [0, 8.4, 17, 19.6], 0.01, rossa));
  const deriva = new THREE.Mesh((() => { const s = new THREE.Shape(); s.moveTo(-11.4, 1.9); s.lineTo(-17, 8.4); s.lineTo(-19.6, 8.4); s.lineTo(-18.2, 1.9); return new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false }).translate(0, 0, -0.13).rotateY(Math.PI / 2); })(), rossa); corpo.add(deriva);
  // carrello
  const carrello = [];
  for (const [x, z, r] of [[0, -14, 0.42], [-2.9, 1.6, 0.6], [2.9, 1.6, 0.6]]) {
    const p = new THREE.Group(); p.position.set(x, x ? 2.9 : 2.2, z);
    const lungo = p.position.y - r, gamba = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, lungo, 10).translate(0, -lungo / 2, 0), grigia); p.add(gamba);
    for (const l of [-1, 1]) { const ruota = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.34, 20).rotateZ(Math.PI / 2), gomma), cer = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.36, 14).rotateZ(Math.PI / 2), grigia); ruota.position.set(l * 0.38, -lungo, 0); cer.position.copy(ruota.position); p.add(ruota, cer); }
    g.add(p); carrello.push({ p, lato: Math.sign(x) });
  }
  const luce = (colore, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: colore })); m.position.set(x, y, z); corpo.add(m); return m; };
  luce("#ff3030", -17.4, 1.2, 4); luce("#30ff60", 17.4, 1.2, 4);
  const lampo = luce("#ffffff", 0, 2.2, 0);
  const bagliore = (x, y, z, k, colore) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: alone(), color: colore, transparent: true, depthWrite: false })); o.position.set(x, y, z); o.scale.setScalar(k); return o; };
  const fari = [-2.1, 2.1].map(x => { const o = bagliore(x, -0.9, -5.6, 3.4, "#fffbe0"); corpo.add(o); return o; });
  const fiamme = new THREE.Group(); fiamme.position.set(-5.7, -1.7, -1.5); for (let i = 0; i < 16; i++) fiamme.add(bagliore(0, 0, 0, 1, "#ff6a1a")); corpo.add(fiamme); let fumo = 0;
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return { oggetto: g, aggiorna(s, dt, tempo) {
    for (const { p, lato } of carrello) { const k = 1 - s.carrello; if (lato) p.rotation.z = lato * k * 1.5; else p.rotation.x = -k * 1.5; p.visible = s.carrello > 0.02; }
    flap.forEach(f => { f.rotation.x = s.flap * 0.6; f.position.z = 2.2 + s.flap * 0.5; });
    ventole.forEach((v, i) => v.rotation.z += dt * (s.motori && !s.motori[i] ? 1.5 : 8 + s.manetta * 26));
    lampo.visible = tempo % 1.1 < 0.09;
    fari.forEach(f => f.visible = !!s.tasti?.luci);
    fiamme.visible = !!s.fuoco || fumo > 0; fumo = s.fuoco ? 6 : Math.max(0, fumo - dt);        // dopo l'estintore resta un po' di fumo
    if (fiamme.visible) fiamme.children.forEach((f, i) => { const t = (tempo * 1.7 + i / 16) % 1; f.position.set(Math.sin(i * 7 + tempo * 9) * 0.35, 0.3 + t * 1.5, t * 13); f.scale.setScalar(2.6 + t * 6); f.material.opacity = (1 - t) * (s.fuoco ? 0.9 : fumo / 9); f.material.color.set(!s.fuoco || t > 0.45 ? "#4a4f57" : t > 0.2 ? "#ff6a1a" : "#ffd23f"); });
  } };
}

// ---------- gli strumenti, su uno schermo solo diviso in tre ----------
function creaStrumenti() {
  const t = document.createElement("canvas"); t.width = 1200; t.height = 330;
  const c = t.getContext("2d"), m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4;
  const testo = (s, x, y, mis, col = "#fff", all = "center") => { c.fillStyle = col; c.font = `800 ${mis}px system-ui,sans-serif`; c.textAlign = all; c.textBaseline = "middle"; c.fillText(s, x, y); };
  const cornice = (x, l) => { c.save(); c.beginPath(); c.roundRect(x, 8, l, 314, 18); c.clip(); c.fillStyle = "#05080c"; c.fillRect(x, 8, l, 314); };
  const fine = (x, l) => { c.restore(); c.strokeStyle = "#5b6470"; c.lineWidth = 5; c.beginPath(); c.roundRect(x, 8, l, 314, 18); c.stroke(); };
  function nastro(x, valore, passo, col, unita) {          // velocità e altezza che scorrono
    c.save(); c.beginPath(); c.rect(x, 8, 96, 314); c.clip(); c.fillStyle = "#1a222cdd"; c.fillRect(x, 8, 96, 314);
    const px = 46 / passo; for (let v = Math.ceil((valore - 160 / px) / passo) * passo; v < valore + 160 / px; v += passo) if (v >= 0) { const y = 165 - (v - valore) * px; c.fillStyle = "#8fa0b3"; c.fillRect(col ? x : x + 80, y - 1.5, 16, 3); testo(v, x + 48, y, 22, "#c9d5e2"); }
    c.fillStyle = "#000"; c.fillRect(x + 2, 141, 92, 48); c.strokeStyle = "#ffd23f"; c.lineWidth = 3; c.strokeRect(x + 2, 141, 92, 48); testo(Math.round(valore), x + 48, 166, 31, "#ffe27a"); c.fillStyle = "#1a222c"; c.fillRect(x, 8, 96, 32); testo(unita, x + 48, 26, 18, "#9fb2c6"); c.restore();
  }
  function disegna(s, tempo, giro) {
    c.fillStyle = "#1b2027"; c.fillRect(0, 0, 1200, 330);
    // orizzonte artificiale
    cornice(380, 440);
    c.save(); c.translate(600, 165); c.rotate(-s.rollio); const gr = s.gamma / G * 8.5; c.translate(0, gr);
    c.fillStyle = "#2f8fe0"; c.fillRect(-500, -700, 1000, 700); c.fillStyle = "#8a5a2b"; c.fillRect(-500, 0, 1000, 700); c.fillStyle = "#fff"; c.fillRect(-500, -2.5, 1000, 5);
    for (const k of [-15, -10, -5, 5, 10, 15]) { c.fillRect(-(k % 10 ? 24 : 42), -k * 8.5 - 1.5, k % 10 ? 48 : 84, 3); if (k % 10 === 0) testo(Math.abs(k), 62, -k * 8.5, 18); }
    c.restore();
    c.strokeStyle = "#ffd23f"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(512, 165); c.lineTo(562, 165); c.lineTo(574, 180); c.moveTo(688, 165); c.lineTo(638, 165); c.lineTo(626, 180); c.stroke(); c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(600, 165, 6, 0, 7); c.fill();
    if (s.finale && !s.terra) {                            // i due rombi: quanto si è fuori linea
      const dx = stringi(-s.x / Math.max(60, (s.z - PISTA.mira) * 0.05), -1, 1), dy = stringi((s.y - planata(s.z)) / Math.max(14, (s.z - PISTA.mira) * 0.014), -1, 1), rombo = (x, y) => { c.fillStyle = "#ff4bf0"; c.beginPath(); c.moveTo(x, y - 11); c.lineTo(x + 9, y); c.lineTo(x, y + 11); c.lineTo(x - 9, y); c.fill(); };
      rombo(600 + dx * 90, 302); rombo(712, 165 + dy * 100);
    }
    nastro(380, s.v * 3.6, 20, 0, "km/h"); nastro(724, Math.max(0, s.y), 20, 1, "metri"); fine(380, 440);
    // mappa: noi in basso, la strada davanti
    cornice(840, 350);
    c.save(); c.translate(1015, 262); c.rotate(-s.rotta); const K = 0.028, P = (x, z) => [(x - s.x) * K, (z - s.z) * K];
    c.strokeStyle = "#2b3947"; c.lineWidth = 3; for (const r of [2500, 5000, 7500]) { c.beginPath(); c.arc(0, 0, r * K, 0, 7); c.stroke(); }
    c.strokeStyle = "#fff"; c.lineWidth = 7; c.beginPath(); c.moveTo(...P(0, 1300)); c.lineTo(...P(0, -1300)); c.stroke();
    c.setLineDash([10, 9]); c.strokeStyle = "#7f93a8"; c.lineWidth = 3; c.beginPath(); c.moveTo(...P(0, 1300)); c.lineTo(...P(0, 7000)); c.stroke(); c.setLineDash([]);
    for (const k of s.ostacoli ?? []) if (k.z < s.z + 300) {   // il radar: gli ostacoli lampeggiano in rosso
      const p = P(k.x, k.z), r = k.tipo === "temporale" ? 26 : 11; c.fillStyle = k.tipo === "temporale" ? "#ff3b3066" : tempo % 0.5 < 0.3 ? "#ff3b30" : "#ff9a90"; c.beginPath(); c.arc(...p, r, 0, 7); c.fill();
    }
    if (giro.length) {                                     // il viaggio: tappe collegate, quella di adesso lampeggia
      c.strokeStyle = "#ffcf33"; c.lineWidth = 3; c.setLineDash([7, 7]); c.beginPath(); giro.forEach((p, i) => i ? c.lineTo(...P(p.x, p.z)) : c.moveTo(...P(p.x, p.z))); c.stroke(); c.setLineDash([]);
      for (const p of giro) { const qui = s.meta?.nome === p.nome; c.fillStyle = qui ? (tempo % 0.8 < 0.5 ? "#fff" : "#ffcf33") : "#a8842a"; c.beginPath(); c.arc(...P(p.x, p.z), qui ? 12 : 6, 0, 7); c.fill(); }
      if (s.meta) { c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(...P(s.meta.x, s.meta.z)); c.stroke(); }
    }
    c.restore();
    c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(1015, 246); c.lineTo(1028, 278); c.lineTo(1015, 270); c.lineTo(1002, 278); c.fill(); testo("MAPPA", 1015, 26, 17, "#9fb2c6"); fine(840, 350);
    // motori, carrello, flap
    cornice(10, 350);
    for (const [i, x] of [[0, 62], [1, 142]]) {
      const rotto = !s.motori[i], k = rotto ? 0.02 : 0.18 + s.manetta * 0.82;
      c.lineWidth = 13; c.strokeStyle = "#26313d"; c.beginPath(); c.arc(x, 95, 32, 2.3, 7.1); c.stroke(); c.strokeStyle = rotto ? "#ff3b30" : k > 0.93 ? "#ffb020" : "#3dff7a"; c.beginPath(); c.arc(x, 95, 32, 2.3, 2.3 + 4.8 * k); c.stroke(); testo(rotto ? "✖" : Math.round(k * 100), x, 96, 22, rotto ? "#ff5a4f" : "#fff");
    }
    testo("MOTORI", 102, 28, 17, "#9fb2c6"); testo("CARRELLO", 270, 28, 17, "#9fb2c6");
    const muove = s.carrello > 0.02 && s.carrello < 0.98;
    for (const [x, y] of [[270, 66], [235, 112], [305, 112]]) { c.fillStyle = s.carrello >= 0.98 ? "#2eea6a" : muove ? (tempo % 0.4 < 0.2 ? "#ffb020" : "#4a3a10") : "#25303b"; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); }
    testo("FLAP", 72, 178, 17, "#9fb2c6"); c.fillStyle = "#26313d"; c.fillRect(120, 168, 215, 20); c.fillStyle = "#3db7ff"; c.fillRect(120, 168, 215 * s.flap, 20);
    const allarmi = [s.stallo && ["TROPPO LENTO", "#ff3b30"], s.fuoco && ["MOTORE IN FIAMME", "#ff3b30"], s.tasti.cinture && ["CINTURE ALLACCIATE", "#2eea6a"], s.tasti.mascherine && ["MASCHERINE GIÙ", "#ffd23f"], !s.motori[0] && ["MOTORE SINISTRO SPENTO", "#ffb020"], s.finale && s.carrello < 0.9 && ["CARRELLO SU", "#ffb020"], ["PILOTA AUTOMATICO " + (s.guida ? "SPENTO" : "ACCESO"), s.guida ? "#8fa0b3" : "#2eea6a"]].filter(Boolean);
    allarmi.slice(0, 3).forEach(([a, k], i) => testo(a, 185, 222 + i * 34, 23, k)); fine(10, 350);
    m.needsUpdate = true;
  }
  return { mappa: m, disegna };
}

// ---------- la cabina: tu sei seduto a destra ----------
export function creaCabina() {
  const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.02, 60), strumenti = creaStrumenti();
  const ambiente = new THREE.HemisphereLight("#e6efff", "#8a7d70", 3.2), sole = new THREE.DirectionalLight("#fff0d8", 3.4); sole.position.set(1.4, 2.4, 0.6); scena.add(ambiente, sole, sole.target);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide, ...o });
  const plastica = mat("#56606d"), nera = mat("#2d323a"), chiara = mat("#8d97a3"), pelle = mat("#e3ab84", { roughness: 0.9 }), camicia = mat("#f4f6fa", { roughness: 0.95 }), blu = mat("#1c2c4c", { roughness: 0.9 }), oro = mat("#e8b93a", { metalness: 0.5, roughness: 0.35 });
  const pezzo = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, padre = scena) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); padre.add(o); return o; };
  const cubo = (l, h, p) => new THREE.BoxGeometry(l, h, p), tondo = (r, h, n = 18) => new THREE.CylinderGeometry(r, r, h, n), palla = (r, a = 18) => new THREE.SphereGeometry(r, a, a * 0.7 | 0);
  // plancia: cruscotto imbottito, pannello con gli schermi
  const orlo = new THREE.Shape(); orlo.moveTo(-2.6, -0.5); orlo.lineTo(-2.6, 0.02); orlo.quadraticCurveTo(0, 0.1, 2.6, 0.02); orlo.lineTo(2.6, -0.5);
  pezzo(new THREE.ExtrudeGeometry(orlo, { depth: 0.42, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), nera, 0, -0.36, -1.42);
  pezzo(cubo(5.2, 0.62, 0.04), plastica, 0, -0.62, -0.98, -0.28);
  const schermo = pezzo(new THREE.PlaneGeometry(1.34, 0.3685), new THREE.MeshBasicMaterial({ map: strumenti.mappa, toneMapped: false }), 0.06, -0.5, -0.93, -0.28);
  pezzo(cubo(1.42, 0.43, 0.03), nera, 0.06, -0.503, -0.955, -0.28);
  for (const l of [-1, 1]) for (let i = 0; i < 4; i++) { pezzo(tondo(0.045, 0.02).rotateX(Math.PI / 2), nera, l * (0.98 + (i % 2) * 0.13) + 0.06, -0.43 - (i >> 1) * 0.13, -0.93, -0.28); pezzo(tondo(0.037, 0.024).rotateX(Math.PI / 2), mat("#0c1116", { emissive: "#1c3347" }), l * (0.98 + (i % 2) * 0.13) + 0.06, -0.43 - (i >> 1) * 0.13, -0.93, -0.28); }
  for (let i = 0; i < 9; i++) pezzo(tondo(0.011, 0.03).rotateX(Math.PI / 2), i % 3 ? chiara : mat("#d92b2b"), -0.5 + i * 0.14, -0.315, -0.975, -0.28);
  // montanti dei finestrini
  const montante = (x1, y1, x2, y2, z1, z2, l) => { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), o = pezzo(cubo(l, a.distanceTo(b), 0.07), plastica, 0, 0, 0); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); };
  montante(-0.74, -0.4, -0.62, 0.8, -1.3, -1.02, 0.07); montante(1.5, -0.4, 1.12, 0.8, -1.12, -0.9, 0.09); montante(-2.2, -0.4, -1.75, 0.8, -1.05, -0.85, 0.09);
  pezzo(cubo(5, 0.3, 0.5), plastica, 0, 0.77, -0.98, 0.35);
  for (let i = 0; i < 16; i++) pezzo(cubo(0.03, 0.014, 0.012), i % 5 ? mat("#cfd6de") : mat("#2eea6a", { emissive: "#1a8f40" }), -0.95 + i * 0.13, 0.632, -0.8, 0.35);
  // volantino: un corno a U, inclinato come quello vero
  const giogo = new THREE.Group(); giogo.position.set(0.06, -0.475, -0.72); scena.add(giogo);
  const corno = new THREE.CatmullRomCurve3([[-0.15, 0.105, 0.02], [-0.168, 0.04, 0.015], [-0.14, -0.03, 0], [-0.05, -0.045, 0], [0.05, -0.045, 0], [0.14, -0.03, 0], [0.168, 0.04, 0.015], [0.15, 0.105, 0.02]].map(p => new THREE.Vector3(...p)));
  const ruota = new THREE.Group(); giogo.add(ruota); pezzo(new THREE.TubeGeometry(corno, 40, 0.0165, 10), nera, 0, 0, 0, 0, 0, 0, ruota); pezzo(cubo(0.1, 0.06, 0.035), plastica, 0, -0.045, 0, 0, 0, 0, ruota);
  for (const l of [-1, 1]) { pezzo(palla(0.019), nera, l * 0.15, 0.108, 0.02, 0, 0, 0, ruota); pezzo(tondo(0.007, 0.012).rotateX(Math.PI / 2), mat("#d92b2b"), l * 0.151, 0.09, 0.04, 0, 0, 0, ruota); }
  pezzo(tondo(0.022, 0.4).rotateX(Math.PI / 2), chiara, 0, -0.045, -0.2, 0, 0, 0, giogo);
  // le tue mani
  const mani = new THREE.Group(); ruota.add(mani); for (const l of [-1, 1]) { pezzo(palla(0.032), pelle, l * 0.166, 0.045, 0.018, 0, 0, 0, mani).scale.set(0.85, 1.2, 1); pezzo(new THREE.CapsuleGeometry(0.027, 0.2, 4, 10), mat("#2f7de0", { roughness: 0.95 }), l * 0.215, -0.07, 0.1, 0.75, 0, l * 0.32, mani); }
  // manette dei motori
  pezzo(cubo(0.3, 0.3, 0.6), plastica, -0.43, -0.77, -0.6);
  const manette = [-0.045, 0.045].map(x => { const p = new THREE.Group(); p.position.set(-0.43 + x, -0.63, -0.6); pezzo(cubo(0.016, 0.2, 0.024), chiara, 0, 0.1, 0, 0, 0, 0, p); pezzo(cubo(0.066, 0.034, 0.05), x < 0 ? nera : nera, 0, 0.2, 0, 0, 0, 0, p); scena.add(p); return p; });
  // il comandante Rossi, svenuto sul sedile di sinistra
  const rossi = new THREE.Group(); rossi.position.set(-0.83, -0.37, -0.7); rossi.rotation.set(0.05, -1.2, 0.1); scena.add(rossi);
  pezzo(cubo(0.44, 0.6, 0.09), blu, 0, -0.05, 0.22, 0.12, 0, 0, rossi); pezzo(cubo(0.26, 0.16, 0.08), blu, 0, 0.32, 0.27, 0.1, 0, 0, rossi);
  pezzo(new THREE.CapsuleGeometry(0.16, 0.26, 6, 16), camicia, 0, -0.03, 0.04, 0, 0, 0, rossi).scale.set(1.1, 1, 0.8);
  for (const l of [-1, 1]) { pezzo(new THREE.CapsuleGeometry(0.056, 0.2, 5, 12), camicia, l * 0.2, 0.0, 0.03, 0.15, 0, l * 0.3, rossi); pezzo(new THREE.CapsuleGeometry(0.036, 0.17, 5, 12), pelle, l * 0.25, -0.24, -0.03, 0.4, 0, l * 0.08, rossi); pezzo(cubo(0.1, 0.014, 0.05), blu, l * 0.135, 0.168, 0.03, 0, 0, -l * 0.35, rossi); for (const k of [-0.022, 0, 0.022]) pezzo(cubo(0.008, 0.016, 0.052), oro, l * 0.145 + k, 0.172 - l * k * 0.35 * l, 0.03, 0, 0, -l * 0.35, rossi); }
  pezzo(cubo(0.035, 0.2, 0.01), blu, 0, 0.0, -0.108, -0.05, 0, 0, rossi);
  const testa = new THREE.Group(); testa.position.set(0.02, 0.2, 0.02); testa.rotation.set(0.28, -0.55, -0.42); rossi.add(testa);
  pezzo(palla(0.1, 24), pelle, 0, 0.09, 0, 0, 0, 0, testa).scale.set(0.9, 1.12, 1); pezzo(palla(0.018), pelle, 0, 0.08, -0.1, 0, 0, 0, testa);
  pezzo(new THREE.CapsuleGeometry(0.013, 0.05, 4, 8), mat("#5a4636"), 0, 0.047, -0.094, 0, 0, Math.PI / 2, testa);      // baffi
  for (const l of [-1, 1]) { pezzo(new THREE.CapsuleGeometry(0.0035, 0.022, 3, 6), nera, l * 0.036, 0.107, -0.091, 0, 0, Math.PI / 2 + l * 0.2, testa); pezzo(palla(0.02), pelle, l * 0.091, 0.085, 0, 0, 0, 0, testa); }      // occhi chiusi
  const berretto = new THREE.Group(); berretto.position.set(0, 0.165, 0.005); berretto.rotation.set(-0.15, 0, 0.14); testa.add(berretto);
  pezzo(tondo(0.102, 0.05, 26), blu, 0, 0, 0, 0, 0, 0, berretto); pezzo(new THREE.CylinderGeometry(0.135, 0.105, 0.05, 26), camicia, 0, 0.046, 0, 0, 0, 0, berretto); pezzo(tondo(0.104, 0.013, 26), oro, 0, -0.008, 0, 0, 0, 0, berretto); pezzo(tondo(0.075, 0.012, 20), nera, 0, -0.02, -0.078, 0.25, 0, 0, berretto);
  const stelle = new THREE.Group(); stelle.position.set(-0.8, 0.09, -0.7); scena.add(stelle);
  { const t = document.createElement("canvas"); t.width = t.height = 64; const c = t.getContext("2d"); c.fillStyle = "#ffd83d"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 13 : 30; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(t), depthWrite: false }); for (let i = 0; i < 4; i++) { const p = new THREE.Sprite(m); p.scale.setScalar(0.045); stelle.add(p); } }
  // gocce sul vetro e tergicristallo
  const bagnato = document.createElement("canvas"); bagnato.width = 1024; bagnato.height = 512;
  { const c = bagnato.getContext("2d"); for (let i = 0; i < 900; i++) { const x = Math.random() * 1024, y = Math.random() * 512, r = 1.5 + Math.random() ** 3 * 11, g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); g.addColorStop(0, "#ffffffcc"); g.addColorStop(0.5, "#aebccc55"); g.addColorStop(0.9, "#2b3a4a88"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 1.35, 0, 0, 7); c.fill(); } }
  const vetro = pezzo(new THREE.PlaneGeometry(4.2, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bagnato), transparent: true, depthWrite: false, toneMapped: false }), 0, 0.3, -1.5); vetro.renderOrder = -1; vetro.visible = false;
  const spazzola = new THREE.Group(); spazzola.position.set(0.45, -0.34, -1.46); scena.add(spazzola); pezzo(cubo(0.022, 0.86, 0.02), nera, 0, 0.45, 0, 0, 0, 0, spazzola); pezzo(cubo(0.05, 0.6, 0.012), mat("#0c0e11"), 0, 0.58, -0.01, 0, 0, 0, spazzola); spazzola.rotation.z = 1.35; spazzola.visible = false;
  // le mascherine dell'aria, che scendono dal soffitto
  const mascherine = [-0.36, 0.3, 0.72].map((x, i) => { const p = new THREE.Group(); p.position.set(x, 0.62, -0.78 + i * 0.05); const gialla = mat("#ffd21f", { roughness: 0.5 }); pezzo(tondo(0.0035, 0.3, 6), camicia, 0, -0.15, 0, 0, 0, 0, p); pezzo(new THREE.CylinderGeometry(0.03, 0.055, 0.075, 20, 1, true), gialla, 0, -0.33, 0, 0, 0, 0, p); pezzo(palla(0.03), gialla, 0, -0.295, 0, 0, 0, 0, p); p.scale.setScalar(0.72); pezzo(new THREE.TorusGeometry(0.055, 0.006, 8, 22).rotateX(Math.PI / 2), camicia, 0, -0.367, 0, 0, 0, 0, p); scena.add(p); return p; });
  const fiammata = new THREE.PointLight("#ff6a1a", 0, 4); fiammata.position.set(-1.6, 0.3, -1.1); scena.add(fiammata);
  let conta = 0, sterzo = 0, spinge = 0, giu = 0, spazza = 0;
  return { scena, camera,
    aggiorna(s, comandi, dt, tempo, giro, leggero, scossa) {
      sterzo += ((s.guida ? comandi.sterzo : s.rollio * 1.2) - sterzo) * Math.min(1, dt * 12); spinge += (((comandi.su ? 1 : 0) - (comandi.giu ? 1 : 0)) * (s.guida ? 1 : 0) - spinge) * Math.min(1, dt * 6);
      ruota.rotation.z = -sterzo * 1.15; giogo.position.z = -0.72 + spinge * 0.055; giogo.rotation.x = -0.25; mani.visible = s.guida;
      manette.forEach((p, i) => p.rotation.x = 0.55 - (s.motori[i] ? s.manetta : 0) * 1.1);
      testa.rotation.z = -0.42 - s.rollio * 0.25 + Math.sin(tempo * 1.5) * 0.02; rossi.position.x = -0.83 * stringi(camera.aspect / 2.15, 0.78, 1.05); stelle.position.x = rossi.position.x + 0.03; rossi.position.y = -0.37 + Math.sin(tempo * 1.5) * 0.003;
      stelle.children.forEach((p, i) => { const a = tempo * 2.2 + i * 1.571; p.position.set(Math.cos(a) * 0.14, Math.sin(tempo * 3 + i) * 0.012, Math.sin(a) * 0.1); });
      camera.position.set(scossa.x * 0.6, -0.05 + scossa.y * 0.6, 0.06); camera.rotation.set(-0.03, 0, 0);
      giu += ((s.tasti.mascherine ? 1 : 0) - giu) * Math.min(1, dt * 4);
      mascherine.forEach((p, i) => { p.visible = giu > 0.02; p.position.y = 1 - giu * 0.42; p.rotation.z = Math.sin(tempo * 2.1 + i) * 0.07 - s.rollio * 0.5; p.rotation.x = Math.sin(tempo * 1.7 + i * 2) * 0.05; });
      vetro.visible = spazzola.visible = !!s.bagnato; spazza += s.tasti.tergi ? dt * 4.6 : 0; spazzola.rotation.z = s.tasti.tergi ? Math.cos(spazza) * 1.3 : 1.35;
      vetro.material.opacity += ((s.tasti.tergi ? 0.1 : 0.85) - vetro.material.opacity) * Math.min(1, dt * 2.5);
      fiammata.intensity = s.fuoco ? 5 + Math.random() * 7 : 0;
      if (conta++ % (leggero ? 5 : 2) === 0) strumenti.disegna(s, tempo, giro);
    } };
}
