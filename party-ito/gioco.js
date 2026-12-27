// Party Ito: Caccia alla foto, Ladri di colori, Il Mostro Affamato.
// Le foto restano sul telefono: in rete vanno solo soprannomi, punteggi e voti.
import { apriRete } from "./rete.js";

const GIOCHI = {
  caccia: { icona: "📸", nome: "Caccia alla foto", turni: 5, secondi: 120, nota: "Trova la cosa richiesta, fotografala e fatti dare l'ok dagli amici." },
  colori: { icona: "🎨", nome: "Ladri di colori", turni: 8, secondi: 90, nota: "Trova il colore nel mondo vero. Chi vince il turno lo mette nel suo arcobaleno e ne ruba uno." },
  mostro: { icona: "👾", nome: "Il Mostro Affamato", turni: 5, secondi: 90, nota: "Sfamate il mostro… ma uno di voi può avvelenarlo di nascosto (da 3 giocatori)." }
};
const MISSIONI = ["una panchina", "qualcosa di rosso e tondo", "un cane (chiedi al padrone!)", "un numero 7", "una cosa più vecchia di voi", "una foglia gigante",
  "una faccia in un oggetto", "qualcosa a righe", "una bicicletta buffa", "un tombino decorato", "tre cose gialle insieme", "un'ombra strana",
  "una lettera N", "qualcosa che fa rumore", "un fiore piccolissimo", "un cartello divertente", "una cosa morbida", "un sasso a forma di qualcosa"];
const COLORI = [["rosso pomodoro", "#d93a2b"], ["arancione carota", "#f08a1d"], ["giallo limone", "#f4d423"], ["verde prato", "#4f9b3a"],
  ["verde acqua", "#2bb3a3"], ["azzurro cielo", "#6db7ee"], ["blu jeans", "#3b5f8a"], ["viola melanzana", "#6b3fa0"], ["rosa chewing gum", "#f27bb0"],
  ["marrone cioccolato", "#7a4a2b"], ["grigio asfalto", "#7d8086"], ["bianco latte", "#f1efe8"]];
const COSE = ["qualcosa di ruvido", "qualcosa di freddo", "qualcosa di tondo", "qualcosa di morbidissimo", "qualcosa che profuma", "qualcosa di più lungo del tuo braccio", "qualcosa di trasparente"];

const pagina = document.getElementById("pagina");
const caso = v => v[Math.floor(Math.random() * v.length)];
const mischia = v => [...v].sort(() => Math.random() - 0.5);
let rete, codice = "", S = null, io = "", disegnato = "", fotoLocale = "", mio = {}, scade = 0, turnoVisto = "";

// ---------- piccoli aiuti per costruire la pagina (mai testo degli altri come HTML) ----------
function el(tipo, proprieta = {}, ...figli) {
  const e = document.createElement(tipo);
  for (const [k, v] of Object.entries(proprieta)) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : k in e ? e[k] = v : e.setAttribute(k, v);
  e.append(...figli.filter(f => f !== null && f !== false && f !== undefined));
  return e;
}
const P = (t, classe = "") => el("p", { className: classe }, t);
const carta = (...f) => el("div", { className: "carta" }, ...f);
const B = (t, azione, classe = "") => el("button", { className: classe, onclick: azione }, t);
const mostra = (...f) => pagina.replaceChildren(...f.filter(Boolean), ...(S ? [bottoneAbbandona()] : []));

// uscire dalla partita: due tocchi, così non succede per sbaglio
let uscitaArmata = 0;
function bottoneAbbandona() {
  const sicuro = () => Date.now() - uscitaArmata < 3000;
  const b = B(sicuro() ? "Sicuro? Tocca ancora" : "✖ Abbandona gioco", async () => {
    if (!sicuro()) {
      uscitaArmata = Date.now();
      b.textContent = "Sicuro? Tocca ancora";
      return setTimeout(() => b.isConnected && (b.textContent = "✖ Abbandona gioco"), 3000);
    }
    const altri = giocatori().filter(([id]) => id !== io), modifiche = { [`giocatori.${io}.uscito`]: true };
    if (sonoCapo() && altri.length) modifiche.capo = altri[0][0];        // il comando passa a un altro
    if (S.avvelenatore === io) modifiche.avvelenatore = null;
    sessionStorage.removeItem("stanza");
    try { await manda(modifiche); } finally { location.href = "./"; }
  }, "piano");
  return b;
}

