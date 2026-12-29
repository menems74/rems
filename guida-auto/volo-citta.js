// Le città di Emergenza Volo: isolati, grattacieli con le finestre, parchi, stadio, ruota panoramica e traffico.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { fondi, schiera, maglia } from "./modelli.js?v=5";

// alto = il grattacielo più alto in metri
export const CITTA = [
  { nome: "Rivalta", x: 1950, z: 4560, r: 960, alto: 235, ruota: [1330, 3830], stadio: [2500, 5060] },
  { nome: "Montechiaro", x: -3000, z: 11300, r: 820, alto: 165, stadio: [-2600, 10850] },
  { nome: "Valdoro", x: 2950, z: 1500, r: 640, alto: 105 }];
const PASSO = 112, VIA = 24;

function vetrate() {                                       // le facciate: finestre in fila, che da lontano sfumano per non sfarfallare
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float tipo; varying float vTipo; varying vec3 vMuro, vLato;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTipo = tipo; vLato = normal; vMuro = (position + vec3(0.5, 0.0, 0.5)) * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTipo; varying vec3 vMuro, vLato; float sole;")
      .replace("#include <opaque_fragment>", "outgoingLight += vec3(1.5, 1.2, 0.8) * sole; #include <opaque_fragment>".replace("; #", ";\n#"))
      .replace("#include <color_fragment>", `#include <color_fragment>
        sole = 0.0; if (vLato.y > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42), 0.6);
        else {
          vec2 q = vec2(abs(vLato.x) > 0.5 ? vMuro.z : vMuro.x, vMuro.y) / (vTipo > 0.5 ? vec2(5.0, 7.0) : vec2(5.5, 4.6));
          vec2 f = abs(fract(q) - 0.5), w = fwidth(q);
          float vicino = 1.0 - smoothstep(0.35, 0.9, max(w.x, w.y)), caso = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 43758.5);
          vec2 bordo = vTipo > 0.5 ? vec2(0.45, 0.43) : vec2(0.28, 0.3);
          float finestra = (1.0 - smoothstep(bordo.x - w.x, bordo.x + w.x, f.x)) * (1.0 - smoothstep(bordo.y - w.y, bordo.y + w.y, f.y));
          finestra = mix(vTipo > 0.5 ? 0.78 : 0.34, finestra, vicino);
          vec3 vetro = vTipo > 0.5 ? mix(vec3(0.10, 0.24, 0.36), vec3(0.36, 0.62, 0.80), clamp(vMuro.y / 190.0 + caso * 0.25 * vicino, 0.0, 1.0)) : mix(vec3(0.10, 0.15, 0.22), vec3(0.34, 0.44, 0.52), caso * vicino);
          diffuseColor.rgb = mix(diffuseColor.rgb, vetro, finestra);
          sole = finestra * step(0.5, vTipo) * smoothstep(0.75, 1.0, dot(vLato, normalize(vec3(0.62, 0.0, 0.42)))) * (0.4 + 0.6 * caso);      // i vetri verso il sole scintillano
          diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(0.0, 22.0, vMuro.y);
        }`);
  };
  return m;
}

