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
  { nome: "Radio Nico", icona: "🎸", colori: "#ff9f1c,#ff4d6d", note: [523, 659, 784, 659, 880, 784, 659, 587], passo: 0.28, forma: "triangle" },
  { nome: "Rems Rock", icona: "🤘", colori: "#8b5cf6,#d946ef", note: [196, 196, 233, 196, 262, 233, 196, 175], passo: 0.22, forma: "sawtooth" },
  { nome: "Relax al lago", icona: "🌊", colori: "#22d3ee,#2563eb", note: [392, 0, 494, 0, 587, 494, 440, 0], passo: 0.55, forma: "sine" },
];

// Lo sfondo del tablet: tramonto sulle colline, con il furgone rosso che torna a casa
const SFONDO = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" preserveAspectRatio="xMidYMax slice">
  <defs><linearGradient id="c" x2="0" y2="1"><stop stop-color="#5b3fd6"/><stop offset=".4" stop-color="#d94fa8"/><stop offset=".72" stop-color="#ff9a5a"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs>
  <path fill="url(#c)" d="M0 0h800v480H0z"/><g fill="#fff"><circle cx="90" cy="46" r="2"/><circle cx="210" cy="24" r="2.5"/><circle cx="520" cy="34" r="2"/><circle cx="700" cy="60" r="2.5"/><circle cx="380" cy="58" r="1.8"/></g>
  <circle cx="590" cy="300" r="92" fill="#ffe08a" opacity=".35"/><circle cx="590" cy="300" r="62" fill="#fff0b3"/>
  <g fill="#fff" opacity=".4"><rect x="90" y="150" width="150" height="20" rx="10"/><rect x="125" y="134" width="80" height="26" rx="13"/><rect x="430" y="186" width="120" height="16" rx="8"/></g>
  <path fill="#8a4fc4" d="M0 350 130 250l90 70 120-100 150 130 110-60 200 90v150H0Z"/><path fill="#3f9d7c" d="M0 390q200-90 420-20t380-30v140H0Z"/><path fill="#2a7a5f" d="M0 430q240-50 460-14t340-16v80H0Z"/>
  <path fill="#3b3f58" d="M0 446h800v34H0z"/><path stroke="#ffe08a" stroke-width="3" stroke-dasharray="26 20" d="M0 463h800"/>
  <g transform="translate(162 404)"><path fill="#e63946" d="M0 0h66v44H0z"/><path fill="#c92a3a" d="M66 12h20l14 16v16H66z"/><path fill="#bfe9ff" d="M70 17h13l9 11H70z"/><path fill="#fff" d="M8 12h50v14H8z"/><circle cx="18" cy="45" r="9" fill="#222"/><circle cx="78" cy="45" r="9" fill="#222"/><circle cx="18" cy="45" r="4" fill="#ccc"/><circle cx="78" cy="45" r="4" fill="#ccc"/></g></svg>`);

export function creaTablet(gioco) {
  let aperto = false, schermata = "casa", indice = 0;
  let coda = [], registro = [], pareri = [], chiamata = null, orologio = ATTESA, attivo = false;
  let ordine = null, partenzaOrdine = 0, urtiOrdine = 0, tempo = 0;
  let stazione = -1, nota = 0, prossimaNota = 0, nonDisturbare = false;
  const prima = {};                                       // per riconoscere il momento in cui si preme un tasto
  let l2Da = null;

  const stile = document.createElement("style");
  stile.textContent = `
  #tablet{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:#1a1036b8;font-family:system-ui,sans-serif;color:#231942}
  #tablet [hidden]{display:none}
  #tablet .scocca{--a:#7c3aed;--b:#db2777;width:min(840px,96vw);height:min(520px,95vh);display:flex;flex-direction:column;background:#fff;border:9px solid #ffc53d;border-radius:34px;overflow:hidden;box-shadow:0 0 0 4px #e8890c,0 18px 50px #0009;animation:tabletSu .28s cubic-bezier(.2,1.3,.4,1)}
  @keyframes tabletSu{from{transform:translateY(60px) scale(.94);opacity:0}}
  #tablet .scocca.casa{background:url("${SFONDO}") center bottom/cover}
  #tablet header{flex:none;display:flex;align-items:center;gap:16px;padding:8px 12px;background:linear-gradient(100deg,var(--a),var(--b));color:#fff}
  #tablet .casa header{background:none}
  #tablet header b{flex:1;font-size:21px;font-weight:800;text-shadow:0 1px 3px #0006}
  #tablet header span{font-size:16px;font-weight:700;text-shadow:0 1px 3px #0006;white-space:nowrap}
  #tablet main{flex:1;min-height:0;overflow:auto;padding:12px;background:color-mix(in srgb,var(--a) 16%,#fff)}
  #tablet .casa main{background:none;padding:4px 16px 12px}
  #tablet button{border:0;border-radius:99px;background:linear-gradient(var(--a),var(--b));color:#fff;font:800 16px system-ui,sans-serif;padding:10px 18px;cursor:pointer;transition:transform .12s}
  #tablet header button{background:#ffffff38;padding:9px 16px}
  #tablet button.scelto{outline:4px solid #fff;box-shadow:0 0 0 8px #231942}
  #tablet .griglia{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:6px;height:100%}
  #tablet .griglia button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:0;background:none;border-radius:26px;font-size:17px;text-shadow:0 1px 4px #000b}
  #tablet .griglia i{position:relative;display:grid;place-items:center;width:clamp(62px,19vh,104px);height:clamp(62px,19vh,104px);border-radius:28%;background:linear-gradient(150deg,var(--a),var(--b));font:normal clamp(34px,10.5vh,58px)/1 system-ui,sans-serif;box-shadow:inset 0 3px 2px #fff8,inset 0 -5px 8px #0003,0 6px 12px #0005;text-shadow:0 3px 4px #0004;transition:transform .12s}
  #tablet .griglia button.scelto{outline:0;box-shadow:none;background:#23194299} #tablet .griglia button.scelto i{transform:scale(1.08);outline:4px solid #fff}
  #tablet .griglia em{position:absolute;top:-10px;right:-14px;min-width:34px;font:800 18px/1.4 system-ui,sans-serif;text-align:center;background:#ff2d55;border:3px solid #fff;border-radius:20px;padding:1px 7px;font-style:normal;text-shadow:none}
  #tablet .riga{display:flex;align-items:center;gap:12px;padding:10px 14px;margin-bottom:9px;background:#fff;border-radius:20px;font-size:16px;line-height:1.3;box-shadow:0 2px 6px #23194222}
  #tablet .riga span{flex:1} #tablet .riga small{display:block;font-size:15px;color:#5d5478}
  #tablet .riga i,#tablet .casella i{flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:linear-gradient(150deg,var(--a),var(--b));color:#fff;font:normal 800 23px/1 system-ui,sans-serif}
  #tablet .bonus{flex:none;padding:6px 12px;border-radius:99px;background:#ffe08a;color:#6b3d00;font-weight:800}
  #tablet .nota{padding:4px 8px 12px;font-size:16px;font-weight:600;color:#463a69}
  #tablet .vuoto{display:grid;justify-items:center;gap:8px;padding:26px 10px;text-align:center;font-size:18px;font-weight:700} #tablet .vuoto i{font:normal 58px/1 system-ui,sans-serif}
  #tablet .caselle{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px}
  #tablet .casella{display:flex;align-items:center;gap:10px;padding:14px 12px;border-radius:22px;background:#fff;box-shadow:0 2px 6px #23194222;font-size:15px;min-width:0} #tablet .casella div{min-width:0} #tablet .casella b{display:block;font-size:20px;line-height:1.15;overflow-wrap:anywhere}
  #tablet .voto{justify-content:center;gap:16px;color:#fff;background:linear-gradient(100deg,var(--a),var(--b))} #tablet .voto b{font-size:40px;line-height:1} #tablet .voto span{flex:none;font-size:18px;font-weight:700}
  #tablet .stelle{letter-spacing:2px;color:#f59e0b;font-size:21px} #tablet .stelle u{text-decoration:none;color:#d9d3e8} #tablet .voto .stelle{color:#ffe45c;font-size:28px} #tablet .voto .stelle u{color:#fff6}
  #tablet .radio{color:#fff;font-size:20px;font-weight:800;padding:14px 16px;background:linear-gradient(100deg,var(--a),var(--b))} #tablet .radio i{background:#ffffff40} #tablet .radio button{background:#fff;color:#231942}
  #tablet .onde{flex:none;display:flex;align-items:end;gap:4px;height:32px} #tablet .onde s{width:6px;height:100%;border-radius:4px;background:#fff;transform-origin:bottom;animation:onda .7s ease-in-out infinite alternate} #tablet .onde s:nth-child(2){animation-delay:-.4s} #tablet .onde s:nth-child(3){animation-delay:-.2s} #tablet .onde s:nth-child(4){animation-delay:-.55s} @keyframes onda{from{transform:scaleY(.2)}}
  #tablet button.si{background:linear-gradient(#22c55e,#15803d)} #tablet button.no{background:linear-gradient(#94a3b8,#64748b)} #tablet button.via{background:linear-gradient(#fb7185,#e11d48)}
  #tablet canvas{display:block;margin:auto;border:4px solid #fff;border-radius:18px;box-shadow:0 3px 10px #0004}
  #chiamata{position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:70;display:none;width:min(350px,84vw);padding:14px 16px 16px;border:4px solid #fff;border-radius:28px;background:linear-gradient(150deg,#38bdf8,#6d28d9);color:#fff;text-align:center;font:700 17px/1.35 system-ui,sans-serif;box-shadow:0 10px 30px #0008}
  #chiamata .faccia{display:grid;place-items:center;width:60px;height:60px;margin:0 auto 6px;border-radius:50%;border:3px solid #fff;font-size:30px;font-weight:800;animation:squilla .5s ease-in-out infinite alternate} @keyframes squilla{from{transform:rotate(-8deg)}to{transform:rotate(8deg) scale(1.06)}}
  #chiamata .bonus{display:inline-block;margin-top:6px;padding:4px 14px;border-radius:99px;background:#ffe08a;color:#6b3d00}
  #chiamata button{margin:12px 5px 0;padding:12px 18px;border:0;border-radius:30px;font:800 17px system-ui,sans-serif;color:#fff;background:#15803d;box-shadow:0 4px 0 #0b5227;touch-action:none}
  #chiamata button.no{background:#e11d48;box-shadow:0 4px 0 #8f0d2e}
  #apriTablet{position:fixed;z-index:60;left:14px;top:calc(104px + 27vh);width:60px;height:60px;display:none;border:3px solid #fff;border-radius:18px;background:linear-gradient(150deg,#fbbf24,#db2777);box-shadow:0 4px 10px #0006;font-size:29px;touch-action:none}
  @media (max-height:480px){#chiamata{top:62px;width:min(370px,46vw);padding:8px 10px 10px;border-width:3px;border-radius:22px;font-size:15px;line-height:1.25} #chiamata>div:first-child{position:relative;padding-left:50px;min-height:44px;text-align:left} #chiamata .faccia{position:absolute;left:0;top:2px;width:42px;height:42px;font-size:21px} #chiamata b{font-size:17px!important} #chiamata br+.bonus{margin-top:3px;padding:1px 10px} #chiamata button{margin-top:7px;padding:9px 15px;font-size:16px}}
  @media (prefers-reduced-motion:reduce){#tablet *,#chiamata *{animation:none!important}}`;
  document.head.append(stile);

  const crea = (tag, id, html = "") => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; document.body.append(e); return e; };
  const schermo = crea("div", "tablet", `<div class="scocca"><header><button data-fai="casa">⌂ Home</button><b></b><span></span><button data-fai="chiudi">✖ Chiudi</button></header><main></main></div>`);
  const titolo = schermo.querySelector("header b"), corpo = schermo.querySelector("main"), scocca = schermo.firstChild, [tastoCasa] = schermo.querySelectorAll("header button"), stato = schermo.querySelector("header span");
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
  const APP = [["mappa", "🗺️", "Mappa", "#34d399", "#0f8a6a"], ["chiamate", "📞", "Chiamate", "#38bdf8", "#1d4ed8"], ["ordini", "📦", "Ordini", "#fbab1f", "#d9480f"], ["feedback", "⭐", "Feedback", "#f472b6", "#be185d"],
               ["statistiche", "📊", "Statistiche", "#a78bfa", "#5b21b6"], ["radio", "🎵", "Radio", "#fb7185", "#be123c"], ["negozio", "🛒", "Negozio", "#2dd4bf", "#0f766e"], ["opzioni", "⚙️", "Impostazioni", "#8fa3bf", "#3f5170"]];
  const colori = (a, b) => `style="--a:${a};--b:${b}"`;
  const TINTE = [["#fb7185", "#be123c"], ["#fbab1f", "#d9480f"], ["#34d399", "#0f8a6a"], ["#38bdf8", "#1d4ed8"], ["#a78bfa", "#5b21b6"], ["#f472b6", "#be185d"]];
  const tintaDi = nome => TINTE[[...nome].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTE.length];     // ogni cliente ha sempre il suo colore
  const riga = (icona, testo, extra = "", tinta) => `<div class="riga" ${tinta ? colori(...tinta) : ""}>${icona ? `<i>${icona}</i>` : ""}<span>${testo}</span>${extra}</div>`;
  const nota_ = testo => `<p class="nota" style="margin:0">${testo}</p>`;
  const vuoto = (icona, testo) => `<div class="vuoto"><i>${icona}</i>${testo}</div>`;
  const bonus = o => `<span class="bonus" style="flex:none">+${o.bonus}</span>`;
  const cliente = (o, extra = "") => riga(o.nome[0], `<b>${o.nome}</b><small>${o.via}, ${o.zona}</small>`, bonus(o) + extra, tintaDi(o.nome));
  const stelle = n => `<span class="stelle" style="flex:none">${"★".repeat(n)}<u>${"★".repeat(5 - n)}</u></span>`;
  const ICONE_STAT = { Corriere: "🧢", Furgone: "🚚", Punti: "🏅", Monete: "🪙", Consegne: "📦", Livello: "🚀", Chilometri: "🛣️", Urti: "💥" };
  const media = () => pareri.length ? (pareri.reduce((s, p) => s + p.stelle, 0) / pareri.length).toFixed(1).replace(".", ",") : "–";

  function disegna() {
    const casa = schermata === "casa", app = APP.find(a => a[0] === schermata), dati = gioco.statistiche(), dato = nome => dati.find(d => d[0].startsWith(nome))?.[1] ?? "";
    scocca.classList.toggle("casa", casa);
    scocca.style.setProperty("--a", app?.[3] ?? "#7c3aed"); scocca.style.setProperty("--b", app?.[4] ?? "#db2777");
    tastoCasa.hidden = casa;
    titolo.textContent = casa ? `Ciao ${dato("Corriere")}!` : `${app[1]} ${app[2]}`;
    stato.textContent = `🪙 ${dato("Monete")}   🕒 ${new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}`;
    let html = "";
    if (casa) {
      const avvisi = { ordini: coda.length };
      html = `<div class="griglia">${APP.map(([id, icona, nome, a, b]) => `<button data-fai="${id}" ${colori(a, b)}><i>${icona}${avvisi[id] ? `<em>${avvisi[id]}</em>` : ""}</i>${nome}</button>`).join("")}</div>`;
    } else if (schermata === "mappa") html = `<canvas></canvas>`;
    else if (schermata === "chiamate") html = nota_(attivo ? "Una chiamata ogni " + ATTESA + " secondi di guida, massimo " + CODA_MAX + " ordini in coda." : "Le chiamate iniziano dopo il primo pacco ritirato.") +
      (registro.map(c => cliente(c, `<b>${c.esito}</b>`)).join("") || vuoto("📞", "Nessuna chiamata per ora"));
    else if (schermata === "ordini") html = (ordine ? nota_("🚚 In consegna adesso") + cliente(ordine) : nota_("🚚 Consegna normale, nessun ordine dal telefono")) +
      (coda.length ? nota_("Prossimi ordini") + coda.map((o, i) => cliente(o, `<button class="via" data-fai="annulla:${i}">Annulla</button>`)).join("") : vuoto("📦", "Nessun ordine in coda"));
    else if (schermata === "feedback") html = pareri.length ? `<div class="riga voto"><b>${media()}</b>${stelle(Math.round(pareri.reduce((s, p) => s + p.stelle, 0) / pareri.length))}<span>${pareri.length === 1 ? "1 consegna" : pareri.length + " consegne"}</span></div>` +
      pareri.map(p => riga(p.nome[0], `<b>${p.nome}</b><small>${p.testo}</small>`, stelle(p.stelle), tintaDi(p.nome))).join("") : vuoto("⭐", "Ancora nessun parere: fai una consegna!");
    else if (schermata === "statistiche") html = `<div class="caselle">${dati.map(([nome, valore], i) => { const n = nome.split(" ")[0]; return `<div class="casella" ${colori(...TINTE[i % TINTE.length])}><i>${ICONE_STAT[n] ?? "📊"}</i><div><b>${n === "Chilometri" ? String(valore).replace(".", ",") : valore}</b>${n}</div></div>`; }).join("")}</div>`;
    else if (schermata === "radio") html = STAZIONI.map((s, i) => `<div class="riga radio" ${colori(...s.colori.split(","))}><i>${s.icona}</i><span>${s.nome}</span>${stazione === i ? '<div class="onde"><s></s><s></s><s></s><s></s></div>' : ""}<button data-fai="radio:${i}">${stazione === i ? "⏹ Spegni" : "▶ Ascolta"}</button></div>`).join("") +
      nota_("La radio suona quando chiudi il tablet.");
    else if (schermata === "opzioni") {
      const leva = (cosa, acceso, si, no) => `<button class="${acceso ? "si" : "no"}" data-fai="${cosa}">${acceso ? si : no}</button>`;
      html = riga("🌙", "<b>Non disturbare</b><small>Niente chiamate</small>", leva("disturbo", nonDisturbare, "Acceso", "Spento"), TINTE[4]) +
        riga("🔊", "<b>Suoni del gioco</b>", leva("suoni", !gioco.muto(), "Accesi", "Spenti"), TINTE[2]) +
        riga("🎥", "<b>Vista</b>", `<button data-fai="vista">${gioco.vista()}</button>`, TINTE[3]) +
        riga("🎨", "<b>Grafica</b><small>Automatica si regola da sola</small>", `<button data-fai="qualita">${gioco.qualita()}</button>`, TINTE[1]);
    }
    corpo.innerHTML = html;
    if (schermata === "mappa") {
      const tela = corpo.querySelector("canvas");
      gioco.disegnaMappa(tela, corpo.clientWidth - 32, corpo.clientHeight - 32);
    }
    scegli(schermata === "casa" ? indice : 0);
  }
  const bottoni = () => [...schermo.querySelectorAll("main button"), ...schermo.querySelectorAll("header button:not([hidden])")];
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
    else if (nome === "radio" && numero !== undefined) { stazione = stazione === +numero ? -1 : +numero; nota = 0; }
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
const o = chiamata.ordine, [a, b] = tintaDi(o.nome);
      squillo.firstChild.innerHTML = `<div class="faccia" style="background:linear-gradient(150deg,${a},${b})">${o.nome[0]}</div><b style="font-size:21px">${o.nome}</b> ti chiama!<br>${o.via}, ${o.zona}<br><span class="bonus">+${o.bonus} punti</span>`;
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