const giocatori = () => Object.entries(S.giocatori).filter(([, g]) => !g.uscito).sort((a, b) => a[1].entrato - b[1].entrato);
const nomeDi = id => S.giocatori[id]?.nome ?? "?";
const sonoCapo = () => S.capo === io;
const manda = m => rete.aggiorna(codice, m);

// ---------- ingresso ----------
function ingresso(errore) {
  const nome = el("input", { placeholder: "Il tuo soprannome", maxLength: 12, value: localStorage.partyitoNome ?? "" });
  const cod = el("input", { placeholder: "Codice stanza", maxLength: 5, value: new URLSearchParams(location.search).get("s") ?? "", autocapitalize: "characters" });
  const entra = async nuova => {
    const n = nome.value.trim();
    if (!n) return nome.focus();
    localStorage.partyitoNome = n;
    codice = nuova ? Array.from({ length: 5 }, () => caso([..."ABCDEFGHJKLMNPQRSTUVWXYZ"])).join("") : cod.value.trim().toUpperCase();
    const me = { nome: n, punti: 0, colori: [], entrato: Date.now() };
    try {
      if (nuova) await rete.crea(codice, { fase: "sala", gioco: "caccia", turno: 0, capo: io, giocatori: { [io]: me }, creata: Date.now() });
      else {
        const d = await rete.leggi(codice);
        if (!d) return ingresso("Stanza non trovata: controlla il codice.");
        if (!d.giocatori[io]) await rete.aggiorna(codice, { ["giocatori." + io]: me });
        else if (d.giocatori[io].uscito) await rete.aggiorna(codice, { [`giocatori.${io}.uscito`]: false });
      }
    } catch { return ingresso("Collegamento non riuscito. Riprova."); }
    sessionStorage.stanza = codice;
    rete.ascolta(codice, aggiornato);
  };
  mostra(el("h1", {}, "Party Ito 👾"), errore && P(errore),
    carta(nome, B("➕ Crea una stanza", () => entra(true))),
    carta(cod, B("Entra", () => entra(false), "piano")),
    rete.prova && P("Modalità prova: si gioca solo su questo telefono, aprendo più schede.", "piccolo"),
    P("Niente account, niente posizione, le foto restano sul tuo telefono.", "piccolo"),
    el("a", { href: "../guida-auto/" }, "⬅ Giochi Ito"));
}

// ---------- quando cambia qualcosa nella stanza ----------
function aggiornato(d) {
  if (!d) return;
  S = d;
  const turno = S.gioco + S.turno + (S.creata ?? "");
  if (turno !== turnoVisto) {                       // turno nuovo: si riparte puliti
    turnoVisto = turno; fotoLocale = ""; mio = {};
    scade = Date.now() + GIOCHI[S.gioco].secondi * 1000;
  }
  disegna();
  if (sonoCapo()) arbitra();
}
function disegna() {
  // si ridisegna solo se è cambiato qualcosa che si vede (per non perdere il dito su un bottone)
  const firma = JSON.stringify([S, fotoLocale.length, mio]);
  if (firma === disegnato) return;
  disegnato = firma;
  ({ sala, gioca, esito, voto, fine })[S.fase]();
}
const ridisegna = () => { disegnato = ""; disegna(); };

function sala() {
  const link = location.origin + location.pathname + "?s=" + codice;
  const qr = el("div", { id: "qr" });
  mostra(el("h2", {}, "Stanza"), el("div", { className: "codice" }, codice), !rete.prova && qr,
    carta(...giocatori().map(([id, g]) => P((id === S.capo ? "👑 " : "🙂 ") + g.nome))),
    ...Object.entries(GIOCHI).map(([k, g]) => carta(
      B(`${g.icona} ${g.nome}`, () => sonoCapo() && manda({ gioco: k }), S.gioco === k ? "" : "piano"), P(g.nota, "piccolo"))),
    sonoCapo() ? B("▶️ Si gioca!", inizia, "si") : P("Aspetta che " + nomeDi(S.capo) + " faccia partire."));
  if (!rete.prova && window.QRCode) new QRCode(qr, { text: link, width: 160, height: 160 });
}

