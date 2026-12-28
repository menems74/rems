// La cabina dei passeggeri: si cammina col carrello nel corridoio e si dà a ognuno quello che gli serve.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { fondi } from "./modelli.js?v=4";
import { creaServizio, OGGETTI, FILE, PASSO, dove } from "./volo-servizio.js?v=1";

const tela = (l, a, f) => { const t = document.createElement("canvas"); t.width = l; t.height = a; f(t.getContext("2d")); const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; };
const LUNGO = dove(FILE) + 3, PELLI = ["#f0c4a0", "#e3ab84", "#c98e66", "#8d5a3c", "#f3d0b0", "#dba27a"], CAPELLI = ["#e9e9ec", "#5a3a22", "#2a1d14", "#c8742c", "#f1f1f3", "#3b2616"], MAGLIE = ["#8e5bb5", "#2f9e5b", "#3b6fd1", "#e8609a", "#7a8a4a", "#e09a2b"];
const colorato = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const figurine = {};
function icona(testo) {                                     // un'emoji dentro un fumetto tondo
  return figurine[testo] ??= tela(128, 144, c => { c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 62, 58, 0, 7); c.fill(); c.beginPath(); c.moveTo(46, 112); c.lineTo(64, 142); c.lineTo(82, 112); c.fill(); c.font = "70px system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(testo, 64, 67); });
}
const nuda = {}; const emoji = testo => nuda[testo] ??= tela(128, 128, c => { c.font = "96px system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(testo, 64, 70); });
const figura = (mappa, k) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: mappa, transparent: true, toneMapped: false })); o.scale.set(k, k, 1); return o; };

function passeggero(i, piccolo) {                          // seduto, rivolto verso chi arriva (+z)
  const g = new THREE.Group(), pelle = PELLI[i], cap = CAPELLI[i], maglia = MAGLIE[i], donna = i % 2 === 1 && i !== 1 || i === 0;
  const corpo = new THREE.Mesh(fondi([["capsula", maglia, [0, 0.74, 0], [0.36, 0.56, 0.26]], ["capsula", "#3d4a63", [-0.09, 0.5, 0.18], [0.15, 0.44, 0.15], [Math.PI / 2, 0, 0]], ["capsula", "#3d4a63", [0.09, 0.5, 0.18], [0.15, 0.44, 0.15], [Math.PI / 2, 0, 0]], ["capsula", "#3d4a63", [-0.09, 0.26, 0.38], [0.12, 0.42, 0.12]], ["capsula", "#3d4a63", [0.09, 0.26, 0.38], [0.12, 0.42, 0.12]], ["tondo", pelle, [0, 1.03, 0], [0.11, 0.1, 0.11]]], false), colorato);
  const testa = new THREE.Group(); testa.position.set(0, 1.18, 0.02);
  const pezzi = [["palla", pelle, [0, 0, 0], [0.25, 0.28, 0.25]], ["palla", cap, [0, 0.05, -0.035], [0.28, 0.27, 0.26]], ["palla", pelle, [0, -0.005, 0.127], [0.035, 0.035, 0.035]], ["palla", pelle, [-0.125, 0, 0], [0.04, 0.06, 0.04]], ["palla", pelle, [0.125, 0, 0], [0.04, 0.06, 0.04]], ["palla", "#1c1410", [-0.045, 0.03, 0.112], [0.026, 0.034, 0.02]], ["palla", "#1c1410", [0.045, 0.03, 0.112], [0.026, 0.034, 0.02]]];
  if (donna) pezzi.push(["palla", cap, [0, i === 0 ? 0.17 : -0.06, i === 0 ? -0.03 : -0.1], i === 0 ? [0.13, 0.11, 0.13] : [0.27, 0.32, 0.12]]);
  if (i === 0 || i === 4) pezzi.push(["cubo", "#444", [0, 0.032, 0.13], [0.03, 0.007, 0.007]], ["cubo", "#444", [-0.045, 0.055, 0.128], [0.065, 0.007, 0.007]], ["cubo", "#444", [0.045, 0.055, 0.128], [0.065, 0.007, 0.007]]);
  if (i === 4 || i === 2) pezzi.push(["palla", cap, [0, -0.045, 0.115], [0.1, 0.025, 0.03]]);
  testa.add(new THREE.Mesh(fondi(pezzi, false), colorato));
  const bocca = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 14, Math.PI), new THREE.MeshLambertMaterial({ color: "#8f2f2a" })); bocca.position.set(0, -0.085, 0.108); testa.add(bocca);
  const braccio = l => { const b = new THREE.Group(); b.position.set(l * 0.2, 0.95, 0); b.add(new THREE.Mesh(fondi([["capsula", maglia, [0, -0.13, 0], [0.1, 0.32, 0.1]], ["capsula", pelle, [0, -0.33, 0], [0.075, 0.2, 0.075]], ["palla", pelle, [0, -0.44, 0], [0.09, 0.09, 0.09]]], false), colorato)); g.add(b); return b; };
  g.add(corpo, testa); const br = [braccio(-1), braccio(1)]; if (piccolo) g.scale.setScalar(0.86);
  return { g, testa, bocca, br };
}

