// Trame disegnate dal codice (niente immagini da scaricare) e materiali comuni ai due giochi 3D.
// Tutte le trame stanno in un'unica pila di strati: così un solo materiale disegna muri, tetti, finestre e strade.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const NOMI = ["bianco", "intonaco", "pietra", "tegole", "finestra", "finestraAccesa", "persiana", "porta", "vetrina", "legno",
  "erba", "asfalto", "marciapiede", "roccia", "sabbia", "corteccia",
  "foglie", "aghi", "ciuffo", "palma", "fiori"];                   // da "foglie" in poi sono ritagliate
export const STRATO = Object.fromEntries(NOMI.map((n, i) => [n, i]));
export const RITAGLIO = STRATO.foglie;
// quanti metri copre una trama ripetuta
export const METRI = { bianco: 4, intonaco: 5, pietra: 2.6, tegole: 2.4, legno: 2.2, erba: 5, asfalto: 6, marciapiede: 3.2, roccia: 5, sabbia: 5, corteccia: 1.4 };
const TINTE = new Set(["bianco", "intonaco", "pietra", "tegole", "persiana", "legno", "erba", "asfalto", "marciapiede", "roccia", "sabbia", "corteccia"]);

let seme = 7;
const sorte = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
const tra = (a, b) => a + sorte() * (b - a);
const grigio = v => `rgb(${v | 0},${v | 0},${v | 0})`;
const LATO = 512;

// macchie morbide che si ripetono senza bordi
function macchie(c, quante, r0, r1, colori) {
  for (let i = 0; i < quante; i++) {
    const x = sorte() * LATO, y = sorte() * LATO, r = tra(r0, r1), colore = colori[Math.floor(sorte() * colori.length)];
    for (const dx of [-LATO, 0, LATO]) for (const dy of [-LATO, 0, LATO]) {
      if (x + dx + r < 0 || x + dx - r > LATO || y + dy + r < 0 || y + dy - r > LATO) continue;
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, colore); g.addColorStop(1, colore.slice(0, 7) + "00");
      c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
}
function grana(c, quanta, da, a, forza) {
  for (let i = 0; i < quanta; i++) {
    c.fillStyle = `rgba(${sorte() < 0.5 ? "255,255,255" : "0,0,0"},${sorte() * forza})`;
    c.fillRect(sorte() * LATO, sorte() * LATO, tra(da, a), tra(da, a));
  }
}
const riempi = (c, colore) => { c.fillStyle = colore; c.fillRect(0, 0, LATO, LATO); };
function vetro(c, m, x, y, l, h, acceso) {
  const g = c.createLinearGradient(x, y, x + l * 0.4, y + h);
  if (acceso) { g.addColorStop(0, "#d9a85c"); g.addColorStop(1, "#8a5a2c"); }
  else { g.addColorStop(0, "#4b6478"); g.addColorStop(0.5, "#22303c"); g.addColorStop(1, "#161e27"); }
  c.fillStyle = g; c.fillRect(x, y, l, h);
  m.fillStyle = grigio(acceso ? 200 : 60); m.fillRect(x, y, l, h);     // più è scuro, più riflette il cielo
}
function finestraDisegno(c, m, acceso) {
  riempi(c, "#e9e4d8");
  c.fillStyle = "#cfc8b8"; c.fillRect(0, 0, 14, LATO); c.fillRect(LATO - 14, 0, 14, LATO); c.fillRect(0, 0, LATO, 14);
  c.fillStyle = "#f7f4ec"; c.fillRect(20, 20, 472, 472);
  for (const x of [44, 268]) for (const [y, h] of [[44, 128], [190, 280]]) {
    vetro(c, m, x, y, 200, h, acceso);
    c.fillStyle = acceso ? "#fff0cf66" : "#f1ede455";                  // tende
    c.beginPath(); x < 200 ? (c.moveTo(x, y), c.lineTo(x + 110, y), c.quadraticCurveTo(x + 70, y + h * 0.6, x + 30, y + h), c.lineTo(x, y + h))
      : (c.moveTo(x + 200, y), c.lineTo(x + 90, y), c.quadraticCurveTo(x + 130, y + h * 0.6, x + 170, y + h), c.lineTo(x + 200, y + h)); c.fill();
    c.fillStyle = "#0006"; c.fillRect(x, y, 200, 12); c.fillRect(x, y, 8, h);     // ombra del telaio sul vetro
    c.fillStyle = "#ffffff2a"; c.beginPath(); c.moveTo(x + 120, y); c.lineTo(x + 170, y); c.lineTo(x + 70, y + h); c.lineTo(x + 20, y + h); c.fill();
  }
  c.fillStyle = "#a9a292"; c.fillRect(248, 20, 3, 472); c.fillRect(262, 20, 3, 472);
}
// una foglia con la nervatura
function foglia(c, x, y, l, giro, colore, larga = 0.42) {
  c.save(); c.translate(x, y); c.rotate(giro);
  c.fillStyle = colore;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -l * larga, l, 0); c.quadraticCurveTo(l * 0.45, l * larga, 0, 0); c.fill();
  c.fillStyle = "#ffffff20"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -l * larga, l, 0); c.lineTo(0, 0); c.fill();
  c.restore();
}