// ---------- il capo (chi ha creato la stanza) fa da arbitro ----------
function nuovaMissione(gioco, turno, gia = []) {
  if (gioco === "caccia") return { tipo: "foto", testo: caso(MISSIONI.filter(m => !gia.includes(m))) };
  if (gioco === "colori") { const [testo, tinta] = caso(COLORI.filter(c => !gia.includes(c[0]))); return { tipo: "colore", testo, tinta }; }
  const tipo = ["colore", "rumore", "scossa", "cosa"][(turno - 1) % 4];
  if (tipo === "colore") { const [testo, tinta] = caso(COLORI); return { tipo, testo, tinta }; }
  return { tipo, testo: tipo === "rumore" ? "un bel RUMORE forte" : tipo === "scossa" ? "una scossa fortissima" : caso(COSE) };
}
let gia = [];
function inizia() {
  gia = [];
  const m = nuovaMissione(S.gioco, 1);
  gia.push(m.testo);
  const modifiche = { fase: "gioca", turno: 1, turni: GIOCHI[S.gioco].turni, missione: m, risposte: {}, voti: {}, esito: null, furto: null, sospetti: {}, cibo: 0, veleno: 0, creata: Date.now(),
    avvelenatore: S.gioco === "mostro" && giocatori().length >= 3 ? caso(giocatori())[0] : null };
  for (const [id] of giocatori()) { modifiche[`giocatori.${id}.punti`] = 0; modifiche[`giocatori.${id}.colori`] = []; }
  manda(modifiche);
}
const presente = id => S.giocatori[id] && !S.giocatori[id].uscito;
const approvato = id => { const v = Object.entries(S.voti?.[id] ?? {}).filter(([chi]) => presente(chi)).map(x => x[1]); return v.filter(Boolean).length > v.filter(x => !x).length || giocatori().length === 1; };
function arbitra(forza = false) {
  if (S.fase === "voto" && (forza || Object.keys(S.sospetti ?? {}).filter(presente).length >= giocatori().length)) return manda({ fase: "fine" });
  if (S.fase !== "gioca") return;
  const risposte = Object.fromEntries(Object.entries(S.risposte ?? {}).filter(([id]) => presente(id))), tutti = giocatori().map(g => g[0]);
  let completo = tutti.every(id => risposte[id]);
  if (S.gioco === "caccia") completo &&= tutti.every(id => Object.keys(S.voti?.[id] ?? {}).filter(presente).length >= tutti.length - 1);
  if (!completo && !forza && Date.now() < scade) return;
  const m = {}, righe = [];
  if (S.gioco === "caccia") {
    const buoni = Object.keys(risposte).filter(approvato).sort((a, b) => risposte[a].ora - risposte[b].ora);
    buoni.forEach((id, n) => { m[`giocatori.${id}.punti`] = S.giocatori[id].punti + (n ? 1 : 3); righe.push(`${nomeDi(id)} +${n ? 1 : 3}`); });
  } else if (S.gioco === "colori") {
    const ordine = Object.entries(risposte).sort((a, b) => b[1].voto - a[1].voto);
    ordine.forEach(([id, r]) => righe.push(`${nomeDi(id)}: ${r.voto}/100`));
    if (ordine[0]?.[1].voto >= 40) {
      const id = ordine[0][0];
      m[`giocatori.${id}.colori`] = [...S.giocatori[id].colori, S.missione.tinta];
      m.furto = { ladro: id };
      righe.unshift(`🌈 ${nomeDi(id)} conquista il colore!`);
    } else righe.unshift("Nessuno ci è andato abbastanza vicino.");
  } else {
    const bocconi = Object.values(risposte).map(r => r.cibo);
    const buoni = bocconi.filter(c => c > 0).length, cattivi = bocconi.filter(c => c < 0).length;
    m.cibo = S.cibo + buoni; m.veleno = S.veleno + cattivi;
    righe.push(`🍖 Bocconi buoni: ${buoni}`, cattivi ? `☠️ Qualcuno l'ha avvelenato! (${cattivi})` : "Nessun veleno… per ora.");
  }
  manda({ ...m, fase: "esito", esito: righe });
}
setInterval(() => {
  if (!S || S.fase !== "gioca") return;
  const t = document.getElementById("tempo");
  if (t) t.textContent = "⏱️ " + Math.max(0, Math.ceil((scade - Date.now()) / 1000));
  if (sonoCapo()) arbitra();
}, 500);
function avanti() {
  const colori = S.gioco === "colori", vinto = colori && giocatori().some(g => g[1].colori.length >= 5);
  if (S.turno >= S.turni || vinto) return manda({ fase: S.gioco === "mostro" && S.avvelenatore ? "voto" : "fine" });
  const m = nuovaMissione(S.gioco, S.turno + 1, gia);
  gia.push(m.testo);
  manda({ fase: "gioca", turno: S.turno + 1, missione: m, risposte: {}, voti: {}, esito: null, furto: null });
}