export function creaCitta(scena, quota, acqua, leggero) {
  let seme = 977; const sorte = () => (seme = (seme * 16807) % 2147483647) / 2147483647, tra = (a, b) => a + sorte() * (b - a), uno = v => v[Math.floor(sorte() * v.length)];
  const muri = vetrate(), scatola = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), posa = new THREE.Object3D(), tinta = new THREE.Color(), moto = [], rossi = [];
  const albero = fondi([["fusto", "#77583f", [0, 1.4, 0], [0.9, 2.8, 0.9]], ["massa", "#5e8f43", [0, 5, 0], [6, 6, 6], undefined, 0.06]]);
  const casa = fondi([["cubo", "#f3e6cd", [0, 3.2, 0], [11, 6.4, 9], undefined, 0, { s: "intonaco" }], ["timpano", "#c56a48", [0, 6.4, 0], [12, 3.4, 10], undefined, 0, { s: "tegole" }]]);
  const giostre = [];
  for (const C of CITTA) {
    const { x: X, z: Z, r: R } = C, N = Math.ceil(R / PASSO), dentro = (x, z) => Math.hypot(x - X, z - Z) < R * (1 + 0.07 * Math.sin(Math.atan2(z - Z, x - X) * 5 + X));
    const asciutto = (x, z) => ![[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]].some(([a, b]) => acqua(x + a, z + b));
    // il suolo, disegnato a parte e nitido
    const L = R * 2.3, T = leggero ? 1024 : 2048, tela = document.createElement("canvas"); tela.width = tela.height = T; const c = tela.getContext("2d"); c.scale(T / L, T / L); c.translate(L / 2 - X, L / 2 - Z);
    const blocchi = [];
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const x = X + i * PASSO, z = Z + j * PASSO; if (dentro(x, z) && asciutto(x, z)) blocchi.push({ i, j, x, z, d: Math.hypot(x - X, z - Z) / R, parco: (i === 1 || i === 2) && (j === 1 || j === 2 || j === 3) || sorte() < 0.07, viale: 0 }); }
    c.fillStyle = "#5b5f66"; for (const b of blocchi) c.fillRect(b.x - PASSO / 2 - VIA / 2, b.z - PASSO / 2 - VIA / 2, PASSO + VIA, PASSO + VIA);
    c.fillStyle = "#f2efe2"; for (const b of blocchi) for (const s of [-1, 1]) for (let k = -48; k < 56; k += 16) { c.fillRect(b.x + k, b.z + s * PASSO / 2 - 0.7, 8, 1.4); c.fillRect(b.x + s * PASSO / 2 - 0.7, b.z + k, 1.4, 8); }
    for (const b of blocchi) {
      const m = (PASSO - VIA) / 2; c.fillStyle = b.parco ? "#6f9d4c" : b.d < 0.5 ? "#a9a8a2" : "#9aa583"; c.beginPath(); c.roundRect(b.x - m, b.z - m, m * 2, m * 2, 6); c.fill();
      c.strokeStyle = "#cfcbbf"; c.lineWidth = 5; c.stroke();
      if (b.parco) { c.strokeStyle = "#dccfa6"; c.lineWidth = 5; c.beginPath(); c.moveTo(b.x - m, b.z - m); c.lineTo(b.x + m, b.z + m); c.moveTo(b.x + m, b.z - m); c.lineTo(b.x - m, b.z + m); c.stroke(); c.fillStyle = "#4e9fb5"; c.beginPath(); c.arc(b.x, b.z, 13, 0, 7); c.fill(); }
    }
    const mappa = new THREE.CanvasTexture(tela); mappa.colorSpace = THREE.SRGBColorSpace; mappa.anisotropy = 8;
    const suolo = new THREE.Mesh(new THREE.PlaneGeometry(L, L).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: mappa, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 })); suolo.position.set(X, 0.1, Z); suolo.receiveShadow = true; scena.add(suolo);
    // edifici: alti in centro, sempre più bassi verso i giardini
    const M = [], tipi = [], tinte = [], case_ = [], verde = [], libero = (x, z) => (!C.stadio || Math.hypot(x - C.stadio[0], z - C.stadio[1]) > 150) && (!C.ruota || Math.hypot(x - C.ruota[0], z - C.ruota[1]) > 95);
    const alza = (x, z, l, p, h, tipo, col, y = 0) => { posa.position.set(x, y, z); posa.rotation.set(0, 0, 0); posa.scale.set(l, h, p); posa.updateMatrix(); M.push(posa.matrix.clone()); tipi.push(tipo); tinte.push(col); };
    const MURI = ["#e9dcc6", "#d9c2a4", "#c9a288", "#dfe3e6", "#b98a72", "#f0ead9", "#c8ccd2", "#e6cfa8"], VETRI = ["#c9d6df", "#9fb6c6", "#e5e9ec", "#7f98ad", "#b9c7b8"];
    for (const b of blocchi) {
      if (!libero(b.x, b.z)) continue;
      if (b.parco) { for (let k = 0; k < (leggero ? 8 : 18); k++) { const x = b.x + tra(-38, 38), z = b.z + tra(-38, 38); if (Math.hypot(x - b.x, z - b.z) > 17) verde.push([x, z]); } continue; }
      const centro = Math.max(0, 1 - b.d / 0.5);
      if (centro > 0.12 && sorte() < 0.75) {               // grattacielo, spesso a gradoni
        const h = Math.max(45, C.alto * (0.3 + 0.7 * centro) * tra(0.55, 1)), l = tra(38, 54), p = tra(38, 54), t = sorte() < 0.65 ? 1 : 0, col = uno(t ? VETRI : MURI), x = b.x + tra(-8, 8), z = b.z + tra(-8, 8);
        alza(x, z, 78, 78, tra(9, 16), 0, uno(MURI));
        if (sorte() < 0.55) { alza(x, z, l, p, h * 0.62, t, col); alza(x, z, l * 0.72, p * 0.72, h * 0.38, t, col, h * 0.62); } else alza(x, z, l, p, h, t, col);
        alza(x + 4, z - 3, 11, 9, 5, 0, "#8b9096", h); if (h > C.alto * 0.62) { alza(x, z, 1.6, 1.6, 34, 0, "#d8dde2", h); rossi.push([x, h + 35, z]); }
      } else if (b.d < 0.72) for (const [a, e] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) {
        if (sorte() < 0.1) continue; const h = tra(14, 24) + 34 * Math.max(0, 0.72 - b.d) * tra(0.6, 2.4); alza(b.x + a, b.z + e, tra(26, 37), tra(26, 37), h, 0, uno(MURI)); if (sorte() < 0.5) alza(b.x + a + 5, b.z + e, 7, 6, 3.4, 0, "#9a9c9f", h);
      } else for (const a of [-27, 0, 27]) for (const e of [-24, 24]) if (sorte() < (leggero ? 0.6 : 0.88)) case_.push([b.x + a + tra(-3, 3), b.z + e + tra(-4, 4), sorte() < 0.5]);
      if (b.d > 0.5) for (let k = 0; k < (leggero ? 1 : 4); k++) verde.push([b.x + tra(-42, 42), b.z + uno([-41, 0, 41])]);
    }
    const g = scatola.clone(); g.setAttribute("tipo", new THREE.InstancedBufferAttribute(new Float32Array(tipi), 1));
    const o = new THREE.InstancedMesh(g, muri, M.length); M.forEach((m, i) => { o.setMatrixAt(i, m); o.setColorAt(i, tinta.set(tinte[i])); }); o.receiveShadow = true; scena.add(o);
    const metti = (v, k, dy = 0) => v.map(([x, z, gira]) => { posa.position.set(x, dy, z); posa.rotation.set(0, gira ? Math.PI / 2 : 0, 0); posa.scale.setScalar(k ?? tra(0.9, 1.6)); posa.updateMatrix(); return posa.matrix.clone(); });
    if (case_.length) scena.add(schiera(casa, metti(case_, 1.45), () => tinta.set(uno(["#ffffff", "#ffe3b8", "#ffd2b8", "#e8f0ff", "#f7c9a8"]))));
    if (verde.length) scena.add(schiera(albero, metti(verde), () => tinta.setScalar(tra(0.8, 1.15))));
    // stadio
    if (C.stadio) {
      const [x, z] = C.stadio, conca = new THREE.Mesh(new THREE.LatheGeometry([[62, 0.6], [64, 3], [92, 24], [100, 27], [100, 22], [97, 0]].map(p => new THREE.Vector2(...p)), 40), new THREE.MeshLambertMaterial({ color: "#d94b3d", side: THREE.DoubleSide })), tetto = new THREE.Mesh(new THREE.RingGeometry(80, 107, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#f4f6f8", side: THREE.DoubleSide }));
      const t = document.createElement("canvas"); t.width = 256; t.height = 384; const k = t.getContext("2d"); for (let i = 0; i < 12; i++) { k.fillStyle = i % 2 ? "#4f9a3d" : "#5fae49"; k.fillRect(0, i * 32, 256, 32); } k.strokeStyle = "#fff"; k.lineWidth = 5; k.strokeRect(14, 14, 228, 356); k.beginPath(); k.moveTo(14, 192); k.lineTo(242, 192); k.stroke(); k.beginPath(); k.arc(128, 192, 38, 0, 7); k.stroke(); k.strokeRect(70, 14, 116, 56); k.strokeRect(70, 314, 116, 56);
      const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; const erba = new THREE.Mesh(new THREE.PlaneGeometry(74, 108).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: m }));
      erba.position.y = 1.5; tetto.position.y = 31; const base = new THREE.Mesh(new THREE.CircleGeometry(100, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#b5533f" })); base.position.y = 0.8;
      const s = new THREE.Group(); s.add(conca, tetto, base, erba); s.scale.set(1, 1, 1.22); s.position.set(x, 0, z); scena.add(s);
    }
    // ruota panoramica in riva al fiume
    if (C.ruota) {
      const [x, z] = C.ruota, gira = new THREE.Group(), pezzi = [["palla", "#ffffff", [0, 0, 0], [8, 8, 8]]];
      for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; pezzi.push(["cubo", "#f4f6f8", [Math.cos(a) * 33, Math.sin(a) * 33, 0], [66, 0.9, 0.9], [0, 0, a]], ["palla", ["#ff5a4a", "#ffcf33", "#3aa0ff", "#5fd06a"][i % 4], [Math.cos(a) * 69, Math.sin(a) * 69, 0], [9, 9, 9]]); }
      const anello = new THREE.Mesh(new THREE.TorusGeometry(66, 1.6, 6, 60), new THREE.MeshLambertMaterial({ color: "#ffffff" })); gira.add(maglia(fondi(pezzi, false)), anello); gira.position.set(x, 82, z);
      scena.add(gira, maglia(fondi([["cubo", "#dfe4ea", [-16, 41, 7], [3.4, 90, 3.4], [0, 0, -0.38]], ["cubo", "#dfe4ea", [16, 41, 7], [3.4, 90, 3.4], [0, 0, 0.38]], ["cubo", "#dfe4ea", [-16, 41, -7], [3.4, 90, 3.4], [0, 0, -0.38]], ["cubo", "#dfe4ea", [16, 41, -7], [3.4, 90, 3.4], [0, 0, 0.38]]].map(p => { p[2] = [p[2][0] + x, p[2][1], p[2][2] + z]; return p; })))); giostre.push(gira);
    }
    // traffico sui viali
    const dove = new Set(blocchi.map(b => b.i + "," + b.j)), tratti = [];
    for (let i = -N; i < N; i++) for (const verso of [0, 1]) { let a = null; for (let j = -N; j <= N + 1; j++) { const si = verso ? dove.has(j + "," + i) && dove.has(j + "," + (i + 1)) : dove.has(i + "," + j) && dove.has((i + 1) + "," + j); if (si && a === null) a = j; if (!si && a !== null) { if (j - a > 3) tratti.push({ verso, fisso: (verso ? Z : X) + (i + 0.5) * PASSO, da: (verso ? X : Z) + (a - 0.5) * PASSO, lungo: (j - a) * PASSO }); a = null; } } }
    const quante = Math.round(tratti.length * (leggero ? 3 : 8)), auto = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 3, 8).translate(0, 1.5, 0), new THREE.MeshLambertMaterial(), quante);
    auto.frustumCulled = false; for (let i = 0; i < quante; i++) auto.setColorAt(i, tinta.set(uno(["#ffffff", "#e53935", "#1e88e5", "#ffca28", "#37474f", "#eceff1", "#43a047"])));
    moto.push({ auto, C, corse: Array.from({ length: quante }, (_, i) => ({ ...tratti[i % tratti.length], a: sorte(), v: tra(11, 19), s: sorte() < 0.5 ? 1 : -1 })) }); scena.add(auto);
  }
  const punti = new THREE.BufferGeometry(); punti.setAttribute("position", new THREE.Float32BufferAttribute(rossi.flat(), 3));
  const spie = new THREE.Points(punti, new THREE.PointsMaterial({ color: "#ff2a1f", size: 5, sizeAttenuation: false, fog: false })); scena.add(spie);
  return { aggiorna(tempo, dt, o) {
    giostre.forEach(g => g.rotation.z += dt * 0.12); spie.visible = tempo % 1.6 < 0.9 && o.y < 620;
    for (const { auto, C, corse } of moto) {
      if (!(auto.visible = o.y < 620 && Math.hypot(o.x - C.x, o.z - C.z) < 3200)) continue;
      corse.forEach((k, i) => { const u = k.da + ((k.a * k.lungo + tempo * k.v * k.s) % k.lungo + k.lungo) % k.lungo, l = k.fisso - k.s * (k.verso ? -5 : 5); posa.scale.setScalar(1); posa.rotation.set(0, k.verso ? Math.PI / 2 : 0, 0); if (k.verso) posa.position.set(u, 0.2, l); else posa.position.set(l, 0.2, u); posa.updateMatrix(); auto.setMatrixAt(i, posa.matrix); });
      auto.instanceMatrix.needsUpdate = true;
    }
  } };
}