const DISEGNI = {
  bianco(c) { riempi(c, grigio(222)); macchie(c, 20, 50, 130, ["#ffffff22", "#00000012"]); grana(c, 2500, 1, 2, 0.05); },
  intonaco(c) {
    riempi(c, grigio(205));
    macchie(c, 60, 30, 130, ["#ffffff2c", "#00000018", "#7a5a3418"]);
    grana(c, 26000, 1, 2.4, 0.09);
    for (let i = 0; i < 16; i++) { c.fillStyle = "#3a2a1a07"; c.fillRect(sorte() * LATO, 0, tra(2, 9), LATO); }   // colature
  },
  pietra(c) {
    riempi(c, grigio(120));
    for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
      const x = k * 128 + (r % 2 ? 64 : 0), y = r * 64, v = tra(165, 225);
      c.fillStyle = `rgb(${v},${v * tra(0.95, 1)},${v * tra(0.88, 0.98)})`;
      c.beginPath(); c.roundRect(x + 3, y + 3, 122, 58, 8); c.fill();
      c.fillStyle = "#ffffff38"; c.fillRect(x + 8, y + 5, 112, 5); c.fillStyle = "#00000030"; c.fillRect(x + 8, y + 53, 112, 6);
    }
    grana(c, 16000, 1, 3, 0.12);
  },
  tegole(c) {
    riempi(c, grigio(95));
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
      const x = k * 64, y = r * 64, v = tra(150, 235), g = c.createLinearGradient(x, 0, x + 64, 0);
      g.addColorStop(0, grigio(v * 0.5)); g.addColorStop(0.35, grigio(v * 1.05)); g.addColorStop(0.65, grigio(v)); g.addColorStop(1, grigio(v * 0.45));
      c.fillStyle = g; c.beginPath(); c.roundRect(x + 1, y, 62, 66, [0, 0, 26, 26]); c.fill();
      c.fillStyle = "#0000004a"; c.fillRect(x, y, 64, 11);            // ombra della fila sopra
    }
    grana(c, 9000, 1, 3, 0.12);
  },
  finestra(c, m) { finestraDisegno(c, m, false); },
  finestraAccesa(c, m) { finestraDisegno(c, m, true); },
  persiana(c) {
    riempi(c, grigio(215));
    c.fillStyle = grigio(150); c.fillRect(56, 40, 400, 432);
    for (let y = 44; y < 468; y += 27) { c.fillStyle = grigio(236); c.fillRect(60, y, 392, 15); c.fillStyle = grigio(80); c.fillRect(60, y + 15, 392, 9); }
    c.fillStyle = grigio(210); c.fillRect(56, 244, 400, 26);
  },
  porta(c, m) {
    riempi(c, "#d8d0bf"); c.fillStyle = "#5a3823"; c.fillRect(46, 30, 420, 482);
    for (const x of [66, 266]) {
      c.fillStyle = "#6e4730"; c.fillRect(x, 130, 180, 370);
      for (const [y, h] of [[150, 150], [320, 160]]) { c.fillStyle = "#3c2416"; c.fillRect(x + 20, y, 140, h); c.fillStyle = "#7d5439"; c.fillRect(x + 28, y + 8, 124, h - 16); }
      vetro(c, m, x + 14, 48, 152, 66, false);
    }
    c.fillStyle = "#2a180d"; c.fillRect(253, 122, 6, 390);
    c.fillStyle = "#e7c469"; c.beginPath(); c.arc(276, 316, 9, 0, 7); c.arc(236, 316, 9, 0, 7); c.fill();
  },
  vetrina(c, m) {
    riempi(c, "#2b2f35"); vetro(c, m, 16, 16, 480, 440, false);
    c.fillStyle = "#ffdf9a40"; c.fillRect(16, 16, 480, 440);
    const g = c.createLinearGradient(0, 16, 0, 240); g.addColorStop(0, "#fff0c0aa"); g.addColorStop(1, "#fff0c000"); c.fillStyle = g; c.fillRect(16, 16, 480, 224);
    for (const y of [190, 320, 440]) {                                 // scaffali con la merce
      for (let x = 34; x < 470;) { const l = tra(18, 46), h = tra(30, 92); c.fillStyle = `hsl(${tra(0, 360)},${tra(35, 70)}%,${tra(40, 68)}%)`; c.beginPath(); c.roundRect(x, y - h, l, h, 5); c.fill(); x += l + tra(5, 18); }
      c.fillStyle = "#5a4430"; c.fillRect(16, y, 480, 9);
    }
    c.fillStyle = "#ffffff24"; c.beginPath(); c.moveTo(300, 16); c.lineTo(390, 16); c.lineTo(190, 456); c.lineTo(100, 456); c.fill();
    c.fillStyle = "#e4dfd2"; c.fillRect(248, 0, 14, 470); c.fillRect(0, 0, LATO, 14); c.fillStyle = "#8d877b"; c.fillRect(0, 460, LATO, 52);
  },
  legno(c) {
    for (let k = 0; k < 8; k++) {
      const v = tra(150, 220); c.fillStyle = grigio(v); c.fillRect(0, k * 64, LATO, 64);
      for (let i = 0; i < 34; i++) { c.strokeStyle = `rgba(40,20,5,${tra(0.05, 0.25)})`; c.lineWidth = tra(0.6, 2.2); const y = k * 64 + tra(4, 60); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + tra(-5, 5), 340, y + tra(-5, 5), LATO, y); c.stroke(); }
      c.fillStyle = "#0000008c"; c.fillRect(0, k * 64, LATO, 4); c.fillStyle = "#ffffff30"; c.fillRect(0, k * 64 + 4, LATO, 3);
    }
  },
  erba(c) {
    riempi(c, "#9fb088");
    macchie(c, 90, 20, 90, ["#5d7a4066", "#d6dd9a44", "#7fa35a55", "#c9b98033"]);
    c.lineCap = "round";
    for (let i = 0; i < 9000; i++) {
      const x = sorte() * LATO, y = sorte() * LATO, v = sorte();
      c.strokeStyle = v < 0.45 ? `rgba(52,74,34,${tra(0.2, 0.55)})` : v < 0.9 ? `rgba(214,228,160,${tra(0.15, 0.5)})` : `rgba(226,205,140,${tra(0.15, 0.4)})`;
      c.lineWidth = tra(0.8, 2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + tra(-4, 4), y - 5, x + tra(-9, 9), y - tra(6, 17)); c.stroke();
    }
  },
  asfalto(c) {
    riempi(c, grigio(190)); macchie(c, 22, 60, 170, ["#ffffff14", "#00000012"]); grana(c, 26000, 1, 2.6, 0.26);
    for (let i = 0; i < 5; i++) { c.strokeStyle = "#0000003c"; c.lineWidth = 1.6; let x = tra(60, 450), y = tra(60, 450); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x += tra(-24, 24), y += tra(4, 26)); c.stroke(); }
  },
  marciapiede(c) {
    riempi(c, grigio(120));
    for (let r = 0; r < 4; r++) for (let k = -1; k < 2; k++) {
      const v = tra(188, 224); c.fillStyle = `rgb(${v},${v},${v * 0.97})`; c.beginPath(); c.roundRect(k * 256 + (r % 2) * 128 + 2, r * 128 + 2, 252, 124, 5); c.fill();
    }
    macchie(c, 30, 20, 90, ["#00000016", "#ffffff18"]); grana(c, 24000, 1, 2, 0.12);
  },
  roccia(c) {
    riempi(c, grigio(165)); macchie(c, 120, 20, 110, ["#ffffff3a", "#0000003a", "#8a745022"]);
    for (let i = 0; i < 260; i++) { c.strokeStyle = sorte() < 0.6 ? `rgba(20,20,25,${tra(0.1, 0.45)})` : `rgba(255,255,255,${tra(0.1, 0.35)})`; c.lineWidth = tra(1, 3.5); let x = sorte() * LATO, y = sorte() * LATO; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += tra(-12, 34), y += tra(-16, 16)); c.stroke(); }
    grana(c, 16000, 1, 3, 0.18);
  },
  sabbia(c) {
    riempi(c, grigio(214)); macchie(c, 60, 20, 90, ["#ffffff2c", "#6a4a2018"]);
    for (let y = 0; y < LATO; y += 16) { c.strokeStyle = "#6a4a2022"; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= LATO; x += 16) c.lineTo(x, y + 5 * Math.sin(x / LATO * Math.PI * 6 + y)); c.stroke(); }
    grana(c, 14000, 1, 2, 0.14);
  },
  corteccia(c) {
    riempi(c, grigio(150));
    for (let i = 0; i < 420; i++) { c.strokeStyle = sorte() < 0.55 ? `rgba(20,10,5,${tra(0.15, 0.5)})` : `rgba(255,245,225,${tra(0.1, 0.35)})`; c.lineWidth = tra(2, 7); const x = sorte() * LATO, y = sorte() * LATO; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + tra(-14, 14), y + 40, x + tra(-6, 6), y + tra(50, 120)); c.stroke(); }
  },
  // ---- ritagliate: fuori dalle foglie sono trasparenti ----
  foglie(c) {
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + tra(-0.2, 0.2); c.strokeStyle = "#5b4630"; c.lineWidth = 5; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.cos(a) * 170, 256 + Math.sin(a) * 170); c.stroke(); }
    for (let i = 0; i < 330; i++) {
      const a = sorte() * 6.28, r = Math.sqrt(sorte()) * 205, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, k = 0.5 + 0.5 * i / 330;
      foglia(c, x, y, tra(34, 54), a + tra(-1, 1), `rgb(${tra(120, 175) * k},${tra(165, 215) * k},${tra(70, 110) * k})`);
    }
  },
  aghi(c) {                                                             // ramo d'abete visto dall'alto, attaccato a sinistra
    c.lineCap = "round"; c.strokeStyle = "#5a4330"; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 256); c.lineTo(480, 256); c.stroke();
    const ago = (x, y, l, a) => { const v = tra(0.55, 1); c.strokeStyle = `rgb(${105 * v},${165 * v},${105 * v})`; c.lineWidth = tra(4, 6.5); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); };
    for (let x = 8; x < 480; x += 30) for (const s of [-1, 1]) {
      const lungo = 205 * (1 - x / 520) + 24, a = s * 0.95;
      c.strokeStyle = "#4e3b2a"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 256); c.lineTo(x + Math.cos(a) * lungo, 256 + Math.sin(a) * lungo); c.stroke();
      for (let k = 6; k < lungo; k += 8) for (const t of [-1, 1]) ago(x + Math.cos(a) * k, 256 + Math.sin(a) * k, tra(20, 32), a + t * 0.75);
    }
    for (let x = 0; x < 486; x += 7) for (const s of [-1, 1]) ago(x, 256, 26, s * 0.8);
  },
  ciuffo(c) {
    c.lineCap = "round";
    for (let i = 0; i < 95; i++) {
      const x = tra(70, 442), h = tra(180, 480) * (1 - Math.abs(x - 256) / 520), piega = (x - 256) * 0.35 + tra(-60, 60), k = tra(0.68, 1);
      const g = c.createLinearGradient(0, 512, 0, 512 - h); g.addColorStop(0, `rgb(${105 * k},${138 * k},${62 * k})`); g.addColorStop(1, `rgb(${215 * k},${232 * k},${135 * k})`);
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 9, 512); c.quadraticCurveTo(x, 512 - h * 0.6, x + piega, 512 - h); c.quadraticCurveTo(x + 10, 512 - h * 0.5, x + 9, 512); c.fill();
    }
  },
  palma(c) {                                                            // una fronda: attaccata a sinistra, punta a destra
    c.lineCap = "round"; c.strokeStyle = "#a8a65a"; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 256); c.lineTo(500, 256); c.stroke();
    for (let x = 6; x < 498; x += 11) for (const s of [-1, 1]) {
      const l = 225 * Math.sin(Math.PI * Math.min(1, 0.16 + x / 560)) + 12, k = tra(0.6, 1);
      foglia(c, x, 256, l, s * tra(0.85, 1.05), `rgb(${115 * k},${175 * k},${72 * k})`, 0.07);
    }
  },
  fiori(c) {
    DISEGNI.ciuffo(c);
    for (let i = 0; i < 26; i++) {
      const x = tra(50, 462), y = tra(60, 330), r = tra(17, 27), tinta = ["#ffffff", "#ffd43b", "#ff6b6b", "#c77dff", "#ff9ecb"][i % 5];
      c.strokeStyle = "#5f8a3a"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(256 + (x - 256) * 0.7, 500); c.stroke();
      c.fillStyle = tinta; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.05) * r * 0.62, y + Math.sin(k * 1.05) * r * 0.62, r * 0.55, r * 0.36, k * 1.05, 0, 7); c.fill(); }
      c.fillStyle = "#f2a900"; c.beginPath(); c.arc(x, y, r * 0.32, 0, 7); c.fill();
    }
  }
};