// ---------- il turno ----------
function fotocamera(testo, quando) {
  const campo = el("input", { type: "file", accept: "image/*", capture: "environment", hidden: true, onchange: e => e.target.files[0] && quando(e.target.files[0]) });
  return el("label", { className: "scatta" }, testo, campo);
}
async function immagine(file) {                     // la foto viene rimpicciolita e resta in memoria
  const bmp = await createImageBitmap(file), k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
  const tela = el("canvas", { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  tela.getContext("2d").drawImage(bmp, 0, 0, tela.width, tela.height);
  return tela;
}
// colore: media del riquadro centrale, confrontata "come la vede l'occhio" (spazio Lab)
function lab([r, g, b]) {
  const c = v => (v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  [r, g, b] = [c(r), c(g), c(b)];
  const f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function punteggio(tela, tinta) {
  const l = Math.max(1, Math.round(tela.width * 0.3)), a = Math.max(1, Math.round(tela.height * 0.3));
  const d = tela.getContext("2d").getImageData((tela.width - l) / 2, (tela.height - a) / 2, l, a).data, m = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / (d.length / 4);
  const uno = lab(m), due = lab([1, 3, 5].map(i => parseInt(tinta.slice(i, i + 2), 16)));
  return Math.max(0, Math.round(100 - 1.5 * Math.hypot(uno[0] - due[0], uno[1] - due[1], uno[2] - due[2])));
}
const rispondi = dati => manda({ ["risposte." + io]: { ...dati, ora: Date.now() } });

async function ascoltaRumore() {
  try {
    const flusso = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audio = new AudioContext(), analisi = audio.createAnalyser();
    await audio.resume();
    audio.createMediaStreamSource(flusso).connect(analisi);
    const d = new Uint8Array(analisi.fftSize);
    let massimo = 0;
    const fine = Date.now() + 3000;
    mio.nota = "🎤 Ascolto…"; ridisegna();
    while (Date.now() < fine) {
      analisi.getByteTimeDomainData(d);
      for (const v of d) massimo = Math.max(massimo, Math.abs(v - 128));
      await new Promise(r => setTimeout(r, 60));
    }
    flusso.getTracks().forEach(t => t.stop()); audio.close();
    mio.fatto = massimo > 45;
    mio.nota = mio.fatto ? "Che baccano!" : "Troppo piano, riprova.";
  } catch { mio.fatto = true; mio.nota = "Microfono non disponibile: fallo sentire agli amici!"; }
  ridisegna();
}
async function ascoltaScossa() {
  if (window.DeviceMotionEvent?.requestPermission) await DeviceMotionEvent.requestPermission().catch(() => {});
  let massimo = 0, letture = 0;
  const senti = e => { const a = e.accelerationIncludingGravity; if (a?.x != null) { letture++; massimo = Math.max(massimo, Math.hypot(a.x, a.y, a.z)); } };
  addEventListener("devicemotion", senti);
  mio.nota = "📳 Scuoti (tienilo stretto)!"; ridisegna();
  setTimeout(() => {
    removeEventListener("devicemotion", senti);
    mio.fatto = !letture || massimo > 22;
    mio.nota = !letture ? "Sensore non disponibile: mostra agli amici come scuoti!" : mio.fatto ? "Che scossa!" : "Più forte, riprova.";
    ridisegna();
  }, 3000);
}

// Il bottone è uguale per tutti: un tocco nutre; tenendo premuto 1 secondo l'avvelenatore avvelena
let premutoDa = 0;                                   // fuori dalla funzione: resiste se la pagina si ridisegna
function bocca() {
  const su = () => {
    if (!premutoDa) return;
    const lungo = Date.now() - premutoDa > 900;
    premutoDa = 0;
    rispondi({ cibo: lungo && S.avvelenatore === io ? -1 : 1 });
  };
  return el("button", { className: "si", onpointerdown: () => premutoDa = Date.now(), onpointerup: su,
    onpointercancel: () => premutoDa = 0, oncontextmenu: e => e.preventDefault() }, "🍖 Dai da mangiare");
}
function disegnoMostro() {
  const stomaco = Math.min(1, (S.cibo ?? 0) / Math.max(1, S.turni * giocatori().length * 0.8)), male = Math.min(1, (S.veleno ?? 0) / 4);
  const r = 24 + 20 * stomaco, colore = `hsl(${120 - 80 * male},${65 - 25 * male}%,${68 - 22 * male}%)`;
  const occhi = 2 + Math.floor(stomaco * 2.99);
  const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg");
  s.id = "mostro"; s.setAttribute("viewBox", "0 0 100 100");
  const f = (tipo, a) => { const e = document.createElementNS(ns, tipo); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); s.append(e); };
  if (stomaco > 0.35) for (const l of [-1, 1]) f("path", { d: `M${50 + l * r * 0.6} ${55 - r * 0.7}l${l * 9} -14 ${l * 3} 17z`, fill: "#ffe6a0" });
  f("circle", { cx: 50, cy: 55, r, fill: colore });
  for (let i = 0; i < occhi; i++) {
    const x = 50 + (i - (occhi - 1) / 2) * r * 0.5;
    f("circle", { cx: x, cy: 55 - r * 0.3, r: r * 0.2, fill: "#fff" });
    f("circle", { cx: x, cy: 55 - r * 0.26, r: r * 0.09, fill: "#1b1330" });
  }
  f("path", { d: `M${50 - r * 0.6} ${55 + r * 0.25}q${r * 0.6} ${male > 0.4 ? -r * 0.35 : r * 0.7} ${r * 1.2} 0z`, fill: "#3a1030", stroke: "#3a1030", "stroke-width": 3 });
  if (male > 0.2) f("circle", { cx: 50 + r * 0.8, cy: 55 - r * 0.5, r: 4, fill: "#8fd3ff" });
  return s;
}
function testata() {
  const g = GIOCHI[S.gioco];
  return [P(`${g.icona} ${g.nome} · turno ${S.turno} di ${S.turni}`, "piccolo"), el("div", { id: "tempo" }, "⏱️")];
}
function gioca() {
  const m = S.missione, fatta = S.risposte?.[io], mostroGioco = S.gioco === "mostro";
  const pezzi = [...testata(), mostroGioco && disegnoMostro(),
    carta(P(mostroGioco ? "Il mostro vuole…" : S.gioco === "colori" ? "Trova il colore" : "Trova e fotografa"), el("h2", {}, m.testo), m.tinta && el("div", { className: "tinta", style: "background:" + m.tinta })),
    mostroGioco && S.avvelenatore && P(S.avvelenatore === io ? "🤫 Sei l'avvelenatore: tieni premuto il bottone del cibo per avvelenare, un tocco per fare finta di niente." : "Tocca il bottone per sfamarlo. Occhio: c'è un avvelenatore.", "piccolo")];
  if (fatta) pezzi.push(P("✅ Fatto! Aspetta gli altri."), fatta.voto !== undefined && P(`Il tuo colore vale ${fatta.voto}/100`));
  else if (m.tipo === "colore") {
    if (mio.voto !== undefined) pezzi.push(P(`Punteggio: ${mio.voto}/100`));
    pezzi.push(fotocamera(mio.voto === undefined ? "📷 Scatta (colore al centro)" : "📷 Riprova", async f => { const v = punteggio(await immagine(f), m.tinta); mio.voto = v; mio.fatto = v >= 45; ridisegna(); }));
    if (mostroGioco) pezzi.push(mio.fatto ? bocca() : mio.voto !== undefined && P("Il mostro lo vuole più simile (almeno 45).", "piccolo"));
    else if (mio.voto !== undefined) pezzi.push(B("Tengo questo", () => rispondi({ voto: mio.voto }), "si"));
  } else if (m.tipo === "foto") {
    if (fotoLocale) pezzi.push(el("img", { id: "foto", src: fotoLocale, alt: "La tua foto" }), B("🙌 Trovato! (mostrala agli amici)", () => rispondi({ trovato: true }), "si"));
    pezzi.push(fotocamera(fotoLocale ? "📷 Rifai" : "📷 Scatta la foto", async f => { fotoLocale = (await immagine(f)).toDataURL("image/jpeg", 0.8); ridisegna(); }));
  } else {
    if (mio.nota) pezzi.push(P(mio.nota));
    if (mio.fatto) pezzi.push(bocca());
    else if (m.tipo === "rumore") pezzi.push(B("🎤 Faccio rumore", ascoltaRumore));
    else if (m.tipo === "scossa") pezzi.push(B("📳 Scuoto", ascoltaScossa));
    else pezzi.push(B("🖐️ Ce l'ho! (mostralo agli amici)", () => { mio.fatto = true; ridisegna(); }));
  }
  if (S.gioco === "caccia") {
    if (fatta && fotoLocale) pezzi.push(el("img", { id: "foto", src: fotoLocale, alt: "La tua foto" }));
    for (const id of Object.keys(S.risposte ?? {}).filter(presente)) if (id !== io && S.voti?.[id]?.[io] === undefined)
      pezzi.push(carta(P(`${nomeDi(id)} dice di averla trovata: guarda il suo telefono.`),
        el("div", { className: "fila" }, B("✅ Vale", () => manda({ [`voti.${id}.${io}`]: true }), "si"), B("❌ No", () => manda({ [`voti.${id}.${io}`]: false }), "no"))));
  }
  if (sonoCapo()) pezzi.push(B("⏭️ Chiudi il turno", () => arbitra(true), "piano"));
  mostra(...pezzi);
}

const arcobaleno = g => el("span", {}, ...g.colori.map(c => el("span", { className: "pallino", style: "background:" + c })));
function classifica() {
  return carta(...giocatori().sort((a, b) => b[1].colori.length - a[1].colori.length || b[1].punti - a[1].punti)
    .map(([, g]) => S.gioco === "colori" ? el("p", {}, g.nome + " ", arcobaleno(g)) : P(`${g.nome}: ${g.punti} punti`)));
}
function esito() {
  const furto = S.furto, pezzi = [el("h2", {}, "Risultato del turno"), S.gioco === "mostro" && disegnoMostro(),
    carta(...(S.esito ?? []).map(r => P(r))), S.gioco !== "mostro" && classifica()];
  // il ladro di colori sceglie chi derubare
  if (S.gioco === "colori" && furto?.ladro === io && !furto.fatto) {
    const vittime = giocatori().filter(([id, g]) => id !== io && g.colori.length);
    if (vittime.length) pezzi.push(carta(P("🥷 Ruba un colore:"), ...vittime.flatMap(([id, g]) => g.colori.map((c, i) =>
      el("button", { style: "background:" + c + ";border:3px solid #fff", onclick: () => manda({ [`giocatori.${id}.colori`]: g.colori.filter((_, k) => k !== i), [`giocatori.${io}.colori`]: [...S.giocatori[io].colori, c], "furto.fatto": true }) }, "a " + g.nome)))));
  }
  pezzi.push(sonoCapo() ? B("Avanti ➡️", avanti) : P("Aspetta " + nomeDi(S.capo) + "…", "piccolo"));
  mostra(...pezzi);
}
function voto() {
  const gia_ = S.sospetti?.[io];
  mostra(el("h2", {}, "🕵️ Chi era l'avvelenatore?"), disegnoMostro(),
    gia_ ? P("Voto dato. Aspetta gli altri.") : carta(...giocatori().filter(([id]) => id !== io).map(([id, g]) => B(g.nome, () => manda({ ["sospetti." + io]: id }), "piano"))),
    sonoCapo() && B("⏭️ Scopriamo", () => arbitra(true)));
}
function fine() {
  const pezzi = [el("h2", {}, "🏁 Partita finita")];
  if (S.gioco === "mostro") {
    pezzi.push(disegnoMostro());
    if (S.avvelenatore) {
      const conta = {};
      for (const id of Object.values(S.sospetti ?? {})) conta[id] = (conta[id] ?? 0) + 1;
      const voti = conta[S.avvelenatore] ?? 0, preso = voti > 0 && Object.entries(conta).every(([id, n]) => id === S.avvelenatore || n < voti);
      pezzi.push(carta(P(`L'avvelenatore era ${nomeDi(S.avvelenatore)}!`), P(preso ? "🎉 Smascherato: vince il gruppo!" : "😈 L'ha fatta franca: vince lui!")));
    } else pezzi.push(P(`Il mostro ha mangiato ${S.cibo} bocconi. Che pancia!`));
  } else pezzi.push(classifica());
  pezzi.push(sonoCapo() ? B("🔁 Torna alla stanza", () => manda({ fase: "sala" })) : P("Aspetta " + nomeDi(S.capo) + "…", "piccolo"));
  mostra(...pezzi);
}

// ---------- partenza ----------
apriRete().then(async r => {
  rete = r; io = r.io();
  const c = sessionStorage.stanza;                  // se la pagina si ricarica, si rientra nella stessa stanza
  if (c && (await r.leggi(c))?.giocatori[io]) { codice = c; r.ascolta(c, aggiornato); }
  else ingresso();
}).catch(() => mostra(P("Collegamento non riuscito: controlla internet e ricarica.")));
