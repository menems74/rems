// Quello che si incontra in volo: altri aerei, oche, mongolfiere, nuvoloni con i fulmini e la grande tempesta.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { comuni } from "./trame.js?v=5";
import { raddrizza } from "./volo-nubi.js?v=5";
import { creaAereo } from "./volo-aereo.js?v=7";

const tra = (a, b) => a + Math.random() * (b - a);
function batuffolo() {
  const t = document.createElement("canvas"); t.width = t.height = 256; const c = t.getContext("2d");
  for (let i = 0; i < 60; i++) { const a = tra(0, 6.283), d = tra(0, 70), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = tra(18, 46), g = c.createRadialGradient(x, y - r * 0.2, 0, x, y, r); g.addColorStop(0, "#ffffff70"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  return new THREE.CanvasTexture(t);
}
// una saetta a zig zag che si dirama, fatta di nastri
function saetta(alta) {
  const v = [], ramo = (x, y, z, giu, largo, storto) => {
    while (y > giu) { const nx = x + tra(-1, 1) * storto, ny = y - tra(0.05, 0.1) * alta, nz = z + tra(-1, 1) * storto * 0.4;
      for (const [a, b] of [[1, 0], [0, 1]]) v.push(x - largo * a, y, z - largo * b, x + largo * a, y, z + largo * b, nx + largo * a, ny, nz + largo * b, x - largo * a, y, z - largo * b, nx + largo * a, ny, nz + largo * b, nx - largo * a, ny, nz - largo * b);
      if (largo > 2.4 && Math.random() < 0.3) ramo(nx, ny, nz, ny - alta * 0.25, largo * 0.45, storto * 1.3);
      x = nx; y = ny; z = nz; } };
  ramo(0, 0, 0, -alta, 5, alta * 0.05);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return g;
}
const materialeSaetta = () => new THREE.MeshBasicMaterial({ color: "#f2f0ff", side: THREE.DoubleSide, fog: false, toneMapped: false, transparent: true, depthWrite: false });

export function creaOstacoli(scena, disegno, grafica, leggero) {
  const mappa = batuffolo(), nascosti = []; let vista = null;
  const riserva = (quanti, crea) => { const v = Array.from({ length: quanti }, () => { const o = crea(); o.oggetto.visible = false; scena.add(o.oggetto); return o; }); nascosti.push(...v); return v; };
  // un altro aereo di linea, blu
  const aerei = riserva(2, () => { const a = creaAereo(), g = new THREE.Group(); a.oggetto.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; if (o.material.color?.getHexString() === "d92b2b") o.material.color.set("#1e63c8"); if (o.material.map) o.material.color.set("#d6e4fb"); } }); g.add(a.oggetto); g.scale.setScalar(2.5);
    const stato = { carrello: 0, flap: 0, manetta: 0.6, motori: [true, true], tasti: { luci: true } };
    return { oggetto: g, muovi(k, tempo, dt) { g.position.set(k.x, k.y - 10, k.z); g.rotation.y = k.vz ? Math.PI : k.vx > 0 ? -Math.PI / 2 : Math.PI / 2; a.aggiorna(stato, dt, tempo); } }; });
  const stormi = riserva(1, () => {
    const ala = l => [0, 0, -0.5, l * 1.7, 0.6, 0, 0, 0, 0.5, l * 1.7, 0.6, 0, l * 3.1, 0.2, 0.6, 0, 0, 0.5], g = new THREE.BufferGeometry(), N = 26, posa = new THREE.Object3D();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...ala(1), ...ala(-1), -0.25, 0, -1.9, 0.25, 0, -1.9, 0, 0.1, 1.3, -0.4, 0, 0, 0.4, 0, 0, 0, 0.1, -2.2], 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: "#2b2f38", side: THREE.DoubleSide }), N); m.frustumCulled = false;
    return { oggetto: m, muovi(k, tempo) { for (let i = 0; i < N; i++) { const f = Math.ceil(i / 2), l = i % 2 ? 1 : -1; posa.position.set(k.x + l * f * 11, k.y + Math.sin(tempo * 1.2 + i) * 3, k.z - f * 9); posa.scale.set(5.2, Math.sin(tempo * 6 + i * 0.8) * 5, 5.2); posa.updateMatrix(); m.setMatrixAt(i, posa.matrix); } m.instanceMatrix.needsUpdate = true; } }; });
  const palloni = riserva(3, () => { const o = grafica.palloni[Math.floor(Math.random() * 3)].clone(); o.scale.setScalar(5.6); return { oggetto: o, muovi(k, tempo) { o.position.set(k.x, k.y + Math.sin(tempo * 0.5 + k.n) * 5, k.z); o.rotation.y = tempo * 0.1; } }; });
  palloni.forEach((p, i) => { p.oggetto.geometry = grafica.palloni[i % 3].geometry; });
  // nuvolone nero a incudine, con i lampi dentro e le saette sotto
  const nembi = riserva(2, () => {
    const g = new THREE.Group(), pezzi = [];
    for (let i = 0; i < (leggero ? 26 : 46); i++) { const t = i / (leggero ? 26 : 46), y = -190 + t * 620, r = t > 0.74 ? 620 : 380 + 70 * Math.sin(t * 9), a = i * 2.4, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mappa, color: "#fff", transparent: true, depthWrite: false, rotation: tra(0, 6) })), l = tra(420, 620);
      m.position.set(Math.cos(a) * r * 0.6, y, Math.sin(a) * r * 0.6); m.scale.set(l, l * 0.8, 1); m.renderOrder = 8; m.userData.buio = 0.1 + 0.62 * t * t * t; g.add(m); pezzi.push(m); }
    const luce = new THREE.Mesh(saetta(620), materialeSaetta()); luce.position.y = 60; luce.renderOrder = 9; g.add(luce);
    let fino = 0, prossimo = 1;
    return { oggetto: g, muovi(k, tempo, dt, tuona) { g.position.set(k.x, k.y, k.z); raddrizza(pezzi, vista); if ((prossimo -= dt) < 0) { prossimo = tra(1.6, 4); fino = tempo + 0.28; luce.geometry.dispose(); luce.geometry = saetta(620); luce.position.x = tra(-140, 140); luce.position.z = 380; tuona(0.7); }
      const acceso = tempo < fino && tempo * 18 % 1 < 0.7; luce.visible = acceso; pezzi.forEach((m, i) => { const b = m.userData.buio + (acceso ? 0.5 * (0.5 + 0.5 * Math.sin(i * 5)) : 0); m.material.color.setRGB(b, b * 1.06, b * 1.22); }); } }; });
  const tipi = { aereo: aerei, traverso: aerei, uccelli: stormi, mongolfiera: palloni, temporale: nembi };

  // ---------- la grande tempesta: tutto si scurisce, piove forte e cadono fulmini ----------
  const quante = leggero ? 350 : 800, v = [], capo = []; for (let i = 0; i < quante; i++) { const x = tra(-34, 34), y = tra(-22, 22), z = tra(0, 90); v.push(x, y, z, x, y, z); capo.push(0, 1); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); pg.setAttribute("capo", new THREE.Float32BufferAttribute(capo, 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tempo: { value: 0 }, forza: { value: 0 } }, vertexShader: "attribute float capo; uniform float tempo; varying float v; void main() { vec3 p = position; p.z = mod(p.z + tempo * 130.0, 90.0) - 80.0; p.y = mod(p.y + 22.0 - tempo * 26.0, 44.0) - 22.0; p += capo * vec3(0.0, 0.75, -3.4); v = 1.0 - capo; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }", fragmentShader: "uniform float forza; varying float v; void main() { gl_FragColor = vec4(0.8, 0.87, 0.95, forza * (0.12 + 0.4 * v)); }" });
  const pioggia = new THREE.LineSegments(pg, pm); pioggia.frustumCulled = false; pioggia.renderOrder = 30; scena.add(pioggia);
  const fulmine = new THREE.Mesh(saetta(900), materialeSaetta()); fulmine.renderOrder = 21; fulmine.visible = false; scena.add(fulmine);
  const luci = scena.children.filter(o => o.isLight).map(o => [o, o.intensity]), chiari = [[comuni.coloreAlto.value, "#141b28"], [comuni.coloreBasso.value, "#3d4753"], [scena.fog.color, "#3f4853"]].map(([c, buio]) => [c, c.clone(), new THREE.Color(buio)]);
  let bagliore = 0, spento = 0, primaBuio = -1;
  return {
    fulmina(camera, rotta, lontano, forte) { const a = rotta + tra(-0.55, 0.55), d = 700 + lontano * 1500; fulmine.geometry.dispose(); fulmine.geometry = saetta(900); fulmine.position.set(camera.x + Math.sin(a) * d, camera.y + 380, camera.z - Math.cos(a) * d); bagliore = forte ? 1.6 : 1 - lontano * 0.4; spento = 0.32; },
    aggiorna(s, camera, tempo, dt, tuona) {
      const usati = new Set(); vista = camera;
      for (const k of s.ostacoli ?? []) { const o = tipi[k.tipo].find(o => o.di === k.n && !usati.has(o)) ?? tipi[k.tipo].find(o => !usati.has(o) && !(s.ostacoli.some(q => q !== k && q.n === o.di))); if (!o) continue; o.di = k.n; usati.add(o); o.muovi(k, tempo, dt, tuona); }
      nascosti.forEach(o => o.oggetto.visible = usati.has(o));
      const buio = s.tempesta ?? 0; bagliore = Math.max(0, bagliore - dt * 3.2); spento -= dt; fulmine.visible = spento > 0 && spento * 16 % 1 < 0.75;
      if (buio !== primaBuio) { primaBuio = buio; for (const [c, chiaro, scuro] of chiari) c.copy(chiaro).lerp(scuro, buio); for (const [l, i] of luci) l.intensity = i * (1 - 0.62 * buio); }
      disegno.toneMappingExposure = 1.02 * (1 - 0.22 * buio) + bagliore * 1.3;
      pioggia.visible = buio > 0.3; if (pioggia.visible) { pioggia.position.copy(camera.position); pioggia.rotation.y = -s.rotta; pm.uniforms.tempo.value = tempo % 1000; pm.uniforms.forza.value = (buio - 0.3) * 1.2; }
    } };
}