function creaPila() {
  const dati = new Uint8Array(LATO * LATO * 4 * NOMI.length);
  const nuova = () => { const t = document.createElement("canvas"); t.width = t.height = LATO; return t.getContext("2d", { willReadFrequently: true }); };
  NOMI.forEach((nome, n) => {
    const c = nuova(), taglio = n >= RITAGLIO, m = nuova();
    riempi(m, "#ffffff");
    DISEGNI[nome](c, m);
    const p = c.getImageData(0, 0, LATO, LATO).data, lucido = nome.startsWith("finestra") || nome === "vetrina" || nome === "porta" ? m.getImageData(0, 0, LATO, LATO).data : null;
    let somma = [0, 0, 0], peso = 0;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { somma[0] += p[i]; somma[1] += p[i + 1]; somma[2] += p[i + 2]; peso++; }
    somma = somma.map(v => v / Math.max(1, peso));
    const luce = (somma[0] + somma[1] + somma[2]) / 3, k = TINTE.has(nome) ? 204 / luce : 0.8, base = n * LATO * LATO * 4;
    for (let i = 0; i < p.length; i += 4) {
      const pieno = p[i + 3] > 8;
      for (let q = 0; q < 3; q++) dati[base + i + q] = Math.min(255, (pieno ? p[i + q] : somma[q]) * k);    // il vuoto prende il colore medio: niente aloni scuri
      dati[base + i + 3] = taglio ? p[i + 3] : lucido ? lucido[i] : 255;
    }
    // le trame ritagliate hanno le file dal basso verso l'alto, come le altre facce verticali
  });
  for (let n = 0; n < NOMI.length; n++) {                               // capovolge ogni strato: la v cresce verso l'alto
    const base = n * LATO * LATO * 4, riga = LATO * 4, tieni = new Uint8Array(riga);
    for (let y = 0; y < LATO / 2; y++) {
      const a = base + y * riga, b = base + (LATO - 1 - y) * riga;
      tieni.set(dati.subarray(a, a + riga)); dati.copyWithin(a, b, b + riga); dati.set(tieni, b);
    }
  }
  const t = new THREE.DataArrayTexture(dati, LATO, LATO, NOMI.length);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 6;
  t.needsUpdate = true;
  return t;
}
// Rumore morbido che si ripete: serve a nuvole, onde e montagne
function creaRumore() {
  const N = 256, dati = new Uint8Array(N * N * 4);
  const strato = (celle, s) => {
    const g = new Float32Array(celle * celle).map(() => sorte());
    return (x, y) => {
      const u = x / N * celle, v = y / N * celle, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
      const G = (m, n) => g[(n % celle) * celle + (m % celle)];
      return (G(i, j) * (1 - p) + G(i + 1, j) * p) * (1 - q) + (G(i, j + 1) * (1 - p) + G(i + 1, j + 1) * p) * q;
    };
  };
  for (let canale = 0; canale < 4; canale++) {
    const ottave = [4, 8, 16, 32, 64].map(strato);
    let min = 9, max = -9;
    const v = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, f = 0.5;
      for (const o of ottave) { s += o(x, y) * f; f *= 0.52; }
      v[y * N + x] = s; min = Math.min(min, s); max = Math.max(max, s);
    }
    for (let i = 0; i < v.length; i++) dati[i * 4 + canale] = 255 * (v[i] - min) / (max - min);
  }
  const t = new THREE.DataTexture(dati, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export const SOLE = new THREE.Vector3(0.62, 0.62, 0.42).normalize();   // da dove arriva la luce
export const comuni = {                                                // valori condivisi da tutti i disegnatori
  trame: { value: creaPila() }, rumore: { value: creaRumore() }, tempo: { value: 0 }, lineare: { value: 0 }, bagnato: { value: 0 },      // bagnato: quante pozzanghere ci sono, da 0 a 1
                           // lineare = 1 quando si disegna con tutta la luce vera (vedi finitura.js)
  coloreNebbia: { value: new THREE.Color() },                          // la foschia, già nel colore finale dello schermo
  coloreAlto: { value: new THREE.Color("#1c5fc4") }, coloreBasso: { value: new THREE.Color("#b5d6f5") }, versoSole: { value: SOLE }
};
const cieloFinto = `
  uniform vec3 coloreAlto, coloreBasso, versoSole;
  vec3 cieloVerso(vec3 r) { return r.y > 0.0 ? mix(coloreBasso, coloreAlto, pow(r.y, 0.6)) : mix(coloreBasso * 0.55, vec3(0.16, 0.17, 0.15), min(1.0, -r.y * 3.0)); }`;

// Il materiale di tutto lo scenario. "taglio" = foglie ed erba; "terreno" = prati con sabbia e roccia mescolate
function scenario({ taglio = false, terreno = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: taglio });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, comuni);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute float strato; attribute float vento; ${terreno ? "attribute vec2 miscela; varying vec2 vMiscela;" : ""}
      uniform float tempo; varying vec3 vTrama; varying vec3 vMondo; varying vec2 vSuolo;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vTrama = vec3(uv, strato);
      ${terreno ? "vMiscela = miscela;" : ""}
      vec4 posto = vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        posto = instanceMatrix * posto;
      #endif
      float fase = tempo * 1.6 + posto.x * 0.21 + posto.z * 0.17;
      transformed.x += vento * (sin(fase) * 0.10 + sin(fase * 2.7 + position.y * 1.3 + position.z) * 0.045);
      transformed.z += vento * (cos(fase * 0.8) * 0.07 + sin(fase * 3.1 + position.x * 1.7) * 0.04);`)
      .replace("#include <project_vertex>", `#include <project_vertex>
      vMondo = -mvPosition.xyz;
      vec4 suolo = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        suolo = instanceMatrix * suolo;
      #endif
      suolo = modelMatrix * suolo; vSuolo = suolo.xz - suolo.y * vec2(1.0, 0.68);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform mediump sampler2DArray trame; varying vec3 vTrama; varying vec3 vMondo; varying vec2 vSuolo; uniform sampler2D rumore; uniform float tempo, bagnato, lineare; float pozza, umido; ${terreno ? "varying vec2 vMiscela;" : ""}
      ${cieloFinto}
      float nubi() { vec2 p = (vSuolo - tempo * vec2(7.0, 3.0)) / 760.0; return 1.0 - 0.27 * smoothstep(0.52, 0.68, texture2D(rumore, p).r * 0.75 + texture2D(rumore, p * 3.7).g * 0.25); }      // l'ombra delle nuvole che passano`)
      .replace("#include <color_fragment>", terreno ? `
        vec3 prato = texture(trame, vec3(vTrama.xy, ${STRATO.erba}.0)).rgb;
        vec3 grande = texture(trame, vec3(vTrama.yx * 0.071, ${STRATO.erba}.0)).rgb;
        prato *= 0.45 + grande * 0.95;
        vec3 rena = texture(trame, vec3(vTrama.xy, ${STRATO.sabbia}.0)).rgb, sasso = texture(trame, vec3(vTrama.xy * 0.4, ${STRATO.roccia}.0)).rgb;
        prato = mix(prato, rena, vMiscela.x);
        prato = mix(prato, sasso, smoothstep(0.35, 0.65, vMiscela.y + (sasso.g - 0.6) * 0.5));
        diffuseColor.rgb *= vColor * prato * 1.63 * nubi();` : `
        vec4 tela = texture(trame, vec3(vTrama.xy, floor(vTrama.z + 0.5)));
        diffuseColor.rgb *= vColor * tela.rgb * 1.63 * nubi();
        pozza = umido = 0.0;
        ${taglio ? "" : `if (bagnato > 0.01 && abs(vTrama.z - ${STRATO.asfalto}.0) < 0.5) {      // pozzanghere nelle conche dell'asfalto, con attorno un alone umido più scuro
          float conca = texture2D(rumore, vSuolo / 31.0).r * 0.62 + texture2D(rumore, vSuolo / 9.0).g * 0.30 + tela.g * 0.08;
          umido = smoothstep(0.62 - 0.12 * bagnato, 0.68 - 0.05 * bagnato, conca) * min(1.0, bagnato * 1.5); pozza = smoothstep(0.66 - 0.055 * bagnato, 0.675 - 0.045 * bagnato, conca) * min(1.0, bagnato * 1.5);
          diffuseColor.rgb *= (1.0 - 0.34 * umido) * (1.0 - 0.30 * pozza);
        }`}
        ${taglio ? `
        if (vTrama.z > ${RITAGLIO - 0.5}) {
          vec2 dx = dFdx(vTrama.xy) * 512.0, dy = dFdy(vTrama.xy) * 512.0;
          float lontano = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
          float a = tela.a * (1.0 + lontano * 0.28);                    // da lontano le foglie non si diradano
          diffuseColor.a = clamp((a - 0.5) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0);
          if (diffuseColor.a < 0.05) discard;
        }` : ""}`)
      .replace("#include <normal_fragment_begin>", taglio ? `#include <normal_fragment_begin>
        if (vTrama.z > ${RITAGLIO - 0.5}) normal = normalize(vNormal);` : "#include <normal_fragment_begin>")
      .replace("#include <opaque_fragment>", terreno ? "#include <opaque_fragment>" : taglio ? `
        if (vTrama.z > ${RITAGLIO - 0.5}) {                             // le foglie in controluce si accendono di verde chiaro
          float contro = pow(max(dot(normalize(vMondo), -normalize((viewMatrix * vec4(versoSole, 0.0)).xyz)), 0.0), 2.0);
          outgoingLight += diffuseColor.rgb * vec3(1.0, 1.05, 0.45) * (0.10 + 1.1 * contro);
        }
        #include <opaque_fragment>` : `
        float specchio = 1.0 - tela.a;
        if (specchio > 0.05) {                                          // i vetri riflettono il cielo
          vec3 V = normalize(vMondo), R = inverseTransformDirection(reflect(-V, normal), viewMatrix);
          outgoingLight = mix(outgoingLight, cieloVerso(R), specchio * (0.22 + 0.7 * pow(1.0 - clamp(dot(V, normal), 0.0, 1.0), 3.0)));
          outgoingLight += vec3(1.0, 0.9, 0.7) * pow(max(dot(R, versoSole), 0.0), 220.0) * specchio * 3.0;
        }
        if (abs(vTrama.z - ${STRATO.asfalto}.0) < 0.5) {               // l'asfalto, visto di striscio, riflette il cielo e il sole
          vec3 V = normalize(vMondo), M = normalize(normal + (tela.rgb - 0.5) * 0.05 * (1.0 - pozza)), R = inverseTransformDirection(reflect(-V, M), viewMatrix);
          float f = pow(1.0 - clamp(dot(V, M), 0.0, 1.0), 5.0), q = mix(f * 0.32, 0.14 + 0.80 * pow(1.0 - clamp(dot(V, M), 0.0, 1.0), 3.0), pozza) + umido * (1.0 - pozza) * f * 0.35;
          vec3 cielo = cieloVerso(R); cielo = mix(cielo, vec3(dot(cielo, vec3(0.3, 0.5, 0.2))) * 1.12, 0.35 * pozza);
          outgoingLight = mix(outgoingLight, mix(mix(vec3(dot(cielo, vec3(0.33))), cielo, 0.55), cielo, pozza), min(q, 0.92)) + vec3(1.0, 0.86, 0.62) * pow(max(dot(R, versoSole), 0.0), mix(26.0, 240.0, pozza)) * mix(0.30, 3.0, pozza);
          diffuseColor.a = 1.0 - min(0.92, max(pozza * q, umido * q));      // quanto riflette: serve ai riflessi in tempo reale di finitura.js
        }
        gl_FragColor = vec4(outgoingLight, lineare > 0.5 ? diffuseColor.a : 1.0);`);
  };
  m.customProgramCacheKey = () => "scenario" + taglio + terreno;
  return m;
}
export const matOpaco = scenario(), matFoglie = scenario({ taglio: true }), matTerreno = scenario({ terreno: true });
// l'ombra delle foglie deve avere la forma delle foglie
export const ombraFoglie = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
ombraFoglie.onBeforeCompile = s => {
  s.uniforms.trame = comuni.trame;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float strato; varying vec3 vTrama;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTrama = vec3(uv, strato);");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform mediump sampler2DArray trame; varying vec3 vTrama;")
    .replace("#include <map_fragment>", `if (vTrama.z > ${RITAGLIO - 0.5} && texture(trame, vec3(vTrama.xy, floor(vTrama.z + 0.5))).a < 0.35) discard;`);
};