export function creaPasseggeri(disegno, leggero) {
  const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, 1, 0.05, 60); scena.background = new THREE.Color("#dfe7ef");
  scena.add(new THREE.HemisphereLight("#ffffff", "#b9a88f", 2.5)); const sole = new THREE.DirectionalLight("#fff2dc", 1.5); sole.position.set(2, 4, 5); scena.add(sole);
  const liscio = (color, o = {}) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...o }), metti = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); scena.add(o); return o; };
  const Z = -LUNGO / 2 + 1.5, L = LUNGO + 3;
  // pavimento, pareti coi finestrini, cappelliere, soffitto
  const moquette = tela(256, 256, c => { c.fillStyle = "#4c6284"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { c.fillStyle = Math.random() < 0.5 ? "#ffffff14" : "#0000001c"; c.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } c.fillStyle = "#7f9cc4"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(32 + i * 64, 128, 7, 0, 7); c.fill(); } }); moquette.wrapS = moquette.wrapT = THREE.RepeatWrapping; moquette.repeat.set(4, L);
  metti(new THREE.PlaneGeometry(3.9, L), new THREE.MeshLambertMaterial({ map: moquette }), 0, 0, Z, -Math.PI / 2);
  const parete = tela(256, 384, c => { c.fillStyle = "#eef1f4"; c.fillRect(0, 0, 256, 384); c.fillStyle = "#d5dbe2"; c.fillRect(0, 300, 256, 84); c.fillStyle = "#c4ccd6"; c.fillRect(0, 296, 256, 5); c.fillRect(0, 0, 3, 296); c.fillStyle = "#cfd6de"; c.beginPath(); c.roundRect(70, 74, 116, 164, 50); c.fill(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.roundRect(82, 88, 92, 136, 40); c.fill(); c.globalCompositeOperation = "source-over"; c.fillStyle = "#e4e9ee"; c.beginPath(); c.roundRect(82, 88, 92, 34, [40, 40, 4, 4]); c.fill(); }); parete.wrapS = THREE.RepeatWrapping; parete.repeat.x = L / PASSO;
  const cielo = tela(1024, 256, c => { const s = c.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, "#3f8de0"); s.addColorStop(0.55, "#a9d4f7"); s.addColorStop(0.62, "#ffffff"); s.addColorStop(1, "#dfe8f2"); c.fillStyle = s; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 90; i++) { const x = Math.random() * 1024, y = 150 + Math.random() * 70, r = 14 + Math.random() * 32; for (const q of [x, x - 1024, x + 1024]) { const g = c.createRadialGradient(q, y, 0, q, y, r); g.addColorStop(0, "#ffffffd0"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(q - r, y - r, r * 2, r * 2); } } }); cielo.wrapS = THREE.RepeatWrapping; cielo.repeat.x = 1.6;
  for (const l of [-1, 1]) {
    metti(new THREE.PlaneGeometry(L, 1.75), new THREE.MeshLambertMaterial({ map: parete, alphaTest: 0.5, side: THREE.DoubleSide }), l * 1.9, 0.87, Z, 0, -l * Math.PI / 2);
    metti(new THREE.PlaneGeometry(L, 1.7), new THREE.MeshBasicMaterial({ map: cielo, toneMapped: false, side: THREE.DoubleSide }), l * 2.25, 1.1, Z, 0, -l * Math.PI / 2);
    metti(new THREE.BoxGeometry(0.62, 0.36, L), liscio("#f6f8fa"), l * 1.52, 1.88, Z, 0, 0, l * 0.18); metti(new THREE.BoxGeometry(0.02, 0.03, L), new THREE.MeshBasicMaterial({ color: "#ffeec2" }), l * 1.2, 1.7, Z);
    metti(new THREE.BoxGeometry(0.03, 0.02, L), new THREE.MeshBasicMaterial({ color: "#ffd98a" }), l * 0.29, 0.012, Z);
  }
  for (let i = 0; i <= FILE; i++) for (const l of [-1, 1]) { metti(new THREE.BoxGeometry(0.01, 0.3, 0.012), liscio("#c9d1da"), l * 1.215, 1.92, -dove(i) + PASSO / 2); metti(new THREE.BoxGeometry(0.02, 0.03, 0.16), liscio("#98a4b2"), l * 1.21, 1.8, -dove(i)); }
  metti(new THREE.PlaneGeometry(2.7, L), liscio("#ffffff"), 0, 2.16, Z, Math.PI / 2); metti(new THREE.PlaneGeometry(0.5, L), new THREE.MeshBasicMaterial({ color: "#fffaf0" }), 0, 2.15, Z, Math.PI / 2);
  metti(new THREE.PlaneGeometry(3.9, 2.3), liscio("#e4e9ef"), 0, 1.1, -LUNGO); metti(new THREE.PlaneGeometry(0.72, 1.95), liscio("#2f5fa8"), 0, 0.97, -LUNGO + 0.02);
  const cartello = figura(tela(256, 96, c => { c.fillStyle = "#1d7f46"; c.beginPath(); c.roundRect(4, 4, 248, 88, 18); c.fill(); c.fillStyle = "#fff"; c.font = "800 50px system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("🚻 USCITA", 128, 50); }), 0.6); cartello.scale.y = 0.22; cartello.position.set(0, 2.02, -LUNGO + 0.1); scena.add(cartello);
  // sedili e passeggeri di contorno, tutti rivolti verso chi arriva
  const sedile = fondi([["cubo", "#2f5fa8", [0, 0.42, 0.06], [0.44, 0.13, 0.46]], ["cubo", "#2f5fa8", [0, 0.8, -0.19], [0.43, 0.68, 0.12], [-0.12, 0, 0]], ["cubo", "#f1f4f8", [0, 1.1, -0.165], [0.3, 0.17, 0.09], [-0.12, 0, 0]], ["cubo", "#8b97a6", [-0.235, 0.6, 0.02], [0.04, 0.05, 0.4]], ["cubo", "#8b97a6", [0.235, 0.6, 0.02], [0.04, 0.05, 0.4]], ["cubo", "#5b6673", [0, 0.18, 0], [0.3, 0.36, 0.06]]], false);
  const POSTI = [0.56, 1.04, 1.52], posa = new THREE.Object3D(), sedili = new THREE.InstancedMesh(sedile, colorato, FILE * 6); let n = 0;
  for (let f = 0; f < FILE; f++) for (const l of [-1, 1]) for (const x of POSTI) { posa.position.set(l * x, 0, -dove(f)); posa.rotation.set(0, 0, 0); posa.scale.setScalar(1); posa.updateMatrix(); sedili.setMatrixAt(n++, posa.matrix); }
  sedili.frustumCulled = false; scena.add(sedili);
  const comparse = [2, 5, 3, 0].map((i, k) => { const m = passeggero(i), pezzi = []; m.br[0].rotation.x = m.br[1].rotation.x = -0.75; m.g.updateMatrixWorld(true); m.g.traverse(o => { if (o.isMesh && o.material === colorato) pezzi.push([o.geometry, o.matrixWorld.clone()]); }); return pezzi.map(([g, base]) => { const o = new THREE.InstancedMesh(g, colorato, 30); o.frustumCulled = false; o.userData = { base, k }; scena.add(o); return o; }); });
  // il carrello, spinto da due mani in divisa
  const carrello = new THREE.Group(); scena.add(carrello);
  carrello.add(new THREE.Mesh(fondi([["cubo", "#c3ccd6", [0, 0.5, 0], [0.42, 0.86, 0.56]], ["cubo", "#eef2f6", [0, 0.95, 0], [0.46, 0.05, 0.6]], ...[0.25, 0.5, 0.75].map(y => ["cubo", "#8f9baa", [0, y, 0.285], [0.34, 0.025, 0.02]]), ["cubo", "#d92b2b", [0, 0.86, 0.285], [0.42, 0.05, 0.01]], ["cubo", "#5b6673", [0, 1.04, 0.33], [0.42, 0.035, 0.035]],
    ["tondo", "#ff8a3a", [-0.14, 1.03, -0.16], [0.07, 0.13, 0.07]], ["tondo", "#5fd06a", [-0.05, 1.03, -0.18], [0.07, 0.13, 0.07]], ["tondo", "#3db7ff", [0.05, 1.05, -0.17], [0.075, 0.17, 0.075]], ["cubo", "#ffffff", [0.14, 1.02, -0.14], [0.13, 0.09, 0.1]], ["cubo", "#d92b2b", [0.14, 1.068, -0.14], [0.07, 0.006, 0.022]], ["cubo", "#d92b2b", [0.14, 1.068, -0.14], [0.022, 0.006, 0.07]], ["cubo", "#e7b77a", [-0.1, 1.0, 0.02], [0.15, 0.05, 0.1]], ["cubo", "#e7b77a", [-0.09, 1.05, 0.02], [0.13, 0.04, 0.1]], ["cubo", "#7db4e8", [0.1, 1.01, 0.03], [0.2, 0.07, 0.14]]], false), colorato));
  for (const l of [-1, 1]) carrello.add(new THREE.Mesh(fondi([["palla", "#e3ab84", [l * 0.13, 1.06, 0.34], [0.075, 0.06, 0.09]], ["capsula", "#1c2c4c", [l * 0.2, 1.05, 0.5], [0.09, 0.3, 0.09], [Math.PI / 2.1, 0, -l * 0.35]], ["tondo", "#e8b93a", [l * 0.155, 1.055, 0.4], [0.085, 0.015, 0.085], [Math.PI / 2.1, 0, -l * 0.35]]], false), colorato));
  const mano = figura(emoji("🥪"), 0.24); mano.material.depthTest = false; mano.renderOrder = 5; carrello.add(mano);
  let servizio = null, malati = [], cuori = [], passi = 0, giraX = 0, giraY = 0, volante = null;

  return { scena, camera, get attivo() { return servizio; },
    entra(opzioni) {
      for (const m of malati) scena.remove(m.f.g, m.nube, ...m.addosso); cuori.forEach(c => scena.remove(c.o)); cuori = []; if (volante) scena.remove(volante.o); volante = null;
      servizio = creaServizio(opzioni); passi = 0; giraX = giraY = 0;
      malati = servizio.s.richieste.map(r => { const chi = r.chi[2], f = passeggero(chi, chi === 1 || chi === 3), nube = figura(icona(servizio.icona(r)), 0.34); nube.scale.y = 0.38; f.g.position.set(r.lato * POSTI[0], 0, -dove(r.fila)); f.g.rotation.y = -r.lato * 0.3; scena.add(f.g, nube); return { r, f, nube, addosso: [], gioia: 0 }; });
      const occupati = new Set(servizio.s.richieste.flatMap(r => [r.fila + "," + r.lato + ",0", (r.fila - 1) + ",1,0", (r.fila - 1) + ",-1,0"])), liste = [[], [], [], []];
      for (let i = 0; i < FILE; i++) for (const l of [-1, 1]) for (let x = 0; x < 3; x++) if (!occupati.has(i + "," + l + "," + x) && Math.random() < (x ? 0.66 : 0.5)) { const v = liste[Math.floor(Math.random() * 4)]; if (v.length < 30) v.push([l * POSTI[x], -dove(i), (Math.random() - 0.5) * 0.4]); }
      for (const gruppo of comparse) for (const o of gruppo) { const v = liste[o.userData.k]; o.count = v.length; v.forEach(([x, z, a], i) => { posa.position.set(x, 0, z); posa.rotation.set(0, a, 0); posa.updateMatrix(); o.setMatrixAt(i, posa.matrix.multiply(o.userData.base)); }); o.instanceMatrix.needsUpdate = true; }
      return servizio;
    },
    evento(nome, d) {                                       // quello che si vede quando si dà una cosa
      const m = malati.find(m => m.r === d.r);
      if (nome === "dato") { const o = figura(emoji(OGGETTI.find(k => k[0] === d.id)[1]), 0.26); o.position.setFromMatrixPosition(mano.matrixWorld); scena.add(o); volante = { o, da: o.position.clone(), t: 0, m, id: d.id }; }
      if (nome === "sbagliato") m.no = 0.9;
      if (nome === "aiutato") { m.gioia = 1; for (let i = 0; i < 9; i++) { const o = figura(emoji("❤️"), 0.1 + Math.random() * 0.07); o.position.set(m.f.g.position.x + (Math.random() - 0.5) * 0.4, 1.25, m.f.g.position.z + 0.15); o.visible = false; scena.add(o); cuori.push({ o, t: -0.5 - i * 0.12, x: o.position.x }); } }
    },
    aggiorna(dt, c, tempo) {
      servizio.aggiorna(dt, c); const s = servizio.s; passi += s.v * dt;
      cielo.offset.x = (cielo.offset.x + dt * 0.012) % 1;
      const r = s.davanti, dentro = Math.min(1, dt * 4); giraX += ((r ? -r.lato * 0.24 : 0) - giraX) * dentro; giraY += ((r ? -0.3 : -0.2) - giraY) * dentro;
      camera.position.set(Math.sin(passi * 4.2) * 0.012, 1.6 + Math.abs(Math.sin(passi * 4.2)) * 0.018, -s.x); camera.rotation.set(giraY + Math.sin(tempo * 0.7) * 0.003, giraX, Math.sin(tempo * 0.5) * 0.004, "YXZ");
      carrello.position.set(r ? -r.lato * 0.1 : 0, 0, -s.x - 0.72);
      const scelto = OGGETTI[s.scelto][1]; mano.material.map = emoji(scelto); mano.position.set(0, 1.27 + Math.sin(tempo * 3) * 0.012, 0.05); mano.visible = !volante && !!r && !r.fatto;
      for (const m of malati) {
        const { f, r: q } = m, triste = !q.fatto, qui = q === r; m.gioia = Math.max(0, m.gioia - dt * 0.4); m.no = Math.max(0, (m.no ?? 0) - dt);
        m.nube.material.map = icona(servizio.icona(q)); m.nube.position.set(f.g.position.x * (qui ? 0.3 : 0.7), (qui ? 1.42 : 1.66) + Math.sin(tempo * 4 + q.n) * 0.02, f.g.position.z + 0.12); const k = q.fatto ? 0.2 : qui ? 0.27 : 0.34; m.nube.scale.set(k, k * 1.12, 1);
        f.bocca.rotation.z = triste ? 0 : Math.PI; f.bocca.position.y = triste ? -0.1 : -0.07;
        f.testa.rotation.set(triste ? 0.1 : -0.03, m.no > 0 ? Math.sin(m.no * 22) * 0.4 : Math.sin(tempo * 0.8 + q.n) * 0.08, triste ? Math.sin(tempo * 1.5 + q.n) * 0.09 : Math.sin(tempo * 7) * 0.12 * m.gioia);
        const saluta = triste && !qui; f.br[0].rotation.set(-0.8, 0, 0); f.br[1].rotation.set(-0.8, 0, 0); const b = f.br[q.lato > 0 ? 0 : 1], l = q.lato > 0 ? -1 : 1;
        if (saluta) b.rotation.set(0, 0, l * (2.7 + Math.sin(tempo * 6) * 0.25)); else if (qui && triste) b.rotation.set(-1.35, 0, 0); else if (m.gioia > 0) for (const [z, o] of [[-1, f.br[0]], [1, f.br[1]]]) o.rotation.set(0, 0, z * (2.5 + Math.sin(tempo * 12) * 0.3));
      }
      if (volante) {
        const v = volante; v.t += dt / 0.75; const { f } = v.m, base = f.g.position, posto = { cerotto: v.m.r.bisogno.faccia === "😣" ? [0, 0.56, 0.42] : [0.04, 1.3, 0.16], ghiaccio: [0.03, 1.34, 0.15], coperta: [0, 0.66, 0.36], peluche: [0, 0.78, 0.3], termometro: [0.05, 1.09, 0.19], disinfettante: [0.1, 0.62, 0.45] }[v.id] ?? [-v.m.r.lato * 0.12, 0.84, 0.34], k = Math.min(1, v.t), e = k * k * (3 - 2 * k);
        v.o.position.set(v.da.x + (base.x + posto[0] - v.da.x) * e, v.da.y + (posto[1] - v.da.y) * e + Math.sin(e * 3.14) * 0.16, v.da.z + (base.z + posto[2] - v.da.z) * e);
        if (v.t >= 1) { v.m.addosso.forEach(o => { if (o !== v.o && v.id !== "cerotto") o.visible = false; }); const g = { coperta: 0.42, peluche: 0.3, cerotto: 0.13, termometro: 0.17 }[v.id] ?? 0.2; v.o.scale.set(g, g, 1); v.m.addosso.push(v.o); volante = null; }
      }
      for (const q of cuori) { q.t += dt; q.o.visible = q.t > 0 && q.t < 2; q.o.position.y = 1.25 + q.t * 0.32; q.o.position.x = q.x + Math.sin(q.t * 4) * 0.05; q.o.material.opacity = Math.min(1, 2 - q.t); }
    } };
}
