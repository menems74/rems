// Giocatori, risultati e schermate "Chi guida?" e "Classifica" di Corsa.
// I dati restano solo in questo browser (localStorage), con copia di sicurezza su file.

const CHIAVE = "corsa.archivio";
let modo = "corsa";                                        // "corsa" o "pacchi": classifiche separate
export const impostaModo = m => modo = m;
const delModo = () => archivio.risultati.filter(r => r.modo === modo);
const LUNGO_NOME = 10, MAX_RISULTATI = 2000;
const TASTI = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", "SPAZIO", "⌫", "OK"];
const COLONNE = 10;

const pulisci = nome => String(nome ?? "").toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").trim().slice(0, LUNGO_NOME);
const intero = v => Math.max(0, Math.round(Number(v) || 0));

// Punteggio: 1 punto ogni 100 m, meno gli incidenti, più i saluti agli sbandieratori
export const PUNTI_URTO = 5, PUNTI_SALUTO = 5, PUNTI_DISTRUTTA = 10;
export const punteggio = (metri, urti, saluti, distrutte = 0, premio = 0) =>
  Math.max(0, Math.floor(metri / 100) - urti * PUNTI_URTO + saluti * PUNTI_SALUTO + distrutte * PUNTI_DISTRUTTA + premio);

// Accetta solo dati ben formati (servono anche per le copie caricate da file)
function controlla(grezzo) {
  const risultati = (Array.isArray(grezzo?.risultati) ? grezzo.risultati : [])
    .map(r => ({ giocatore: pulisci(r?.giocatore), auto: String(r?.auto ?? "").slice(0, 20), metri: intero(r?.metri),
                 traguardi: intero(r?.traguardi), urti: intero(r?.urti), saluti: intero(r?.saluti), distrutte: intero(r?.distrutte), modo: r?.modo === "pacchi" ? "pacchi" : "corsa",
                 consegne: intero(r?.consegne), premio: Math.round(Number(r?.premio) || 0), quando: intero(r?.quando) }))
    .map(r => ({ ...r, punti: punteggio(r.metri, r.urti, r.saluti, r.distrutte, r.premio) }))   // vale anche per le gare già salvate
    .filter(r => r.giocatore && r.quando);
  const giocatori = [...new Set([...(Array.isArray(grezzo?.giocatori) ? grezzo.giocatori : []), ...risultati.map(r => r.giocatore)]
    .map(pulisci).filter(Boolean))];
  return { giocatori, ultimo: pulisci(grezzo?.ultimo), risultati };
}
function carica() {
  try { return controlla(JSON.parse(localStorage.getItem(CHIAVE))); } catch { return controlla(null); }
}
let archivio = carica();
function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(archivio)); } catch { /* memoria non disponibile: vale fino alla chiusura */ }
}

export const record = (giocatore, auto) => Math.max(0, ...delModo()
  .filter(r => r.giocatore === giocatore && (!auto || r.auto === auto)).map(r => r.punti));

export function registra(risultato) {
  const r = { consegne: 0, premio: 0, ...risultato, modo, quando: Date.now(),
              punti: punteggio(risultato.metri, risultato.urti, risultato.saluti, risultato.distrutte, risultato.premio) };
  archivio.risultati.push(r);
  if (archivio.risultati.length > MAX_RISULTATI) archivio.risultati.shift();
  salva();
  return r;
}