// Montagne: prato e bosco in basso, roccia sui pendii, neve in alto. La forma "alt" va da 0 (piede) a 1 (vetta)
export function matMontagna({ prato = "#4f7a3c", bosco = "#2f5a33", roccia = "#8a8d92", neve = "#f4f8ff", quotaNeve = 0.6, foschia = 0, scala = 0.02, nebbia = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, fog: false });
  const propri = { cPrato: { value: new THREE.Color(prato) }, cBosco: { value: new THREE.Color(bosco) }, cRoccia: { value: new THREE.Color(roccia) }, cNeve: { value: new THREE.Color(neve) },
    quotaNeve: { value: quotaNeve }, foschia: { value: foschia }, scalaTrama: { value: scala } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, comuni, propri);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float alt; varying float vAlt; varying vec3 vPosto; varying vec3 vSu;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vAlt = alt; vec4 posto = vec4(position, 1.0); vec3 su = normal;
        #ifdef USE_INSTANCING
          posto = instanceMatrix * posto; su = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
        #endif
        vPosto = posto.xyz; vSu = su;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform mediump sampler2DArray trame; uniform sampler2D rumore; uniform vec3 cPrato, cBosco, cRoccia, cNeve; uniform float quotaNeve, foschia, scalaTrama; uniform vec3 coloreNebbia; uniform float lineare;
      varying float vAlt; varying vec3 vPosto; varying vec3 vSu; ${cieloFinto}`)
      .replace("#include <color_fragment>", `
        vec3 su = normalize(vSu); su.y = abs(su.y);
        vec2 t = vec2(vPosto.x + vPosto.z * 0.8, vPosto.y * 1.3 + vPosto.z * 0.3) * scalaTrama;
        float grosso = texture2D(rumore, t * 0.21).r, fine = texture2D(rumore, t * 1.7).g;
        vec3 sasso = texture(trame, vec3(t, ${STRATO.roccia}.0)).rgb * 0.7 + texture(trame, vec3(t * 0.23, ${STRATO.roccia}.0)).rgb * 0.7;
        vec3 verde = mix(cBosco, cPrato, smoothstep(0.42, 0.6, grosso + (fine - 0.5) * 0.3)) * (0.6 + fine * 0.8);
        float ripido = 1.0 - smoothstep(0.45, 0.8, su.y + (fine - 0.5) * 0.35);
        float r = clamp(smoothstep(0.22, 0.5, vAlt + (grosso - 0.5) * 0.35) + ripido * smoothstep(0.08, 0.3, vAlt), 0.0, 1.0);
        vec3 tinta = mix(verde, cRoccia * sasso, r);
        float n = smoothstep(quotaNeve - 0.05, quotaNeve + 0.07, vAlt + (grosso - 0.5) * 0.28 + (fine - 0.5) * 0.16 - ripido * 0.12);
        diffuseColor.rgb = mix(tinta, cNeve, n);`)
      .replace("#include <fog_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, coloreNebbia, pow((foschia + ${nebbia ? "min(0.42, length(vViewPosition) * 0.00042)" : "0.0"}) * (1.0 - 0.5 * vAlt), 1.0 + lineare * 1.3));
        #include <fog_fragment>`);
  };
  m.customProgramCacheKey = () => "montagna" + nebbia;
  m.userData.propri = propri;
  return m;
}

