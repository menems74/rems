// Il servizio ai passeggeri: chi ha bisogno di cosa, il carrello, le cose da dare. Solo regole, niente grafica.
export const OGGETTI = [["panino", "🥪", "Panino"], ["acqua", "🥤", "Acqua"], ["coperta", "🛌", "Coperta"], ["peluche", "🧸", "Peluche"], ["termometro", "🌡️", "Termometro"], ["ghiaccio", "🧊", "Ghiaccio"], ["disinfettante", "🧴", "Disinfetta"], ["cerotto", "🩹", "Cerotto"], ["sacchetto", "🛍️", "Sacchetto"]];
// passi = [oggetto, che cosa dice mentre lo aspetta]
const BISOGNI = {
  fame: { faccia: "😋", passi: [["panino", "Ho una fame da lupo! C'è qualcosa da mangiare?"]], grazie: "Gnam, che buono! Grazie!" },
  sete: { faccia: "😮", passi: [["acqua", "Ho la gola secca. Mi porti da bere?"]], grazie: "Aaah, ci voleva proprio!" },
  freddo: { faccia: "🥶", passi: [["coperta", "Brrr, che freddo quassù! Avrei bisogno di qualcosa di caldo."]], grazie: "Che bel calduccio, grazie!" },
  paura: { faccia: "😭", passi: [["peluche", "Ho paura! Vorrei qualcosa di morbido da abbracciare."]], grazie: "Un orsetto! Adesso non ho più paura." },
  pranzo: { faccia: "😋", passi: [["panino", "Io non ho ancora pranzato!"], ["acqua", "Buonissimo! E adesso un po' da bere, per favore."]], grazie: "Il miglior pranzo in volo di sempre!" },
  ginocchio: { faccia: "😣", passi: [["disinfettante", "Ahi! Ho sbattuto il ginocchio. Prima bisogna pulirlo."], ["cerotto", "Pizzica un po'! Adesso coprilo con qualcosa."]], grazie: "Non fa più male. Sei bravissimo!" },
  febbre: { faccia: "🤒", passi: [["termometro", "Mi sento tutto caldo. Mi misuri la febbre?"], ["ghiaccio", "Trentotto! Ci vuole qualcosa di fresco sulla fronte."]], grazie: "Che sollievo, sto già meglio!" },
  bernoccolo: { faccia: "🤕", passi: [["ghiaccio", "Mi è caduta una borsa in testa! Ho un bernoccolo: ci vuole qualcosa di freddo."]], grazie: "Il bernoccolo si sgonfia. Grazie!" },
  nausea: { faccia: "🤢", passi: [["sacchetto", "Mi gira la pancia… presto, un sacchetto!"], ["acqua", "Ecco fatto, scusa! Adesso un sorso d'acqua."]], grazie: "Molto meglio, grazie!" } };
const TEMI = { cibo: ["fame", "sete", "pranzo", "freddo", "paura"], cure: ["ginocchio", "nausea", "febbre", "bernoccolo", "paura"], misto: ["fame", "ginocchio", "sete", "febbre", "paura", "nausea"] };
const GENTE = [["Nonna Pina", "👵", 0], ["Tommaso", "👦", 1], ["Signor Rossi", "👨", 2], ["Giulia", "👧", 3], ["Nonno Aldo", "👴", 4], ["Marta", "👩", 5]];
export const FILE = 14, PASSO = 1.05, FERMO = 1.3;           // file di sedili, metri tra una fila e l'altra, a che distanza ci si ferma
export const dove = fila => 2.4 + fila * PASSO;

const mescola = v => { v = [...v]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
export function creaServizio({ quanti, tema, indovina, evento }) {
  const bisogni = mescola(TEMI[tema]).slice(0, quanti), gente = mescola(GENTE), salto = Math.floor((FILE - 3) / quanti), primo = Math.random() < 0.5 ? 1 : -1;
  const s = { x: 0, v: 0, tempo: 0, scelto: 0, aiutati: 0, errori: 0, finito: false, davanti: null, sbagli: 0, attesa: 0,
    richieste: bisogni.map((b, i) => ({ n: i, fila: 1 + i * salto + (i ? Math.floor(Math.random() * 2) : 0), lato: i % 2 ? primo : -primo, bisogno: BISOGNI[b], chi: gente[i % gente.length], passo: 0, fatto: false })) };
  const serve = () => s.davanti && !s.davanti.fatto ? s.davanti.bisogno.passi[s.davanti.passo] : null;
  const parla = (r, testo) => evento("parla", { chi: r.chi[0], faccia: r.chi[1], testo });
  return { s, serve,
    // l'oggetto giusto si illumina: subito se si può vedere nel fumetto, dopo un po' o dopo uno sbaglio se è da indovinare
    aiuto: () => serve() && (s.sbagli > 0 || s.attesa > (indovina ? 14 : 7)) ? serve()[0] : null,
    icona: r => r.fatto ? "💚" : indovina && !(r === s.davanti && s.sbagli) ? r.bisogno.faccia : OGGETTI.find(o => o[0] === r.bisogno.passi[r.passo][0])[1],
    muovi(verso) { s.scelto = (s.scelto + verso + OGGETTI.length) % OGGETTI.length; evento("scelto"); },
    dai(id = OGGETTI[s.scelto][0]) {
      s.scelto = OGGETTI.findIndex(o => o[0] === id); const r = s.davanti, p = serve();
      if (!p || s.pausa > 0) return;
      if (p[0] !== id) { s.errori++; s.sbagli++; evento("sbagliato", { r }); return parla(r, "No grazie, non è questo che mi serve. Guarda bene!"); }
      s.sbagli = s.attesa = 0; r.passo++; s.pausa = 1.1; evento("dato", { r, id });
      if (r.passo < r.bisogno.passi.length) return parla(r, r.bisogno.passi[r.passo][1]);
      r.fatto = true; s.aiutati++; parla(r, r.bisogno.grazie); evento("aiutato", { r });
      if (s.aiutati === s.richieste.length) { s.finito = true; evento("finito", { aiutati: s.aiutati, errori: s.errori }); }
    },
    aggiorna(dt, c) {
      s.tempo += dt; s.pausa = Math.max(0, (s.pausa ?? 0) - dt);
      const prossimo = s.richieste.find(r => !r.fatto), fine = prossimo ? dove(prossimo.fila) - FERMO : s.x, va = s.finito || s.pausa > 0 ? 0 : (c.avanti ? 2.1 : 0) - (c.indietro ? 1.5 : 0);
      s.v += (va - s.v) * Math.min(1, dt * 7); s.x += s.v * dt; if (s.x < 0) { s.x = 0; s.v = 0; } if (s.x >= fine) { s.x = Math.max(fine, s.x - dt * 3); s.v = Math.min(0, s.v); }
      const qui = prossimo && s.x > fine - 0.12 ? prossimo : s.pausa > 0 || s.finito ? s.davanti : null;
      if (qui !== s.davanti) { s.davanti = qui; s.sbagli = s.attesa = 0; if (qui) { evento("arrivato", { r: qui }); parla(qui, qui.bisogno.passi[qui.passo][1]); } }
      if (serve()) s.attesa += dt;
    } };
}