// ---------- Schermate ----------
const stile = document.createElement("style");
stile.textContent = `
  #menu{position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;gap:14px;padding:24px 12px;box-sizing:border-box;background:#14181ff2;color:#fff;overflow:auto}
  #menu>:first-child{margin-top:auto}#menu>:last-child{margin-bottom:auto}
  #menu h1{margin:0;font-size:34px}
  #menu h2{margin:0 0 6px;font-size:20px;color:#ffb000}
  #menu button{padding:12px 18px;border:4px solid transparent;border-radius:14px;background:#2a313c;color:#fff;font:inherit;font-size:22px;font-weight:800;cursor:pointer}
  #menu button.scelto{border-color:#ffb000;background:#4a5466}
  #menu .riga{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:900px}
  #menu .nome{font-size:40px;font-weight:800;letter-spacing:4px;min-width:340px;text-align:center;border-bottom:4px solid #ffb000}
  #menu .tastiera{display:grid;grid-template-columns:repeat(${COLONNE},64px);gap:8px}
  #menu .tastiera button{padding:10px 0}
  #menu .tastiera button.largo{grid-column:span 2}
  #menu .tabelle{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;align-items:flex-start}
  #menu table{border-collapse:collapse;font-size:17px}
  #menu td,#menu th{padding:4px 10px;border-bottom:1px solid #3a4352;text-align:left}
  #menu tr.nuovo{background:#7a5a00}
  #menu .piccolo{font-size:14px;color:#cbd3df}
  #menu .piccolo button{font-size:14px;padding:4px 10px}`;
document.head.append(stile);
const menu = document.createElement("div");
menu.id = "menu";
document.body.append(menu);

const crea = (tipo, testo = "", classe = "") => {
  const e = document.createElement(tipo);
  if (testo !== "") e.textContent = testo;
  if (classe) e.className = classe;
  return e;
};
let voci = [], scelto = 0, pagina = null, scrivi = null;   // voci = pulsanti raggiungibili con le frecce

function voce(testo, azione, classe) {
  const b = crea("button", testo, classe);
  const n = voci.length;
  b.onclick = () => { evidenzia(n); azione(); };
  voci.push({ b, azione });
  return b;
}
function evidenzia(n) {
  scelto = (n + voci.length) % voci.length;
  voci.forEach((v, i) => v.b.classList.toggle("scelto", i === scelto));
  voci[scelto]?.b.scrollIntoView({ block: "nearest" });
}
function mostra(nomePagina) {
  pagina = nomePagina;
  voci = [];
  scrivi = null;
  menu.replaceChildren();
  menu.style.display = "flex";
}
export function chiudi() {
  menu.style.display = "none";
  pagina = null;
}

// Emergenza Volo ha una classifica tutta sua: può sostituire quella delle corse e usare le stesse schermate
let altraClassifica = null;
export const impostaClassifica = f => altraClassifica = f;
export function schermata(titolo, contenuto, azioni, parti = 0) {
  mostra("schermata");
  const righe = crea("div", "", "riga");
  azioni.forEach(([testo, azione]) => righe.append(voce(testo, azione)));
  menu.append(crea("h1", titolo), ...contenuto, righe);
  evidenzia(parti);
}
export { voce, evidenzia };

// Chi guida? Elenco dei giocatori salvati, nuovo giocatore e classifica
export function scegliGiocatore(quandoScelto, titolo = "Chi guida?") {
  if (!archivio.giocatori.length) return nuovoNome(quandoScelto);
  mostra("giocatori");
  const prendi = nome => { archivio.ultimo = nome; salva(); chiudi(); quandoScelto(nome); };
  const riga = crea("div", "", "riga");
  for (const nome of archivio.giocatori) riga.append(voce("👤 " + nome, () => prendi(nome)));
  const altro = crea("div", "", "riga");
  altro.append(voce("➕ Nuovo giocatore", () => nuovoNome(quandoScelto)),
               voce("🏆 Classifica", () => altraClassifica ? altraClassifica(() => scegliGiocatore(quandoScelto, titolo)) : risultati(archivio.ultimo, null, [["← Indietro", () => scegliGiocatore(quandoScelto, titolo)]])));
  menu.append(crea("h1", titolo), riga, altro, crea("div", "Frecce per scegliere, tondo in basso o gas per confermare", "piccolo"));
  evidenzia(Math.max(0, archivio.giocatori.indexOf(archivio.ultimo)));
}