// Acqua: onde che si muovono, riflesso del cielo e scintille di sole. "riva" = schiuma vicino alla costa della città
export function matAcqua({ fondo = "#0f4f78", chiaro = "#2aa3b5", riva = false } = {}) {
  return new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), rumore: comuni.rumore, tempo: comuni.tempo, lineare: comuni.lineare, coloreAlto: comuni.coloreAlto, coloreBasso: comuni.coloreBasso, versoSole: comuni.versoSole,
      fondo: { value: new THREE.Color(fondo) }, chiaro: { value: new THREE.Color(chiaro) } },
    vertexShader: `varying vec3 vPosto;
      #include <common>
      #include <fog_pars_vertex>
      void main() { vec4 p = modelMatrix * vec4(position, 1.0); vPosto = p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D rumore; uniform float tempo, lineare; uniform vec3 fondo, chiaro; varying vec3 vPosto;
      #include <common>
      ${cieloFinto}
      #include <fog_pars_fragment>
      void main() {
        vec3 V = cameraPosition - vPosto; float d = length(V); V /= d;
        vec2 p = vPosto.xz;
        vec4 a = texture2D(rumore, p * 0.021 + vec2(tempo * 0.012, tempo * 0.008)), b = texture2D(rumore, p.yx * 0.057 - vec2(tempo * 0.02, tempo * -0.013)), c = texture2D(rumore, p * 0.23 + tempo * 0.03);
        vec4 e = texture2D(rumore, p.yx * 0.83 - tempo * vec2(0.05, 0.03));
        vec2 onda = (a.rg - 0.5) * 0.16 + (b.gb - 0.5) * 0.3 + (c.rb - 0.5) * 0.42 + (e.rg - 0.5) * 0.3 / (1.0 + d * 0.02);
        vec3 N = normalize(vec3(onda.x, 1.0 + d * 0.004, onda.y)), R = reflect(-V, N); R.y = abs(R.y);
        float F = 0.05 + 0.85 * pow(1.0 - max(dot(V, N), 0.0), 4.0);
        vec3 col = mix(fondo, chiaro, clamp(a.b * 0.8 + b.r * 0.4 - 0.25, 0.0, 1.0));
        ${riva ? `float costa = 1150.0 + 14.0 * sin(p.x / 170.0), s = p.y - costa;
        col = mix(vec3(0.35, 0.78, 0.74), col, smoothstep(-2.0, 60.0, s + a.r * 14.0));` : ""}
        col = mix(col, cieloVerso(R), F);
        col += vec3(1.0, 0.92, 0.75) * pow(max(dot(R, versoSole), 0.0), 320.0) * 1.8;
        ${riva ? `float schiuma = smoothstep(0.52, 0.6, c.g) * smoothstep(12.0, 0.0, abs(s - 6.0 - 5.0 * sin(tempo * 0.7 + p.x * 0.03))) + smoothstep(5.0, 0.0, s) * smoothstep(0.35, 0.6, c.r + a.g * 0.3);
        col = mix(col, vec3(0.95), clamp(schiuma, 0.0, 0.9));` : `col += smoothstep(0.72, 0.8, c.g * 0.6 + a.r * 0.5) * 0.12;`}
        gl_FragColor = vec4(col, 1.0 - lineare * F * 0.85);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}
