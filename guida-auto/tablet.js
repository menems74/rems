// Il tablet del furgone (solo gioco dei pacchi): mappa, chiamate, ordini, feedback, statistiche, radio, negozio, impostazioni.
// Si apre con un tocco di L2 a furgone fermo (volante), col bottone 📱 (cellulare) o col tasto P. Aperto, il gioco è fermo.
const ATTESA = 10, SQUILLO = 8, CODA_MAX = 3;            // secondi tra le chiamate, durata dello squillo, ordini in coda

const PARERI = {
  5: ["Velocissimo e gentilissimo!", "Pacco perfetto, bravo!", "Il miglior corriere di sempre!"],
  4: ["Tutto bene, grazie.", "Consegna buona, ci risentiamo.", "Pacco arrivato, contento."],
  3: ["Si poteva fare meglio.", "Arrivato, ma che scossoni!", "Ho aspettato un bel po'."],
  2: ["La scatola è tutta ammaccata.", "Troppi colpi per strada."],
  1: ["Sembra passato un camion sopra!", "Il mio vaso ora è un puzzle."],
};
const STAZIONI = [
  { nome: "Radio Nico", note: [523, 659, 784, 659, 880, 784, 659, 587], passo: 0.28, forma: "triangle" },
  { nome: "Rems Rock", note: [196, 196, 233, 196, 262, 233, 196, 175], passo: 0.22, forma: "sawtooth" },
  { nome: "Relax al lago", note: [392, 0, 494, 0, 587, 494, 440, 0], passo: 0.55, forma: "sine" },
];