// Tastierino per scrivere il nome
function nuovoNome(quandoScelto) {
  mostra("tastiera");
  let nome = "";
  const campo = crea("div", "_", "nome"), griglia = crea("div", "", "tastiera");
  const aggiorna = () => campo.textContent = nome + (nome.length < LUNGO_NOME ? "_" : "");
  const premi = tasto => {
    if (tasto === "OK") {
      const finale = pulisci(nome);
      if (!finale) return;
      if (!archivio.giocatori.includes(finale)) archivio.giocatori.push(finale);
      archivio.ultimo = finale;
      salva();
      chiudi();
      quandoScelto(finale);
      return;
    }
    if (tasto === "⌫") nome = nome.slice(0, -1);
    else if (nome.length < LUNGO_NOME) nome += tasto === "SPAZIO" ? " " : tasto;
    aggiorna();
  };
  TASTI.forEach(t => griglia.append(voce(t, () => premi(t), t.length > 1 ? "largo" : "")));
  menu.append(crea("h1", "Scrivi il tuo nome"), campo, griglia,
              crea("div", "Frecce per muoverti, tondo in basso per scrivere, tondo tratteggiato per cancellare, poi OK", "piccolo"));
  if (archivio.giocatori.length) menu.append(voce("← Indietro", () => scegliGiocatore(quandoScelto)));
  scrivi = lettera => {
    if (lettera === "Backspace") premi("⌫");
    else if (/^[a-z0-9 ]$/i.test(lettera)) premi(lettera === " " ? "SPAZIO" : lettera.toUpperCase());
    else return;
    evidenzia(TASTI.indexOf("OK"));                      // scrivendo da tastiera, Invio conferma
  };
  evidenzia(0);
}

function tabella(titolo, intestazioni, righe, evidenziata) {
  const blocco = crea("div"), t = crea("table");
  const riga = (celle, tipo) => {
    const tr = crea("tr");
    celle.forEach(c => tr.append(crea(tipo, String(c))));
    t.append(tr);
    return tr;
  };
  riga(intestazioni, "th");
  righe.forEach(r => { const tr = riga(r.celle, "td"); if (r.quando === evidenziata) tr.className = "nuovo"; });
  blocco.append(crea("h2", titolo), t);
  if (!righe.length) blocco.append(crea("div", "Ancora nessuna gara", "piccolo"));
  return blocco;
}
const km = metri => (metri / 1000).toFixed(2) + " km";
const giorno = quando => new Date(quando).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" });

// Fine gara (o sola classifica): risultato, record del giocatore e classifica di tutti
export function risultati(giocatore, ultimo, azioni, nuovoRecord = false) {
  mostra("risultati");
  menu.append(crea("h1", ultimo ? (nuovoRecord ? "🎉 Nuovo record, " : (modo === "pacchi" ? "Partita finita, " : "Tempo scaduto, ")) + giocatore + "!" : "🏆 Classifica"));
  if (ultimo) menu.append(crea("h1", ultimo.punti + " punti"),
    crea("div", modo === "pacchi" ? `📦 Consegne: ${ultimo.consegne} (${ultimo.premio < 0 ? "" : "+"}${ultimo.premio} punti)` : ""),
    crea("div", `${ultimo.auto} · ${km(ultimo.metri)} · urti ${ultimo.urti} (−${ultimo.urti * PUNTI_URTO}) ${modo === "pacchi" ? "" : `· saluti ${ultimo.saluti} (+${ultimo.saluti * PUNTI_SALUTO}) `}· distrutte ${ultimo.distrutte} (+${ultimo.distrutte * PUNTI_DISTRUTTA})`));
  const pulsanti = crea("div", "", "riga");
  azioni.forEach(([testo, azione]) => pulsanti.append(voce(testo, azione)));
  menu.append(pulsanti);

  const tabelle = crea("div", "", "tabelle");
  const ordinati = delModo().sort((a, b) => b.punti - a.punti || b.metri - a.metri);
  tabelle.append(tabella(modo === "pacchi" ? "Classifica consegne" : "Classifica corsa", ["#", "Nome", "Auto", "Punti", ...(modo === "pacchi" ? ["Pacchi"] : []), "Distanza", "Urti", ...(modo === "pacchi" ? [] : ["Saluti"]), "Distrutte", "Data"],
    ordinati.slice(0, 10).map((r, i) => ({ quando: r.quando, celle: [["🥇", "🥈", "🥉"][i] ?? i + 1, r.giocatore, r.auto, r.punti, ...(modo === "pacchi" ? [r.consegne] : []), km(r.metri), r.urti, ...(modo === "pacchi" ? [] : [r.saluti]), r.distrutte, giorno(r.quando)] })), ultimo?.quando));
  if (giocatore) {
    const suoi = delModo().filter(r => r.giocatore === giocatore);
    const autoUsate = [...new Set(suoi.map(r => r.auto))];
    const colonna = crea("div");
    colonna.append(
      tabella(`Record di ${giocatore} (${suoi.length} ${suoi.length === 1 ? "gara" : "gare"})`, ["Auto", "Punti"], autoUsate.map(a => ({ celle: [a, record(giocatore, a)] }))),
      tabella("Ultime gare", ["Data", "Auto", "Punti", "Urti"],
        suoi.slice(-5).reverse().map(r => ({ quando: r.quando, celle: [giorno(r.quando), r.auto, r.punti, r.urti] })), ultimo?.quando));
    tabelle.append(colonna);
  }
  menu.append(tabelle, copie(() => risultati(giocatore, ultimo, azioni, nuovoRecord)));
  evidenzia(0);
}

