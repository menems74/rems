// Emergenza Volo: come vola l'aereo e che cosa dice la torre di controllo. Qui non c'è grafica: solo regole.
// Direzioni: rotta 0 = verso nord (-z), cresce girando a destra. La pista è centrata in 0,0 e si atterra arrivando da sud.
export const PISTA = { mezza: 30, inizio: 1300, fine: -1300, mira: 950 };
export const DISCESA = 3.2 * Math.PI / 180;
const G = Math.PI / 180, stringi = (v, a, b) => Math.min(b, Math.max(a, v));
const gira = a => Math.atan2(Math.sin(a), Math.cos(a));
export const planata = z => Math.max(0, (z - PISTA.mira) * Math.tan(DISCESA));      // l'altezza giusta in finale, metro per metro
export const inPista = (x, z) => Math.abs(x) < PISTA.mezza && z < PISTA.inizio && z > PISTA.fine;

export const MISSIONI = [
  { id: "tutorial", icona: "🎓", nome: "Tutorial", nota: "Impari i comandi, uno alla volta" },
  { id: "facile", icona: "🟢", nome: "Facile", nota: "Sei già in volo: un giro breve e si atterra" },
  { id: "medio", icona: "🟡", nome: "Medio", nota: "Decolli tu: un viaggio di 10 minuti" },
  { id: "difficile", icona: "🔴", nome: "Difficile", nota: "Lo stesso viaggio, con vento, guasti e meno aiuti" }];
// quanto aiuta il pilota automatico di nascosto: [muso, curve]
const AIUTI = { tutorial: [0.45, 0.9], facile: [0.4, 0.8], medio: [0.22, 0.5], difficile: [0.08, 0.15] };

// i posti da raggiungere: si vedono davvero dal finestrino
const ALTO = 885, SOTTO = 535;                              // si viaggia sopra il mare di nuvole, oppure sotto
export const TAPPE = {
  fontanella: { nome: "Fontanella", x: -1500, y: 400, z: -5100 }, pale: { nome: "Pale eoliche", x: -3000, y: 360, z: -2300 }, vulcano: { nome: "Vulcano", x: 4000, y: ALTO, z: 900 },
  citta: { nome: "Rivalta", x: 1650, y: 430, z: 4900 }, lago: { nome: "Lago Smeraldo", x: -2000, y: 340, z: 4700 }, castello: { nome: "Castello", x: 2300, y: 360, z: 8000 },
  vignale: { nome: "Vignale", x: 2500, y: 430, z: 14600 }, palloni: { nome: "Mongolfiere", x: 2300, y: ALTO, z: 14000 }, montechiaro: { nome: "Montechiaro", x: -2700, y: 420, z: 11500 }, pista: { nome: "Pista", x: -550, y: 360, z: 9500 } };