export function creaTablet(gioco) {
  let aperto = false, schermata = "casa", indice = 0;
  let coda = [], registro = [], pareri = [], chiamata = null, orologio = ATTESA, attivo = false;
  let ordine = null, partenzaOrdine = 0, urtiOrdine = 0, tempo = 0;
  let stazione = -1, nota = 0, prossimaNota = 0, nonDisturbare = false;
  const prima = {};                                       // per riconoscere il momento in cui si preme un tasto
  let l2Da = null;

  const stile = document.createElement("style");
  stile.textContent = `
  #tablet{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:#000a;font-family:system-ui,sans-serif;color:#fff}
  #tablet .scocca{width:min(820px,96vw);height:min(500px,94vh);display:flex;flex-direction:column;background:#10151d;border:12px solid #000;border-radius:28px;overflow:hidden;box-shadow:0 0 0 2px #555}
  #tablet header{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#1c2430}
  #tablet header b{flex:1;font-size:18px}
  #tablet main{flex:1;min-height:0;overflow:auto;padding:10px}
  #tablet button{border:3px solid transparent;border-radius:14px;background:#2a3441;color:#fff;font:700 15px system-ui,sans-serif;padding:8px 14px;cursor:pointer}
  #tablet button.scelto{border-color:#ffd600}
  #tablet .griglia{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;height:100%}
  #tablet .griglia button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
  #tablet .griglia i{font-style:normal;font-size:34px}
  #tablet .griglia em{position:absolute;top:6px;right:8px;background:#d92b2b;border-radius:12px;padding:1px 8px;font-style:normal}
  #tablet .riga{display:flex;align-items:center;gap:10px;padding:8px 10px;margin-bottom:6px;background:#1c2430;border-radius:12px;font-size:15px}
  #tablet .riga span{flex:1}
  #tablet canvas{display:block;margin:auto;border-radius:10px}
  #chiamata{position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:70;display:none;width:min(330px,80vw);padding:10px 14px;border:4px solid #fff;border-radius:20px;background:#12301ff2;color:#fff;text-align:center;font:700 16px system-ui,sans-serif}
  #chiamata button{margin:8px 6px 0;padding:10px 16px;border:0;border-radius:30px;font:800 16px system-ui,sans-serif;color:#fff;background:#1fa34a;touch-action:none}
  #chiamata button.no{background:#d92b2b}
  #apriTablet{position:fixed;z-index:60;left:14px;top:calc(104px + 27vh);width:58px;height:58px;display:none;border:3px solid #fffc;border-radius:16px;background:#14181fb0;font-size:28px;touch-action:none}`;
  document.head.append(stile);

  const crea = (tag, id, html = "") => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; document.body.append(e); return e; };
  const schermo = crea("div", "tablet", `<div class="scocca"><header><button data-fai="casa">⌂ Home</button><b></b><button data-fai="chiudi">✖ Chiudi</button></header><main></main></div>`);
  const titolo = schermo.querySelector("header b"), corpo = schermo.querySelector("main");
  const squillo = crea("div", "chiamata", `<div></div><button>✅ Accetta</button><button class="no">✖ Rifiuta</button>`);
  const bottone = crea("button", "apriTablet", "📱");
  bottone.onclick = () => apri();
  const [si, no] = squillo.querySelectorAll("button");
  si.addEventListener("pointerdown", e => { e.preventDefault(); rispondi(true); });
  no.addEventListener("pointerdown", e => { e.preventDefault(); rispondi(false); });

  const guida = () => gioco.stato() === "attesa" || gioco.stato() === "corsa";

  function apri() {
    if (aperto || !guida()) return;
    aperto = true; schermata = "casa"; indice = 0;
    gioco.ferma();
    schermo.style.display = "flex";
    disegna();
    gioco.suona(880, 0.08, 0, "triangle", 0.15);
  }
  function chiudi() { aperto = false; schermo.style.display = "none"; }

  function rispondi(accetta) {
    if (!chiamata) return;
    registro.unshift({ ...chiamata.ordine, esito: accetta ? "✅ accettata" : "✖ rifiutata" });
    if (accetta) { coda.push(chiamata.ordine); gioco.avviso("📦 Ordine in coda: " + chiamata.ordine.nome, 1200); gioco.suona(990, 0.15); }
    chiudiChiamata();
  }
  function chiudiChiamata() { chiamata = null; orologio = ATTESA; squillo.style.display = "none"; registro.length = Math.min(registro.length, 12); }

  // ---------- le schermate ----------
  const APP = [["mappa", "🗺️", "Mappa"], ["chiamate", "📞", "Chiamate"], ["ordini", "📦", "Ordini"], ["feedback", "⭐", "Feedback"],
               ["statistiche", "📊", "Statistiche"], ["radio", "🎵", "Radio"], ["negozio", "🛒", "Negozio"], ["opzioni", "⚙️", "Impostazioni"]];
  const riga = (testo, extra = "") => `<div class="riga"><span>${testo}</span>${extra}</div>`;
  const descrivi = o => `<b>${o.nome}</b> · ${o.via} · ${o.zona} · +${o.bonus} punti`;
  const media = () => pareri.length ? (pareri.reduce((s, p) => s + p.stelle, 0) / pareri.length).toFixed(1) : "–";

  function disegna() {
    titolo.textContent = schermata === "casa" ? "Tablet Nico Rems · gioco in pausa" : APP.find(a => a[0] === schermata)[2];
    let html = "";
    if (schermata === "casa") {
      const avvisi = { ordini: coda.length };
      html = `<div class="griglia">${APP.map(([id, icona, nome]) => `<button data-fai="${id}"><i>${icona}</i>${nome}${avvisi[id] ? `<em>${avvisi[id]}</em>` : ""}</button>`).join("")}</div>`;
    } else if (schermata === "mappa") html = `<canvas></canvas>`;
    else if (schermata === "chiamate") html = riga(attivo ? "Arriva una chiamata ogni " + ATTESA + " secondi di guida (massimo " + CODA_MAX + " ordini in coda)." : "Le chiamate iniziano dopo il primo pacco ritirato.") +
      (registro.map(c => riga(descrivi(c), c.esito)).join("") || riga("Nessuna chiamata per ora."));
    else if (schermata === "ordini") html = riga(ordine ? "🚚 In consegna: " + descrivi(ordine) : "🚚 Consegna normale, nessun ordine dal telefono.") +
      (coda.map((o, i) => riga(`${i + 1}. ${descrivi(o)}`, `<button data-fai="annulla:${i}">Annulla</button>`)).join("") || riga("Coda vuota."));
    else if (schermata === "feedback") html = riga(`<b style="font-size:22px">Media: ${media()} ⭐</b> su ${pareri.length} consegne`) +
      (pareri.map(p => riga(`${"⭐".repeat(p.stelle)} <b>${p.nome}</b>: ${p.testo}`)).join("") || riga("Ancora nessun parere: fai una consegna!"));
    else if (schermata === "statistiche") html = gioco.statistiche().map(([nome, valore]) => riga(nome, `<b>${valore}</b>`)).join("");
    else if (schermata === "radio") html = STAZIONI.map((s, i) => riga(s.nome, `<button data-fai="radio:${i}">${stazione === i ? "⏹ Spegni" : "▶ Ascolta"}</button>`)).join("") +
      riga("La radio suona quando chiudi il tablet.");
    else if (schermata === "opzioni") html = riga("Non disturbare (niente chiamate)", `<button data-fai="disturbo">${nonDisturbare ? "Acceso" : "Spento"}</button>`) +
      riga("Suoni del gioco", `<button data-fai="suoni">${gioco.muto() ? "Spenti" : "Accesi"}</button>`) +
      riga("Vista", `<button data-fai="vista">${gioco.vista()}</button>`) + riga("Grafica (Automatica si regola da sola)", `<button data-fai="qualita">${gioco.qualita()}</button>`);
    corpo.innerHTML = html;
    if (schermata === "mappa") {
      const tela = corpo.querySelector("canvas");
      gioco.disegnaMappa(tela, corpo.clientWidth - 20, corpo.clientHeight - 20);
    }
    scegli(schermata === "casa" ? indice : 0);
  }
  const bottoni = () => [...schermo.querySelectorAll("main button"), ...schermo.querySelectorAll("header button")];
  function scegli(i) {
    const tutti = bottoni();
    indice = (i + tutti.length) % tutti.length;
    tutti.forEach((b, n) => b.classList.toggle("scelto", n === indice));
    tutti[indice]?.scrollIntoView({ block: "nearest" });
  }
  function fai(cosa) {
    const [nome, numero] = cosa.split(":");
    if (nome === "chiudi") return chiudi();
    if (nome === "negozio") { chiudi(); return gioco.negozio(); }
    if (nome === "annulla") coda.splice(+numero, 1);
    else if (nome === "radio") { stazione = stazione === +numero ? -1 : +numero; nota = 0; }
    else if (nome === "disturbo") { nonDisturbare = !nonDisturbare; if (nonDisturbare) chiudiChiamata(); }
    else if (nome === "suoni") gioco.cambiaSuoni();
    else if (nome === "vista") gioco.cambiaVista();
    else if (nome === "qualita") gioco.cambiaQualita();
    else { schermata = nome; indice = 0; return disegna(); }
    const tieni = indice; disegna(); scegli(tieni);
  }
  schermo.addEventListener("click", e => { const b = e.target.closest("[data-fai]"); if (b) fai(b.dataset.fai); });

  // ---------- volante e tastiera ----------
  // Restituisce quali tasti sono "presi" dal tablet o dalla chiamata, così il gioco non li usa.
  function leggi(volante, tastiera, velocita) {
    const giu = (n, tasto) => !!volante?.buttons[n]?.pressed || !!tastiera[tasto];
    const appena = (n, tasto) => { const ora = giu(n, tasto), si = ora && !prima[n]; prima[n] = ora; return si; };
    const ok = appena(0, "enter"), h = !!tastiera.h && !prima.h, indietro = appena(1, "backspace"), p = appena("p", "p");
    const su = appena(12, "arrowup"), sotto = appena(13, "arrowdown"), sx = appena(14, "arrowleft"), dx = appena(15, "arrowright");
    prima.h = !!tastiera.h;
    const eraAperto = aperto, suonava = !!chiamata;
    // L2 usa lo stesso segnale del freno: apre solo un tocco breve dato a furgone fermo
    const l2 = !!volante?.buttons[6]?.pressed && !document.body.classList.contains("cellulare");
    if (l2 && !prima.l2) l2Da = aperto || Math.abs(velocita) < 0.5 ? performance.now() : null;
    const tocco = !l2 && prima.l2 && l2Da !== null && performance.now() - l2Da < 600;
    prima.l2 = l2;
    if (tocco || p) aperto ? chiudi() : apri();
    else if (eraAperto) {
      const colonne = schermata === "casa" ? 4 : 1;
      if (sx) scegli(indice - 1); else if (dx) scegli(indice + 1);
      else if (su) scegli(indice - colonne); else if (sotto) scegli(indice + colonne);
      else if (ok) bottoni()[indice]?.click();
      else if (indietro) schermata === "casa" ? chiudi() : fai("casa");
    } else if (suonava && guida()) {
      if (ok || h) rispondi(true); else if (indietro) rispondi(false);
    }
    return n => eraAperto || (suonava && (n === 0 || n === 1));
  }

  // ---------- il tempo che passa (solo mentre si guida) ----------
  function aggiorna(durata) {
    bottone.style.display = !aperto && guida() && document.body.classList.contains("cellulare") ? "block" : "none";
    if (!guida()) { if (chiamata) chiudiChiamata(); return; }
    if (aperto || gioco.stato() !== "corsa") return;
    tempo += durata;
    if (stazione >= 0 && tempo >= prossimaNota) {
      const s = STAZIONI[stazione], f = s.note[nota++ % s.note.length];
      if (f) gioco.suona(f, s.passo * 0.9, 0, s.forma, 0.05);
      prossimaNota = tempo + s.passo;
    }
    if (chiamata) {
      chiamata.resta -= durata;
      if (chiamata.resta <= 0) { registro.unshift({ ...chiamata.ordine, esito: "📵 persa" }); chiudiChiamata(); }
      else if (tempo >= chiamata.trillo) { gioco.suona(1200, 0.12, 0, "sine", 0.12); gioco.suona(1500, 0.12, 0.16, "sine", 0.12); chiamata.trillo = tempo + 1; }
    } else if (attivo && !nonDisturbare && coda.length < CODA_MAX && (orologio -= durata) <= 0) {
      chiamata = { ordine: gioco.nuovoOrdine(), resta: SQUILLO, trillo: tempo };
      squillo.firstChild.innerHTML = `📞 <b>${chiamata.ordine.nome}</b> chiama!<br>${chiamata.ordine.via} · ${chiamata.ordine.zona}<br>Bonus +${chiamata.ordine.bonus} punti`;
      squillo.style.display = "block";
    }
  }

  return {
    get aperto() { return aperto; },
    leggi, aggiorna,
    azzera() { coda = []; registro = []; pareri = []; ordine = null; attivo = false; tempo = 0; prossimaNota = 0; chiudiChiamata(); chiudi(); },
    // al ritiro del pacco: parte il primo ordine in coda (se c'è) e da qui in poi possono chiamare
    ritirato(urti) { attivo = true; ordine = coda.shift() ?? null; partenzaOrdine = tempo; urtiOrdine = urti; return ordine; },
    // alla consegna: il cliente lascia il suo parere
    consegnato(nome, urti, lungo) {
      const botte = urti - urtiOrdine, lento = tempo - partenzaOrdine > 25 + lungo / 9;
      const stelle = Math.max(1, 5 - botte - (lento ? 1 : 0)), frasi = PARERI[stelle];
      pareri.unshift({ nome, stelle, testo: frasi[Math.floor(Math.random() * frasi.length)] });
      ordine = null;
      return stelle;
    },
  };
}