// Copia di sicurezza dei risultati su file (si usa col mouse)
function copie(ridisegna) {
  const riga = crea("div", "I risultati restano in questo browser. ", "piccolo");
  const scarica = crea("button", "💾 Salva copia"), apri = crea("button", "📂 Carica copia");
  scarica.onclick = () => {
    const a = crea("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(archivio, null, 1)], { type: "application/json" }));
    a.download = "corsa-risultati.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  apri.onclick = () => {
    const scelta = crea("input");
    scelta.type = "file";
    scelta.accept = ".json";
    scelta.onchange = async () => {
      try {
        const letto = controlla(JSON.parse(await scelta.files[0].text()));
        const unico = r => r.quando + "|" + r.giocatore;       // unisce senza doppioni
        const tutti = new Map([...letto.risultati, ...archivio.risultati].map(r => [unico(r), r]));
        archivio.risultati = [...tutti.values()].sort((a, b) => a.quando - b.quando).slice(-MAX_RISULTATI);
        archivio.giocatori = [...new Set([...archivio.giocatori, ...letto.giocatori])];
        salva();
        ridisegna();
      } catch { riga.append(" Il file non è una copia valida."); }
    };
    scelta.click();
  };
  riga.append(scarica, " ", apri);
  return riga;
}

// Comandi dal volante o dalla tastiera: su, giu, sx, dx, ok, canc
export function comando(c) {
  if (!pagina) return;
  if (c === "ok") return voci[scelto]?.azione();
  if (c === "canc") return scrivi?.("Backspace");
  if (pagina !== "tastiera") return evidenzia(scelto + (c === "sx" || c === "su" ? -1 : 1));
  if (c === "sx" || c === "dx") return evidenzia(scelto + (c === "sx" ? -1 : 1));
  // su e giù: il pulsante più vicino nella riga sopra o sotto
  const qui = voci[scelto].b.getBoundingClientRect(), verso = c === "su" ? -1 : 1;
  let migliore = -1, punti = Infinity;
  voci.forEach((v, i) => {
    const r = v.b.getBoundingClientRect(), dy = (r.top - qui.top) * verso;
    if (dy < 10) return;
    const p = dy * 100 + Math.abs(r.left + r.width / 2 - qui.left - qui.width / 2);
    if (p < punti) { punti = p; migliore = i; }
  });
  if (migliore >= 0) evidenzia(migliore);
}
// Nei menu Invio e frecce non devono premere di nuovo il pulsante cliccato col mouse o far scorrere la pagina
addEventListener("keydown", e => {
  if (/^(Enter| |Backspace|Arrow)/.test(e.key) && (pagina || document.getElementById("garage")?.style.display === "flex")) e.preventDefault();
});

export const digita = tasto => scrivi?.(tasto);