// mezzo = "volante" oppure altro (cellulare e tastiera usano le stesse parole)
export function creaVolo({ missione, mezzo, quota, acqua, evento }) {
  const s = {
    x: 0, y: 0, z: 0, rotta: 0, gamma: 0, rollio: 0, muso: 0, v: 95, manetta: 0.5, freno: 0,
    carrello: 1, carrelloVoluto: 1, flap: 0, flapVoluto: 0, terra: false, motoreRotto: false, vento: 0, turbolenza: 0,
    guida: false, tempo: 0, calma: 100, inLinea: 0, inFinale: 0, motori: [true, true], fuoco: false, tasti: { cinture: false, luci: false, mascherine: false, tergi: false }, rimbalzi: 0, tocco: null, stallo: false, finita: false, sale: 0
  };
  let spinta = 0, fase = 0;                                // velocità con cui cambia la salita; fase della turbolenza

  // ---------- la fisica: da gioco, ma con le regole vere (piano = si cade, muso su = si rallenta) ----------
  const spingono = () => s.motori[0] && s.motori[1] ? 1 : s.motori[0] || s.motori[1] ? 0.82 : 0;
  const tira = () => (s.motori[1] ? 0 : 1) - (s.motori[0] ? 0 : 1);      // -1 = a sinistra
  function vola(dt, c) {
    if (s.assistito) {                                     // il pilota automatico tiene la rotta: chi gioca pensa solo al bottone da premere
      const e = s.meta ? gira(Math.atan2(s.meta.x - s.x, s.z - s.meta.z) - s.rotta) * 1.6 : -(gira(s.rotta) + s.x / 1300) * 3;
      c = { sterzo: stringi(e - tira() * 0.24, -0.45, 0.45) };
      s.gamma += ((s.meta ? stringi((s.meta.y - s.y) / 900, -0.08, 0.08) : 0) - s.gamma) * Math.min(1, dt * 1.5); s.manetta += ((s.meta ? 0.58 : 0.42) - s.manetta) * Math.min(1, dt);
    } else if (s.meta && passo?.curve) {                   // si sale o si scende tra le nuvole: alle curve pensa il pilota automatico
      const e = gira(Math.atan2(s.meta.x - s.x, s.z - s.meta.z) - s.rotta); c = { ...c, sterzo: stringi(e * 1.6 - tira() * 0.24, -0.45, 0.45) };
    } else if (s.meta && !s.terra) {                       // in viaggio: tiene un po' la quota e, quando si è quasi in rotta, il verso. Le curve si fanno a mano
      const e = gira(Math.atan2(s.meta.x - s.x, s.z - s.meta.z) - s.rotta), [muso, curve] = AIUTI[missione];
      if (!c.su && !c.giu) s.gamma += (stringi((s.meta.y - s.y) / 1300, -0.07, 0.07) - s.gamma) * muso * dt;
      if (Math.abs(c.sterzo) < 0.12) c = { ...c, sterzo: c.sterzo + (Math.abs(e) < 0.24 ? stringi(e * 1.5, -0.3, 0.3) * curve : 0) - tira() * 0.2 };
    } else if (s.finale && !s.terra) {                      // in discesa un aiutino invisibile, che cede appena si toccano i comandi
      const z = Math.max(PISTA.mira - 200, s.z - 1000), [forza, curve] = AIUTI[missione];
      if (!c.su && !c.giu && s.y > 25) s.gamma += (stringi(Math.atan2(planata(z) - s.y, s.z - z), -5.5 * G, G) - s.gamma) * forza * dt;
      const linea = stringi(-(gira(s.rotta) + s.x / 1100) * 2.6, -0.4, 0.4) - tira() * 0.2;
      if (Math.abs(c.sterzo) < 0.12) c = { ...c, sterzo: c.sterzo + linea * curve };
    }
    if (passo?.motori !== undefined) { c = { ...c, piu: 0, meno: 0 }; s.manetta += stringi(passo.motori - s.manetta, -dt * 0.5, dt * 0.5); }      // "ai motori penso io"
    const suolo = quota(s.x, s.z), alto = s.y - suolo, i = (c.su ? 1 : 0) - (c.giu ? 1 : 0);
    s.manetta = stringi(s.manetta + ((c.piu || 0) - (c.meno || 0)) * 0.42 * dt, 0, 1);
    s.freno = s.terra ? c.meno || 0 : 0;
    s.carrello += stringi(s.carrelloVoluto - s.carrello, -dt / 3, dt / 3);
    s.flap += stringi(s.flapVoluto - s.flap, -dt / 2.5, dt / 2.5);
    fase += dt;
    const scossa = s.turbolenza * (s.terra ? 0 : 1), onda = a => Math.sin(fase * 1.3 * a) * 0.6 + Math.sin(fase * 2.9 * a + a) * 0.4;

    if (s.terra) {
      const voluta = 165 * s.manetta * spingono(), prato = !inPista(s.x, s.z);
      let acc = stringi((voluta - s.v) * 0.12, -1.6, 4.6) - s.freno * 7.5 * (s.v > 0.1 ? 1 : 0) - (prato ? 4.5 : 0);
      s.v = Math.max(0, s.v + acc * dt);
      s.rotta += stringi(c.sterzo, -1, 1) * 0.22 * dt * Math.min(1, s.v / 12);
      s.rollio += (0 - s.rollio) * Math.min(1, dt * 5);
      s.gamma = 0; spinta = 0;
      s.muso += ((s.v > 55 && i > 0 ? 8 * G : 0) - s.muso) * Math.min(1, dt * 2);
      s.x += Math.sin(s.rotta) * s.v * dt; s.z -= Math.cos(s.rotta) * s.v * dt;
      s.y = quota(s.x, s.z); s.sale = 0;
      if ((s.v > 66 && i > 0) || s.v > 92) { s.terra = false; s.gamma = 2.5 * G; s.y += 0.4; evento("staccato"); }
      if (acqua(s.x, s.z)) schianta("acqua");
      return;
    }
    const voluta = 42 + 112 * s.manetta * spingono() - 9 * s.flap - 8 * s.carrello;
    s.v += stringi((voluta - s.v) * 0.1 - 4.2 * Math.sin(s.gamma), -6, 5) * dt;
    // virata: più è inclinato, più gira
    const piega = Math.sign(c.sterzo) * Math.pow(Math.abs(c.sterzo), 1.25) * 38 * G + scossa * onda(1) * 6 * G + tira() * 7 * G;
    s.rollio += (piega - s.rollio) * Math.min(1, dt * 1.9);
    s.rotta += 9.8 * Math.tan(s.rollio) / Math.max(45, s.v) * (s.finale ? 2.5 : 3) * dt;
    // muso: tieni premuto e cambia, lascia e resta dov'è; vicino al volo diritto (o alla planata giusta) si aggancia da solo
    const pronto = alto < 15 && i > 0 ? 1.7 : 1;
    const regge = stringi((s.v - 61 + 11 * s.flap + 9) / 9, 0, 1);                  // sotto la velocità minima tirare su non serve più
    spinta += ((i > 0 ? regge : 1) * i * 3.6 * G * pronto - spinta) * Math.min(1, dt * 4);
    s.gamma += spinta * dt + scossa * onda(1.7) * 0.7 * G * dt;
    if (!i) for (const a of [0, s.finale ? -DISCESA : 0]) if (Math.abs(s.gamma - a) < 0.8 * G) s.gamma += (a - s.gamma) * Math.min(1, dt * 2.5);
    // stallo: troppo piano le ali non reggono
    const minima = 61 - 11 * s.flap;
    s.stallo = s.v < minima && alto > 3;
    if (s.stallo) s.gamma += (-9 * G - s.gamma) * Math.min(1, dt * (minima - s.v) / 9);
    s.gamma = stringi(s.gamma, -12 * G, 13 * G);
    if (s.finale && alto < 24 && s.manetta < 0.36) s.gamma = Math.min(s.gamma, -(0.55 + alto * 0.12) * G);   // coi motori al minimo si posa, non resta a galleggiare
    if (s.aiuto && alto < 9 && s.v * Math.sin(-s.gamma) > 2.8 && !s.stallo) s.gamma += (-2.4 * G - s.gamma) * Math.min(1, dt * 2.2);      // nel volo facile l'ultimo pezzetto è addolcito
    const primaAlto = alto;
    s.sale = s.v * Math.sin(s.gamma);
    s.y += s.sale * dt;
    s.x += Math.sin(s.rotta) * s.v * Math.cos(s.gamma) * dt + s.vento * dt; s.z -= Math.cos(s.rotta) * s.v * Math.cos(s.gamma) * dt;
    s.muso += (s.gamma + stringi(10 - (s.v - 60) * 0.16, 1, 10) * G * (s.stallo ? 1.4 : 1) - s.muso) * Math.min(1, dt * 3);
    // i passeggeri si spaventano se si piega troppo o si scende di colpo
    const spavento = Math.max(0, Math.abs(s.rollio) / G - 34) * 0.12 + Math.max(0, Math.abs(s.gamma) / G - 8.5) * 0.5 + (s.stallo ? 5 : 0);
    s.calma = stringi(s.calma + (spavento > 0 ? -spavento : 0.25) * dt, 0, 100);
    const dopoAlto = s.y - quota(s.x, s.z);
    if (dopoAlto <= 0) tocca((primaAlto - dopoAlto) / dt);
  }
  function tocca(colpo) {                                  // colpo = metri al secondo contro il terreno
    s.y = quota(s.x, s.z);
    if (acqua(s.x, s.z)) return colpo < 7 && s.v < 100 ? chiudi("ammaraggio", colpo) : schianta("acqua");
    if (colpo > 7.8 || Math.abs(s.rollio) > 28 * G) return schianta("terra");
    if (!s.tocco) s.tocco = { colpo, x: s.x, z: s.z, pista: inPista(s.x, s.z), carrello: s.carrello > 0.9 };
    else s.tocco.colpo = Math.max(s.tocco.colpo, colpo);
    evento("tocco", { colpo, carrello: s.carrello > 0.9, pista: inPista(s.x, s.z) });
    if (colpo > 3.4 && s.rimbalzi < 2) { s.rimbalzi++; s.gamma = 1.1 * G; spinta = 0; s.y += 0.3; s.v *= 0.95; }
    else { s.terra = true; s.gamma = 0; s.finale = false; }
  }
  function schianta(dove) { if (!s.finita) { s.finita = true; evento("schianto", { dove }); } }
  function chiudi(esito, colpo = 0) {
    if (s.finita) return;
    s.finita = true;
    const t = s.tocco ?? { colpo, x: s.x, z: s.z, pista: false, carrello: false };
    const dolce = esito === "ammaraggio" ? 14 : Math.round(stringi(40 - Math.max(0, t.colpo - 1.6) * 7.5, 6, 40) - s.rimbalzi * 4) - (t.carrello ? 0 : 10);
    const centro = t.pista ? Math.round(20 * stringi(1.15 - Math.abs(t.x) / 30 - Math.max(0, Math.abs(t.z - 850) - 250) / 1500, 0.2, 1)) : 0;
    const linea = s.inFinale > 3 ? Math.round(20 * stringi(s.inLinea / s.inFinale * 1.15, 0, 1)) : 10, calma = Math.round(s.calma / 5);
    const punti = Math.max(0, dolce) + centro + linea + calma;
    evento("fine", { esito: esito === "ammaraggio" ? esito : t.pista ? "pista" : "prato", punti, stelle: punti >= 84 && t.pista ? 3 : punti >= 60 ? 2 : 1, voci: { dolce: Math.max(0, dolce), centro, linea, calma }, colpo: t.colpo, rimbalzi: s.rimbalzi });
  }

  // ---------- un consiglio alla volta: finché non è risolto (o passa un po' di tempo) non se ne dà un altro ----------
  let fuoco = null, pausa = 0;
  function consiglio(dt) {
    const minima = 61 - 11 * s.flap;
    if (s.stallo) return { x: 0, y: 0, m: 1, chiave: "stallo", urgente: true, testo: "Attento, andiamo troppo piano! Dai motore, subito!" };
    if (s.y - quota(s.x, s.z) < 90 && !s.finale && s.gamma < 0.5 * G && !s.basso) return { x: 0, y: 1, m: 0, chiave: "terreno", urgente: true, testo: "Attento, il terreno è vicino! Tira su il muso!" };
    if (!s.finale && !s.meta) return null;
    const via = !s.finale, tx = via ? s.meta.x : 0, z = via ? s.meta.z : Math.max(PISTA.mira - 300, s.z - 1000), d = Math.max(1, Math.hypot(tx - s.x, z - s.z));
    const e = gira(Math.atan2(tx - s.x, s.z - z) - s.rotta) / G - (s.vento ? Math.atan(s.vento / s.v) / G : 0), dg = stringi(via ? (s.meta.y - s.y) / 22 : Math.atan2(planata(z) - s.y, d) / G, -7, 7) - s.gamma / G;
    const largo = via ? 9 : 3.2, stretto = via ? 4 : 1.2, storto = via ? 5 : 2;
    const TUTTI = {
      piu: [minima + (via ? 14 : 8) - s.v, 0, -5, { x: 0, y: 0, m: 1, testo: "Stiamo rallentando un po' troppo. Dai un po' di motore." }],
      su: [dg, storto, 0.7, { x: 0, y: 1, m: 0, testo: "Il muso è un po' basso. Tiralo su piano piano, e poi lascia." }],
      giu: [-dg, storto, 0.7, { x: 0, y: -1, m: 0, testo: "Siamo un pochino alti. Abbassa il muso con calma, e poi lascia." }],
      destra: [e, largo, stretto, { x: 1, y: 0, m: 0, testo: via ? "Dobbiamo andare più a destra. Gira piano a destra, e poi raddrizza." : "La pista è un po' più a destra. Gira piano a destra, e poi raddrizza." }],
      sinistra: [-e, largo, stretto, { x: -1, y: 0, m: 0, testo: via ? "Dobbiamo andare più a sinistra. Gira piano a sinistra, e poi raddrizza." : "La pista è un po' più a sinistra. Gira piano a sinistra, e poi raddrizza." }],
      meno: [s.v - (via ? 128 : 92), 0, -7, { x: 0, y: 0, m: -1, testo: "Andiamo un po' forte. Togli un pochino di motore." }] };
    if (fuoco) { fuoco.t += dt; const [quanto, , basta] = TUTTI[fuoco.k]; if (quanto < basta || (!via && fuoco.t > 11) || (via && fuoco.t > 11 && fuoco.k !== "destra" && fuoco.k !== "sinistra")) { fuoco = null; pausa = 2.6; } }
    else if ((pausa -= dt) <= 0) for (const k in TUTTI) if (TUTTI[k][0] > TUTTI[k][1]) { fuoco = { k, t: 0 }; break; }
    if (fuoco) {
      const k = fuoco.k, bene = via && (k === "destra" ? s.rollio > 7 * G : k === "sinistra" && s.rollio < -7 * G);
      return { ...TUTTI[k][3], chiave: k, bene, ...(bene ? { testo: "Così, bravo: continua a girare finché la freccia sparisce." } : {}) };
    }
    if (via) return { x: 0, y: 0, m: 0, chiave: "ok", testo: ["Perfetto, la rotta è giusta. Vai avanti così.", "Bravissimo, l'aereo è bello stabile."][Math.floor(s.tempo / 25) % 2] };
    return { x: 0, y: 0, m: 0, chiave: "ok", testo: ["Perfetto, tieni così. Stai andando benissimo.", "Bravissimo, la pista è proprio davanti a noi."][Math.floor(s.tempo / 13) % 2] };
  }

  // ---------- le lezioni: un comando alla volta. ----------
  const gradi = () => s.rollio / G, dici = (volante, altri) => mezzo === "volante" ? volante : altri;
  const TORRE = "Sara, torre di controllo", MARCO = "Marco, assistente di volo";
  let base = 0;                                            // un valore da ricordare all'inizio di un passo
  const ANCORA = "Ancora un pochino, con calma. Segui la freccia verde.", PREMI = "Guarda i tasti: quello da premere è giallo.", FRENA = "Continua a frenare, siamo quasi fermi.";
  const tasto = (id, voce, breve, fatto, altro = {}) => ({ voce, breve, luce: "tasto", tasto: id, fatto, aiuto: () => fatto(c0, 0) ? null : PREMI, ...altro }), c0 = {};
  const risposta = tasto("radio", "Qui torre di controllo, ti sento! Io sono Sara, e ti aiuto a tornare a casa. Se mi senti, premi il tasto giallo della radio.", "Rispondi alla radio", () => s.risposto, { attesa: 1.2, inizio: () => { s.risposto = false; }, fermo: true });
  const ruote = tasto("ruote", "Per atterrare ci servono le ruote. Premi il tasto giallo e falle scendere.", "Ruote giù", () => s.carrelloVoluto === 1 && s.carrello > 0.98, { avanti: () => s.carrello, assistito: true });
  const flap = tasto("flap", "Adesso i flap: allargano le ali, così voliamo piano senza cadere. Premi il tasto giallo.", "Apri i flap", () => s.flapVoluto === 1 && s.flap > 0.95, { avanti: () => s.flap, assistito: true });
  // un salto di scena: il pilota automatico fa la strada noiosa e ci si ritrova davanti alla pista
  const davanti = (voce, z) => ({ voce, breve: "Ascolta la torre", fermo: true, durata: 5, dopo: () => {
    Object.assign(s, { x: s.aiuto ? 25 : -60, z, y: planata(z), rotta: 0, gamma: 0, rollio: 0, muso: 4 * G, v: 76, manetta: 0.42, stallo: false, basso: false, finale: false }); spinta = 0; fuoco = null; s.tasti.mascherine = false; evento("salto"); } });
  const discesa = [
    { voce: "Eccola, la pista! Adesso scendiamo insieme. Ti dico io cosa fare, una cosa alla volta.", breve: "Scendi verso la pista", inizio: () => { s.finale = true; s.gamma = -DISCESA; fuoco = null; pausa = 4; }, naviga: true, finale: true, salva: true, fatto: () => s.y - quota(s.x, s.z) < 24 && s.z < 2000, avanti: () => stringi(1 - (s.z - 1300) / 3400, 0, 1) },
    { voce: "Ci siamo! Ai motori penso io. Tu alza piano il muso, e aspetta di toccare terra.", breve: "Alza piano il muso", luce: "su", finale: true, subito: true, motori: 0, fatto: () => s.terra },
    { voce: "Ruote a terra, bravissimo! Adesso frena, e tieni premuto finché ci fermiamo.", breve: "Frena", luce: "meno", subito: true, frenata: true, fatto: () => s.v < 0.6, avanti: () => stringi(1 - s.v / 70, 0, 1), aiuto: () => s.freno < 0.3 ? FRENA : null },
    { chiudi: true }];
  const fermati = [{ voce: "Siamo già a terra! Va bene lo stesso: frena, e tieni premuto finché ci fermiamo.", breve: "Frena", luce: "meno", subito: true, frenata: true, inizio: () => { s.finale = false; }, fatto: () => s.v < 0.6, avanti: () => stringi(1 - s.v / 90, 0, 1), aiuto: () => s.freno < 0.3 ? FRENA : null }, { chiudi: true }];
  const riattacca = [
    { voce: "Niente paura, riproviamo! Ai motori penso io. Tu tira su il muso.", breve: "Tira su il muso", luce: "su", subito: true, motori: 1, inizio: () => { s.finale = false; s.basso = true; }, fatto: () => s.y - quota(s.x, s.z) > 110, aiuto: () => s.gamma < 2 * G ? ANCORA : null },
    davanti("Bravo! Adesso il pilota automatico fa il giro, e poi riproviamo con calma.", 4400), ...discesa];
  const dritto = (voce, largo = 4, tieni = 1.2) => ({ voce, breve: "Torna dritto", luce: "dritto", fatto: () => Math.abs(gradi()) < largo, tieni, aiuto: () => Math.abs(gradi()) < largo ? null : ANCORA });

  // una tappa del viaggio: si arriva quando ci si passa sopra o accanto
  const tappa = (id, voce, racconto, breve) => { let lungo = 1; const m = TAPPE[id]; return { voce, racconto, breve: breve ?? "Prossima tappa: " + m.nome, verso: m, naviga: true, salva: true, inizio: () => { lungo = Math.max(1, Math.hypot(m.x - s.x, m.z - s.z)); fuoco = null; pausa = 3; if (id !== "lago" && s.bagnato) { s.bagnato = false; s.tasti.tergi = false; } if (id !== "vulcano") s.tasti.mascherine = false; },
    fatto: () => { const dx = m.x - s.x, dz = m.z - s.z, d = Math.hypot(dx, dz); return d < 600 || (d < 1500 && dx * Math.sin(s.rotta) - dz * Math.cos(s.rotta) < 0); }, avanti: () => stringi(1 - Math.hypot(m.x - s.x, m.z - s.z) / lungo, 0, 1) }; };
  const cinture = id => tasto("cinture", "Qui l'aria balla un po'. Accendi il segnale delle cinture: è il tasto giallo.", "Allaccia le cinture", () => s.tasti.cinture, { assistito: true, verso: TAPPE[id] });
  const manca = id => tasto("mascherine", "Attenzione, in cabina manca l'aria! Presto, fai scendere le mascherine: è il tasto giallo.", "Mascherine!", () => s.tasti.mascherine, { assistito: true, verso: TAPPE[id], inizio: () => { s.aria = false; evento("allarme"); } });
  const nuvola = id => tasto("tergi", "Siamo passati dentro una nuvola, e il vetro è tutto bagnato. Accendi i tergicristalli: è il tasto giallo.", "Tergicristalli", () => s.tasti.tergi, { assistito: true, verso: TAPPE[id], inizio: () => { s.bagnato = true; } });
  const ghiaccio = { ...ruote, voce: "Le ruote sono bloccate dal ghiaccio! Tieni premuto il tasto giallo, senza lasciarlo, finché scendono.", breve: "Tieni premuto: sblocca le ruote", inizio: () => { base = 0; s.bloccato = true; },
    fatto: (c, dt) => { if (s.bloccato) { base = c.tenuto === "ruote" ? base + dt : Math.max(0, base - dt); if (base > 3) { s.bloccato = false; premuto = true; s.carrelloVoluto = 1; evento("tasto", { id: "ruote", acceso: true }); } } return !s.bloccato && s.carrello > 0.98; }, avanti: () => s.bloccato ? base / 3 : 1 };
  // attraversare il mare di nuvole, in su e in giù
  const sali = (id, voce) => ({ voce, breve: "Sali sopra le nuvole", luce: "su", curve: true, verso: TAPPE[id], salva: true, motori: 0.9, fatto: () => s.y > ALTO - 45, avanti: () => stringi((s.y - 400) / (ALTO - 445), 0, 1), aiuto: () => s.y > 610 && s.y < 775 ? "Siamo dentro la nuvola, è normale non vedere niente. Continua a salire!" : s.gamma < 3 * G ? ANCORA : null });
  const scendi = (id, voce) => ({ voce, breve: "Scendi sotto le nuvole", luce: "giu", curve: true, verso: TAPPE[id], salva: true, motori: 0.42, fatto: () => s.y < SOTTO, avanti: () => stringi((ALTO - s.y) / (ALTO - SOTTO), 0, 1), aiuto: () => s.y > 610 && s.y < 775 ? "Siamo dentro la nuvola. Tranquillo, continua a scendere piano." : s.gamma > -3 * G ? ANCORA : null });
  const decollo = [
    { chi: MARCO, voce: "Aiuto! Il comandante è svenuto, e stiamo già correndo in pista!", breve: "Il pilota è svenuto!", fermo: true, durata: 3.6 },
    { voce: "Qui torre di controllo! È troppo tardi per frenare, dobbiamo decollare. Motore al massimo!", breve: "Motore al massimo!", luce: "piu", subito: true, salva: true, fatto: () => s.manetta > 0.9, avanti: () => s.manetta },
    { voce: "Bravo! Adesso tieni il centro della pista.", breve: "Resta al centro", luce: "dritto", subito: true, fatto: () => s.v > 68 || !s.terra, avanti: () => stringi(s.v / 68, 0, 1) },
    { voce: "Adesso! Tira su il muso, e decolliamo!", breve: "Decolla: muso su!", luce: "su", subito: true, inizio: () => { s.basso = true; }, fatto: () => s.y - quota(s.x, s.z) > 30 },
    tasto("ruote", "Siamo in volo, sei stato grande! Io sono Sara, e ti riporto a casa. Le ruote adesso non servono più: premi il tasto giallo e falle rientrare.", "Ritira le ruote", () => s.carrelloVoluto === 0),
    { voce: "Continuiamo a salire, fino a quattrocento metri.", breve: "Sali a 400 metri", luce: "su", salva: true, motori: 0.85, fatto: () => s.y > 400, avanti: () => stringi(s.y / 400, 0, 1), aiuto: () => s.gamma < 3 * G ? ANCORA : null },
    { voce: "Perfetto, siamo abbastanza alti. Rimetti il muso dritto, sulla linea dell'orizzonte.", breve: "Muso dritto", luce: "muso", motori: 0.58, inizio: () => { s.basso = false; }, fatto: () => Math.abs(s.gamma) < 1.7 * G, tieni: 0.8, aiuto: () => ANCORA }];
  const allinea = { voce: "Perfetto. Il pilota automatico ci mette in fila con la pista: guarda fuori, tra poco la vedi.", breve: "In fila con la pista", assistito: true, fermo: true, fatto: () => (Math.abs(s.x) < 45 && Math.abs(gira(s.rotta)) < 0.05) || s.z < 5400 };
  const rientro = [
    tappa("pista", "Eccoci! Adesso giriamo verso l'aeroporto, e ci mettiamo in fila con la pista.", null, "Verso la pista"),
    tasto("luci", "Accendiamo le luci, così dalla pista ci vedono arrivare. È il tasto giallo.", "Accendi le luci", () => s.tasti.luci, { assistito: true, inizio: () => { s.meta = null; s.tasti.mascherine = false; } }),
    ruote, flap, allinea, ...discesa];

  const lezioni = {
    tutorial: [
      { chi: MARCO, voce: "Aiuto! Il comandante è svenuto! Presto, siediti tu ai comandi!", breve: "Il pilota è svenuto!", fermo: true, durata: 4.5 },
      risposta,
      { voce: "Bravissimo! Al comandante pensa un medico che è a bordo. Tu ascolta me: pilotare è più facile di quello che sembra.", breve: "Ascolta la torre", durata: 7, fermo: true },
      { voce: dici("Cominciamo dal volante. Giralo a destra, piano piano.", "Cominciamo dalle curve. Gira a destra, piano piano."), breve: "Gira a destra", luce: "destra", fatto: () => gradi() > 10, tieni: 1.2, aiuto: () => ANCORA, salva: true },
      dritto("Perfetto, senti come si inclina? Adesso torna dritto."),
      { voce: "Benissimo. Proviamo dall'altra parte: gira a sinistra.", breve: "Gira a sinistra", luce: "sinistra", fatto: () => gradi() < -10, tieni: 1.2, aiuto: () => ANCORA },
      dritto("Bravo! E di nuovo dritto."),
      { voce: "Ora saliamo un po'. " + dici("Tieni premuta la leva destra, dietro al volante.", "Tieni premuta la freccia in su."), breve: "Sali", luce: "su", inizio: () => base = s.y, fatto: () => s.y > base + 35, avanti: () => stringi((s.y - base) / 35, 0, 1), aiuto: () => s.gamma < 2 * G ? ANCORA : null },
      { voce: "Ottimo! E adesso scendiamo. " + dici("Tieni premuta la leva sinistra, dietro al volante.", "Tieni premuta la freccia in giù."), breve: "Scendi", luce: "giu", inizio: () => base = s.y, fatto: () => s.y < base - 45, avanti: () => stringi((base - s.y) / 45, 0, 1), aiuto: () => s.gamma > -2 * G ? ANCORA : null },
      { voce: "Basta così. Rimetti il muso dritto, sulla linea dell'orizzonte.", breve: "Muso dritto", luce: "muso", fatto: () => Math.abs(s.gamma) < 1.6 * G, tieni: 0.8, aiuto: () => ANCORA },
      { voce: "Passiamo ai motori. " + dici("Per accelerare, premi il pedale del gas.", "Per accelerare, premi il tasto più."), breve: "Accelera", luce: "piu", fatto: () => s.manetta > 0.75, avanti: () => stringi((s.manetta - 0.45) / 0.3, 0, 1), aiuto: () => ANCORA },
      { voce: "Senti come spingono? " + dici("Per rallentare, premi il pedale del freno.", "Per rallentare, premi il tasto meno."), breve: "Rallenta", luce: "meno", fatto: () => s.manetta < 0.45, avanti: () => stringi((0.8 - s.manetta) / 0.35, 0, 1), aiuto: () => ANCORA },
      tasto("cinture", "Ora guarda i tasti dell'aereo. Quando ne serve uno, diventa giallo. Proviamo: accendi il segnale delle cinture.", "Allaccia le cinture", () => s.tasti.cinture, { assistito: true }),
      tasto("mascherine", "Bene! Questo invece fa scendere le mascherine, se in cabina manca l'aria. Provalo.", "Mascherine", () => s.tasti.mascherine, { assistito: true }),
      tasto("motore1", "Questo accende e spegne il motore sinistro. Spegnilo, senza paura.", "Spegni il motore sinistro", () => !s.motori[0], { assistito: true }),
      tasto("motore1", "Visto? Con un motore solo si vola lo stesso. Adesso riaccendilo.", "Riaccendi il motore", () => s.motori[0], { assistito: true }),
      tasto("luci", "Queste sono le luci: così dalla pista ci vedono arrivare. Accendile.", "Accendi le luci", () => s.tasti.luci, { assistito: true }),
      ruote, flap,
      davanti("Sei pronto! Adesso il pilota automatico ci porta davanti alla pista.", 4500), ...discesa],
    facile: [
      { chi: MARCO, voce: "Aiuto! Il comandante è svenuto! Presto, siediti tu ai comandi!", breve: "Il pilota è svenuto!", fermo: true, durata: 4.5 },
      risposta,
      { voce: "Bravissimo! Al comandante pensa un medico di bordo. Noi facciamo un giro e torniamo all'aeroporto: segui la freccia, e guarda la mappa.", breve: "Ascolta la torre", durata: 8, fermo: true },
      scendi("citta", "Guarda che mare di nuvole! La terra è là sotto. Abbassa il muso, e buchiamo le nuvole: alle curve penso io."),
      tappa("citta", "Eccola, la terra! E quella grande città è Rivalta: guarda quanti grattacieli.", "Vedi la ruota panoramica, vicino al fiume? E laggiù c'è anche lo stadio."),
      tappa("castello", "Adesso andiamo al castello. È quello con le torri, sulla collina.", "Che bello, vero? Lo costruirono mille anni fa. Adesso ci vivono solo i pipistrelli."),
      cinture("vignale"),
      tappa("vignale", "Adesso andiamo verso Vignale, il paese con il campanile.", "Laggiù si fa la festa dell'uva. Ci salutano tutti con la mano!"),
      tappa("montechiaro", "Bravissimo! Ora una bella curva, verso Montechiaro, la città con lo stadio.", "Il comandante sta meglio: ha aperto un occhio e ha chiesto una cioccolata."),
      ...rientro],
    medio: [...decollo,
      tappa("fontanella", "Il giro comincia da Fontanella, il paese ai piedi dei monti. Segui la freccia, e guarda la mappa.", "Al comandante pensa un medico di bordo. Respira bene, stai tranquillo."),
      tappa("pale", "Bravissimo! Adesso a sinistra: vedi le pale eoliche? Andiamo là.", "Quelle pale fanno la luce per tutta la valle, solo con il vento."),
      sali("vulcano", "Adesso viene il bello: saliamo sopra le nuvole! Alle curve penso io, tu tieni su il muso."),
      manca("vulcano"),
      tappa("vulcano", "Bravissimo, adesso respirano tutti! Guarda che mare di nuvole. E là in fondo spunta il vulcano!", "Quassù c'è sempre il sole. La terra è là sotto, nascosta dalle nuvole."),
      scendi("citta", "Guarda, il vulcano fuma! Meglio stargli lontano. Adesso buchiamo le nuvole: abbassa il muso, e vediamo cosa c'è sotto."),
      nuvola("citta"),
      tappa("citta", "Ecco, ora si vede bene! Quella grande città è Rivalta: guarda quanti grattacieli.", "Vedi la ruota panoramica, vicino al fiume? E laggiù c'è anche lo stadio."),
      tappa("lago", "Che bella Rivalta! Prossima tappa: il Lago Smeraldo.", null),
      tappa("castello", "Che spettacolo il lago! Adesso torniamo indietro, verso il castello con le torri.", "I passeggeri stanno facendo le foto dal finestrino. Sei bravissimo!"),
      sali("palloni", "Che bello il castello! Adesso saliamo di nuovo sopra le nuvole. Tira su il muso."),
      cinture("palloni"),
      tappa("palloni", "Guarda laggiù: ci sono delle mongolfiere sopra le nuvole! Andiamo a salutarle.", "Fai piano piano: le mongolfiere vanno dove le porta il vento."),
      scendi("montechiaro", "Ciao ciao, mongolfiere! Adesso si torna giù: abbassa il muso, e buchiamo le nuvole."),
      tappa("montechiaro", "Eccola, la terra! Siamo quasi a casa: andiamo verso Montechiaro, la città con lo stadio.", "Il comandante sta meglio: ha aperto un occhio e ha chiesto una cioccolata."),
      ...rientro],
    difficile: [...decollo,
      tappa("fontanella", "Il giro comincia da Fontanella, il paese ai piedi dei monti. Oggi c'è vento, tieni ben fermi i comandi.", "Al comandante pensa un medico di bordo. Respira bene, stai tranquillo."),
      tappa("pale", "Bravissimo! Adesso a sinistra: vedi le pale eoliche? Andiamo là.", "Guarda come girano: il vento è proprio forte."),
      sali("vulcano", "Adesso viene il bello: saliamo sopra le nuvole! Alle curve penso io, tu tieni su il muso."),
      manca("vulcano"),
      tappa("vulcano", "Bravissimo, adesso respirano tutti! Guarda che mare di nuvole. E là in fondo spunta il vulcano!", null),
      scendi("citta", "Guarda, il vulcano fuma! Meglio stargli lontano. Adesso buchiamo le nuvole: abbassa il muso, e vediamo cosa c'è sotto."),
      nuvola("citta"),
      tappa("citta", "Ecco, ora si vede bene! Quella grande città è Rivalta: guarda quanti grattacieli.", "Vedi la ruota panoramica, vicino al fiume? E laggiù c'è anche lo stadio."),
      tappa("lago", "Che bella Rivalta! Prossima tappa: il Lago Smeraldo.", null),
      tasto("motore1", "Il motore sinistro ha preso fuoco! Niente panico: spegnilo dal tasto giallo.", "Spegni il motore sinistro!", () => !s.motori[0], { assistito: true, verso: TAPPE.castello, inizio: () => { s.fuoco = true; s.motoreRotto = true; evento("allarme"); } }),
      tasto("estintore", "Bravo. Adesso ci vuole l'estintore: premi il tasto giallo e spegniamo le fiamme.", "Estintore!", () => !s.fuoco, { assistito: true }),
      tappa("castello", "Fuoco spento! Con un motore solo si vola lo stesso, ma l'aereo tira a sinistra: tieni girato un po' a destra. Andiamo al castello.", "Stai volando con un motore solo. Lo sanno fare in pochi!"),
      sali("palloni", "Che bello il castello! Adesso saliamo di nuovo sopra le nuvole. Tira su il muso."),
      cinture("palloni"),
      tappa("palloni", "Guarda laggiù: ci sono delle mongolfiere sopra le nuvole! Andiamo a salutarle.", "Fai piano piano: le mongolfiere vanno dove le porta il vento."),
      scendi("montechiaro", "Ciao ciao, mongolfiere! Adesso si torna giù: abbassa il muso, e buchiamo le nuvole."),
      tappa("montechiaro", "Eccola, la terra! Siamo quasi a casa: andiamo verso Montechiaro, la città con lo stadio.", "Il comandante sta meglio: ha aperto un occhio e ha chiesto una cioccolata."),
      ...rientro.slice(0, 2), ghiaccio, flap, allinea, ...discesa]
  };

  // ---------- i tasti dell'aereo ----------
  let premuto = false, raccontato = false;
  function premi(id) {
    if (s.finita || (!s.guida && id !== "radio")) return;
    const fatto = acceso => evento("tasto", { id, acceso });
    if (passo?.tasto === id && !s.bloccato) { if (premuto) return; premuto = true; }      // un secondo tocco non disfa quello che la torre ha appena chiesto
    if (id === "radio") { s.risposto = true; return fatto(true); }
    if (id === "ruote") { if (s.terra) return; if (s.bloccato) return evento("bloccato"); s.carrelloVoluto = 1 - s.carrelloVoluto; return fatto(!!s.carrelloVoluto); }
    if (id === "flap") { if (s.terra) return; s.flapVoluto = 1 - s.flapVoluto; return fatto(!!s.flapVoluto); }
    if (id === "estintore") { if (!s.fuoco || s.motori[0]) { premuto = false; return evento("bloccato"); } s.fuoco = false; return fatto(true); }
    if (id === "motore1" || id === "motore2") { const i = +id[6] - 1; if (!i && s.motoreRotto && !s.motori[0]) return evento("bloccato"); s.motori[i] = !s.motori[i]; return fatto(s.motori[i]); }
    s.tasti[id] = !s.tasti[id]; if (id === "mascherine") s.aria = true; fatto(s.tasti[id]);
  }

  // ---------- regia: un passo alla volta ----------
  let passi = lezioni[missione], n = -1, passo = null, daQuanto = 0, tenuto = 0, ultimoAiuto = 0, ultimaChiave = "", salvato = null, minimo = 0, daRipetere = false;
  const di = (testo, chi = TORRE, urgente = false) => evento("radio", { chi, testo, urgente });
  const leggere = t => t.length / 14.5 + 0.8;              // secondi per leggere una frase con calma
  function prossimo() {
    passo = passi[++n];
    daQuanto = tenuto = 0; ultimaChiave = ""; premuto = raccontato = false;
    if (passo.chiudi) return chiudi("pista");
    s.assistito = !!passo.assistito;
    if (passo.verso) s.meta = passo.verso;
    passo.inizio?.();
    if (passo.salva || !salvato) salvato = { s: structuredClone(s), n, passi, base };
    daRipetere = false;
    minimo = passo.attesa ?? passo.subito ? passo.attesa ?? 0.5 : leggere(passo.voce) * 0.8;
    ultimoAiuto = leggere(passo.voce) + (passo.naviga ? 1.5 : 5);
    s.guida = !passo.fermo;
    di(passo.voce, passo.chi, passo.subito);
    evento("passo", passo);
  }
  function salta(altri) { passi = altri; n = -1; prossimo(); }
  function regia(dt, c) {
    daQuanto += dt; ultimoAiuto -= dt;
    if (s.finale && !s.terra && s.z < 4500) { s.inFinale += dt; if (Math.abs(s.x) < 14 + (s.z - PISTA.mira) * 0.03 && Math.abs(s.y - planata(s.z)) < 9 + (s.z - PISTA.mira) * 0.012) s.inLinea += dt; }
    const ok = passo.fatto ? passo.fatto(c, dt) : daQuanto > passo.durata;
    tenuto = ok ? tenuto + dt : 0;
    s.avanti = passo.avanti ? passo.avanti() : passo.tieni ? Math.min(1, tenuto / passo.tieni) : null;
    if (ok && tenuto >= (passo.tieni ?? 0) && daQuanto > minimo) { passo.dopo?.(); evento("bravo", { fermo: passo.fermo }); return prossimo(); }
    const alto = s.y - quota(s.x, s.z);
    // in finale: se si arriva lunghi o fuori linea si riprova, come i piloti veri
    if (s.finale && !s.terra && ((s.z < 250 && alto > 12) || s.z < -350 || (s.z < 2600 && Math.abs(s.x) > 260))) return salta(riattacca);
    if (s.terra && s.tocco && !passo.finale && !passo.frenata) return salta(fermati);         // atterrati prima del previsto, magari in un prato
    s.consiglio = s.terra || (passo.finale && !passo.naviga) ? null : consiglio(dt);
    if (s.consiglio?.urgente && ultimaChiave !== s.consiglio.chiave || (s.consiglio?.urgente && ultimoAiuto < -4)) { ultimaChiave = s.consiglio.chiave; ultimoAiuto = 3; return di(s.consiglio.testo, TORRE, true); }
    if (ultimoAiuto > 0) return;
    if (daRipetere) { daRipetere = false; ultimoAiuto = leggere(passo.voce); return di(passo.voce, passo.chi); }
    const mio = passo.aiuto?.();
    if (mio) { di(mio); ultimoAiuto = 9; return; }
    if (passo.racconto && !raccontato && s.avanti > 0.42 && s.consiglio?.chiave === "ok") { raccontato = true; ultimoAiuto = leggere(passo.racconto) + 4; return di(passo.racconto, passo.narra); }
    if (passo.naviga && s.consiglio) {                     // una frase, poi silenzio per lasciar fare
      const { chiave, testo } = s.consiglio;
      if (chiave !== ultimaChiave || ultimoAiuto < (s.consiglio.bene ? -9 : chiave !== "ok" ? -4 : s.finale ? -9 : -24)) { di(testo); ultimaChiave = chiave; ultimoAiuto = leggere(testo) + (chiave === "ok" ? 4 : 3); }
    }
  }

  function aggiorna(dt, c) {
    if (s.finita) return;
    s.tempo += dt;
    vola(dt, s.guida ? c : { sterzo: 0 });
    if (s.finita) return;
    regia(dt, { tenuto: s.guida ? c.tenuto : null });
  }
  // dopo uno schianto si torna all'ultimo momento buono
  function riprova() {
    const { finita, ...resto } = structuredClone(salvato.s);
    for (const chiave of Object.keys(s)) delete s[chiave];
    Object.assign(s, resto, { finita: false, calma: Math.max(40, resto.calma), tocco: null, rimbalzi: 0 });
    spinta = 0;
    passi = salvato.passi; base = salvato.base; n = salvato.n; passo = passi[n]; daQuanto = tenuto = 0; ultimaChiave = ""; premuto = raccontato = false;
    minimo = 0.5; ultimoAiuto = 2.6; s.guida = !passo.fermo; daRipetere = true;
    di("Tranquillo, ricominciamo da qui."); evento("passo", passo);
  }

  // partenze
  if (missione === "tutorial") Object.assign(s, { x: -900, y: 900, z: 16500, v: 95, manetta: 0.48, carrello: 0, carrelloVoluto: 0, aiuto: true });
  else if (missione === "facile") Object.assign(s, { x: 1500, y: ALTO, z: -2600, rotta: Math.PI, v: 95, manetta: 0.5, carrello: 0, carrelloVoluto: 0, aiuto: true });
  else Object.assign(s, { x: 0, z: 1230, v: 30, manetta: 0.3, flap: 0.6, flapVoluto: 0, terra: true });
  if (missione === "difficile") Object.assign(s, { vento: 1.6, turbolenza: 0.4 });
  if (s.terra) s.y = quota(s.x, s.z);
  return { s, aggiorna, premi, giro: lezioni[missione].filter(p => p.verso && p.naviga).map(p => p.verso), riprova, avvia: prossimo, get passo() { return passo; }, salta: z => { Object.assign(s, { x: 0, z, y: planata(z), rotta: 0, gamma: -DISCESA, v: 72, manetta: 0.42, carrello: 1, carrelloVoluto: 1, flap: 1, flapVoluto: 1 }); passi = discesa; n = -1; prossimo(); } };
}
