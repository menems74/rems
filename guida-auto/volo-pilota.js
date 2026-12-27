// Emergenza Volo: come vola l'aereo e che cosa dice la torre di controllo. Qui non c'è grafica: solo regole.
// Direzioni: rotta 0 = verso nord (-z), cresce girando a destra. La pista è centrata in 0,0 e si atterra arrivando da sud.
export const PISTA = { mezza: 30, inizio: 1300, fine: -1300, mira: 950 };
export const DISCESA = 3.2 * Math.PI / 180;
const G = Math.PI / 180, stringi = (v, a, b) => Math.min(b, Math.max(a, v));
const gira = a => Math.atan2(Math.sin(a), Math.cos(a));
export const planata = z => Math.max(0, (z - PISTA.mira) * Math.tan(DISCESA));      // l'altezza giusta in finale, metro per metro
export const inPista = (x, z) => Math.abs(x) < PISTA.mezza && z < PISTA.inizio && z > PISTA.fine;
const kmh = v => Math.round(v * 3.6);

export const MISSIONI = [
  { id: "sereno", icona: "☀️", nome: "Il pilota è svenuto!", nota: "Sei già in volo: impari tutto dalla radio", livello: "Facile" },
  { id: "decollo", icona: "🛫", nome: "Panico al decollo", nota: "Il pilota sviene in piena rincorsa", livello: "Media" },
  { id: "temporale", icona: "⛈️", nome: "Dentro il temporale", nota: "Vento, fulmini e un motore che si spegne", livello: "Difficile" }];

// come si chiamano i comandi, secondo quello che si ha in mano
export const COMANDI = {
  volante: { gira: "il volante", su: "la leva destra dietro al volante", giu: "la leva sinistra dietro al volante", piu: "il pedale del gas", meno: "il pedale del freno", carrello: "il tondo a destra", flap: "il tondo a sinistra", ok: "il tondo in basso" },
  cellulare: { gira: "il telefono", su: "la freccia in su", giu: "la freccia in giù", piu: "il bottone più motore", meno: "il bottone meno motore", carrello: "il bottone carrello", flap: "il bottone flap", ok: "il bottone della radio" },
  tastiera: { gira: "con le frecce della tastiera", su: "la freccia in su", giu: "la freccia in giù", piu: "il tasto W", meno: "il tasto S", carrello: "il tasto G", flap: "il tasto F", ok: "Invio" }
};

export function creaVolo({ missione, nome, comandi: k, quota, acqua, evento }) {
  const s = {
    x: 0, y: 0, z: 0, rotta: 0, gamma: 0, rollio: 0, muso: 0, v: 95, manetta: 0.5, freno: 0,
    carrello: 1, carrelloVoluto: 1, flap: 0, flapVoluto: 0, terra: false, motoreRotto: false, vento: 0, turbolenza: 0,
    guida: false, tempo: 0, calma: 100, anelli: 0, anelliTotali: 0, rimbalzi: 0, tocco: null, stallo: false, finita: false, sale: 0
  };
  let spinta = 0, fase = 0;                                // velocità con cui cambia la salita; fase della turbolenza

  // ---------- la fisica: da gioco, ma con le regole vere (piano = si cade, muso su = si rallenta) ----------
  function vola(dt, c) {
    const suolo = quota(s.x, s.z), alto = s.y - suolo, i = (c.su ? 1 : 0) - (c.giu ? 1 : 0);
    s.manetta = stringi(s.manetta + ((c.piu || 0) - (c.meno || 0)) * 0.42 * dt, 0, 1);
    s.freno = s.terra ? c.meno || 0 : 0;
    s.carrello += stringi(s.carrelloVoluto - s.carrello, -dt / 3, dt / 3);
    s.flap += stringi(s.flapVoluto - s.flap, -dt / 2.5, dt / 2.5);
    fase += dt;
    const scossa = s.turbolenza * (s.terra ? 0 : 1), onda = a => Math.sin(fase * 1.3 * a) * 0.6 + Math.sin(fase * 2.9 * a + a) * 0.4;

    if (s.terra) {
      const voluta = 165 * s.manetta * (s.motoreRotto ? 0.7 : 1), prato = !inPista(s.x, s.z);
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
    const voluta = 42 + 112 * s.manetta * (s.motoreRotto ? 0.82 : 1) - 9 * s.flap - 8 * s.carrello;
    s.v += stringi((voluta - s.v) * 0.1 - 4.2 * Math.sin(s.gamma), -6, 5) * dt;
    // virata: più è inclinato, più gira
    const piega = Math.sign(c.sterzo) * Math.pow(Math.abs(c.sterzo), 1.25) * 38 * G + scossa * onda(1) * 6 * G - (s.motoreRotto ? 7 * G : 0);
    s.rollio += (piega - s.rollio) * Math.min(1, dt * 1.9);
    s.rotta += 9.8 * Math.tan(s.rollio) / Math.max(45, s.v) * 2.5 * dt;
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
    if (s.finale && alto < 17 && s.manetta < 0.36) s.gamma = Math.min(s.gamma, -(0.55 + alto * 0.12) * G);   // coi motori al minimo si posa, non resta a galleggiare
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
    const anelli = s.anelliTotali ? Math.round(20 * s.anelli / s.anelliTotali) : 20, calma = Math.round(s.calma / 5);
    const punti = Math.max(0, dolce) + centro + anelli + calma;
    evento("fine", { esito: esito === "ammaraggio" ? esito : t.pista ? "pista" : "prato", punti, stelle: punti >= 84 && t.pista ? 3 : punti >= 60 ? 2 : 1, voci: { dolce: Math.max(0, dolce), centro, anelli, calma }, colpo: t.colpo, rimbalzi: s.rimbalzi });
  }

  // ---------- la strada nel cielo: punti da raggiungere, poi la discesa verso la pista ----------
  let strada = [];                                         // punti {x, y, z, r}; l'ultimo tratto è sempre la finale
  const P1 = { x: 0, y: 340, z: 6900, r: 95 };
  const FINALE = [5700, 4900, 4200, 3600, 3050, 2550, 2100].map((z, i) => ({ x: 0, y: planata(z), z, r: 62 - i * 3, finale: true }));
  function traccia() {                                     // da dove siamo a P1, girando largo se serve
    const vicini = s.z - P1.z > Math.abs(s.x) * 0.8 + 600 && Math.abs(gira(s.rotta)) < 1.2;
    if (vicini) {
      const quanti = Math.floor((s.z - P1.z) / 1500), da = { x: s.x, y: s.y, z: s.z };
      strada = [P1];
      for (let i = quanti; i > 0; i--) { const t = i / (quanti + 1), q = t * t * (3 - 2 * t); strada.splice(strada.length - (quanti - i) - 1, 0, { x: da.x * (1 - q), y: da.y + (P1.y - da.y) * t, z: da.z + (P1.z - da.z) * t, r: 95 }); }
      strada.sort((a, b) => b.z - a.z);
    }
    else {
      const l = Math.abs(s.x) > 300 ? Math.sign(s.x) : 1, W = 2100, nord = Math.abs(gira(s.rotta)) < 1.6, zz = s.z, y = 380;
      strada = [];
      if (nord) strada.push({ x: s.x + (l * W - s.x) * 0.5, y, z: zz - 1100, r: 95 }, { x: l * W, y, z: zz - 300, r: 95 });
      const giu = Math.max(6000, zz + 1200), quanti = Math.max(1, Math.round((giu - zz) / 2400));
      for (let t = 1; t <= quanti; t++) strada.push({ x: l * W, y, z: zz - 300 + (giu - zz + 300) * t / quanti, r: 95 });
      strada.push({ x: l * W * 0.5, y: 370, z: giu + 1100, r: 95 }, { ...P1, z: Math.max(P1.z - 200, giu - 100) });
    }
    strada.push(...FINALE.map(p => ({ ...p })));
    s.anelliTotali += strada.length;
    evento("strada", strada);
  }
  function bersaglio() {
    const p = strada[0];
    if (!p) return s.finale ? { x: 0, y: planata(s.z - 700), z: Math.max(PISTA.mira - 300, s.z - 900) } : null;
    if (!p.finale) return p;
    const z = Math.max(p.z, s.z - 1100);                   // in finale si insegue la linea della pista, non il singolo anello
    return { x: 0, y: planata(z), z };
  }
  function avanza() {
    const p = strada[0];
    if (!p) return;
    const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), davanti = dx * Math.sin(s.rotta) - dz * Math.cos(s.rotta);
    if ((d < p.r * 1.25 && davanti < 25) || (davanti < 0 && d < (p.finale ? 900 : 700))) {
      const preso = Math.hypot(d, p.y - s.y) < p.r * 1.25;
      if (preso) s.anelli++;
      strada.shift();
      evento("anello", { p, preso });
    }
  }
  // che cosa dire adesso a chi guida: verso = freccia da mostrare, testo = frase della torre
  function consiglio() {
    const p = bersaglio(), minima = 61 - 11 * s.flap, massima = s.finale ? 84 : 104;
    if (s.stallo) return { x: 0, y: 0, m: 1, chiave: "stallo", urgente: true, testo: "Attento, siamo troppo lenti! Dai motore!" };
    if (s.y - quota(s.x, s.z) < 90 && !s.finale && s.gamma < 0.5 * G && !s.basso) return { x: 0, y: 1, m: 0, chiave: "terreno", urgente: true, testo: "Il terreno è vicino! Su il muso!" };
    if (!p) return null;
    const dx = p.x - s.x, dz = p.z - s.z, d = Math.max(1, Math.hypot(dx, dz)), e = gira(Math.atan2(dx, -dz) - s.rotta) / G - (s.vento ? Math.atan(s.vento / s.v) / G : 0), r = s.rollio / G;
    const giusta = Math.atan2(p.y - s.y, d) / G, dg = stringi(giusta, -7, 7) - s.gamma / G, stretto = s.finale ? 2.4 : 7 + 16 * stringi(1 - d / 800, 0, 1);
    const y = dg > (s.finale ? 1 : 1.5) ? 1 : dg < (s.finale ? -1 : -1.5) ? -1 : 0;
    const x = Math.abs(e) > stretto ? Math.sign(e) : 0, m = s.v < minima + 9 ? 1 : s.v > massima ? -1 : 0;
    const poco = Math.abs(e) < 12 ? "un pochino " : "";
    if (m > 0) return { x, y, m, chiave: "lento", testo: "Stai rallentando troppo: dai un po' di motore." };
    if (x && Math.abs(e) > 20) return Math.sign(r) === x && Math.abs(r) > 9 ? { x, y, m, chiave: "gira+" + x, testo: "Così, continua a girare." } : { x, y, m, chiave: "gira" + x, testo: `Gira ${x > 0 ? "a destra" : "a sinistra"}.` };
    if (y && Math.abs(dg) > (s.finale ? 1.8 : 3)) return { x, y, m, chiave: "muso" + y, testo: y > 0 ? (s.finale ? "Sei un po' basso: alza il muso." : "Dobbiamo salire: alza il muso.") : (s.finale ? "Sei un po' alto: abbassa il muso." : "Scendiamo: abbassa il muso.") };
    if (m < 0) return { x, y, m, chiave: "veloce", testo: "Siamo troppo veloci: togli motore." };
    if (x) return { x, y, m, chiave: "poco" + x, testo: `Gira ${poco}${x > 0 ? "a destra" : "a sinistra"}.` };
    if (y) return { x, y, m, chiave: "musino" + y, testo: y > 0 ? "Muso un pochino su." : "Muso un pochino giù." };
    return { x: 0, y: 0, m: 0, chiave: "ok", testo: ["Perfetto, tieni così.", "Bravo, sei proprio in linea.", "Stai andando benissimo."][Math.floor(s.tempo / 7) % 3] };
  }

  // ---------- le lezioni ----------
  const gradi = () => s.rollio / G;
  const TORRE = "Sara, torre di controllo", MARCO = "Marco, assistente di volo";
  const metri = m => Math.round(m / 10) * 10;
  let base = 0;                                            // un valore da ricordare all'inizio di un passo
  const risposta = [
    { chi: TORRE, voce: `Qui torre di controllo, ti sento! Mi chiamo Sara. Se mi senti anche tu, premi ${k.ok}.`, breve: "Rispondi alla radio", luce: "ok", attesa: 1.2, inizio: () => { s.risposto = false; }, fatto: c => s.risposto ||= c.ok, fermo: true, aiuto: () => `Mi senti? Premi ${k.ok}.` }];
  const carrelloGiu = { voce: `Adesso le ruote: premi ${k.carrello} e fai scendere il carrello.`, breve: "Carrello giù", luce: "carrello", fatto: () => s.carrelloVoluto === 1 && s.carrello > 0.98, aiuto: () => s.carrelloVoluto ? null : `Il carrello è ancora su: premi ${k.carrello}.`, naviga: true, muto: true };
  const flapGiu = { voce: `Ottimo, tre luci verdi! Ora premi ${k.flap}: apriamo i flap, così voliamo piano senza cadere.`, breve: "Apri i flap", luce: "flap", fatto: () => s.flapVoluto === 1 && s.flap > 0.9, aiuto: () => s.flapVoluto ? null : `Premi ${k.flap} per aprire i flap.`, naviga: true, muto: true };
  const rallenta = { voce: `Bene. Per atterrare bisogna andare piano: tieni premuto ${k.meno} finché leggi trecento chilometri orari.`, breve: "Rallenta a 300 km/h", luce: "meno", fatto: () => s.v < 86, avanti: () => stringi((112 - s.v) / 26, 0, 1), aiuto: () => s.manetta > 0.42 ? "Togli ancora motore." : "Bene, ora aspetta che rallenti.", naviga: true, muto: true };
  const arrivo = [
    { voce: "Ora ti guido io fino alla pista. Segui gli anelli verdi: io ti dico da che parte andare.", breve: "Segui gli anelli", inizio: traccia, naviga: true, fatto: () => !strada.some(p => !p.finale), salva: true },
    rallenta, carrelloGiu, flapGiu,
    { voce: "Guarda in fondo: quella è la pista! Tieni la freccia al centro e scendi piano con me.", breve: "Scendi verso la pista", inizio: () => { s.finale = true; }, naviga: true, finale: true, fatto: () => s.y - quota(s.x, s.z) < 17 && s.z < 1900, salva: true, avanti: () => stringi(1 - (s.z - 1200) / 4200, 0, 1) },
    { voce: `Ci siamo! Motori al minimo con ${k.meno}, e alza piano piano il muso!`, breve: "Motori al minimo e muso su", luce: "meno su", finale: true, subito: true, fatto: () => s.terra },
    { voce: `Ruote a terra! Frena! Tieni premuto ${k.meno} e resta al centro!`, breve: "Frena e resta al centro", luce: "meno", subito: true, frenata: true, fatto: () => s.v < 0.6, avanti: () => stringi(1 - s.v / 70, 0, 1), aiuto: () => Math.abs(s.x) > 14 && s.v > 10 ? (s.x > 0 ? "Un po' a sinistra, torna al centro." : "Un po' a destra, torna al centro.") : s.freno < 0.3 ? "Frena, frena!" : null },
    { chiudi: true }];
  const fermati = [{ voce: `Siamo già a terra! Va bene lo stesso: frena, tieni premuto ${k.meno}!`, breve: "Frena!", luce: "meno", subito: true, frenata: true, inizio: () => { s.finale = false; strada = []; evento("strada", strada); }, fatto: () => s.v < 0.6, avanti: () => stringi(1 - s.v / 90, 0, 1), aiuto: () => s.freno < 0.3 ? "Frena, frena!" : null }, { chiudi: true }];
  const riattacca = [
    { voce: `Così non va, ma niente paura: riproviamo. Motore al massimo con ${k.piu} e su il muso!`, breve: "Riattacca: motore e muso su", luce: "piu su", subito: true, inizio: () => { s.finale = false; strada = []; evento("strada", strada); s.basso = true; }, fatto: () => s.manetta > 0.75 && s.y - quota(s.x, s.z) > 160, aiuto: () => s.manetta < 0.75 ? "Dai motore, tutto!" : "Su il muso, saliamo!" },
    { ...arrivo[0], voce: "Bravissimo. Facciamo un bel giro largo e torniamo alla pista: segui gli anelli.", inizio: () => { s.basso = false; traccia(); } }, ...arrivo.slice(1)];

  const lezioni = {
    sereno: [
      { chi: MARCO, voce: `Aiuto! Il comandante Rossi è svenuto! ${nome}, presto, siediti tu ai comandi!`, breve: "Il pilota è svenuto!", fermo: true, durata: 6 },
      ...risposta,
      { voce: `Bravissimo ${nome}. Del comandante si occupa un medico che è a bordo. Tu respira: l'aereo vola da solo, e ti insegno io.`, breve: "Ascolta la torre", durata: 7.5, fermo: true },
      { voce: `Prima lezione. Gira ${k.gira} a destra, piano piano.`, breve: "Gira a destra", luce: "destra", fatto: () => gradi() > 11, tieni: 1.6, aiuto: () => gradi() < 4 ? `Gira ${k.gira} a destra.` : "Ancora un po' di più.", salva: true },
      { voce: "Perfetto, senti come si inclina? Adesso raddrizza.", breve: "Torna dritto", luce: "dritto", fatto: () => Math.abs(gradi()) < 4, tieni: 1.2 },
      { voce: "Ora dall'altra parte: a sinistra.", breve: "Gira a sinistra", luce: "sinistra", fatto: () => gradi() < -11, tieni: 1.6, aiuto: () => "Gira a sinistra, piano." },
      { voce: "Bravo! Raddrizza di nuovo.", breve: "Torna dritto", luce: "dritto", fatto: () => Math.abs(gradi()) < 4, tieni: 1.2 },
      { voce: `Adesso saliamo. Tieni premuta ${k.su}: il muso si alza.`, breve: "Sali di 60 metri", luce: "su", inizio: () => base = s.y, fatto: () => s.y > base + 60, avanti: () => stringi((s.y - base) / 60, 0, 1), aiuto: () => s.gamma < 2 * G ? `Tieni premuta ${k.su}.` : "Così, stiamo salendo." },
      { voce: `Ottimo! Ora scendiamo: tieni premuta ${k.giu} finché il muso va sotto la linea, poi lascia.`, breve: "Scendi di 100 metri", luce: "giu", inizio: () => base = s.y, fatto: () => s.y < base - 100, avanti: () => stringi((base - s.y) / 100, 0, 1), aiuto: () => s.gamma > -2 * G ? `Tieni premuta ${k.giu}.` : "Bene, stiamo scendendo." },
      { voce: `Basta così. Con ${k.su} riporta il muso sulla linea dell'orizzonte.`, breve: "Muso sull'orizzonte", luce: "su", fatto: () => Math.abs(s.gamma) < 1.3 * G, tieni: 1.5, aiuto: () => s.gamma < 0 ? "Su ancora un pochino." : "Troppo: giù un pochino." },
      { voce: `Ultima lezione: i motori. Premi ${k.piu} per accelerare: senti come spingono?`, breve: "Accelera", luce: "piu", inizio: () => base = s.manetta, fatto: () => s.manetta > 0.78, avanti: () => stringi((s.manetta - 0.45) / 0.33, 0, 1), aiuto: () => `Premi ${k.piu}.` },
      { voce: `Bravo! E con ${k.meno} si rallenta. Riporta i motori a metà.`, breve: "Motori a metà", luce: "meno", fatto: () => s.manetta < 0.5, aiuto: () => `Premi ${k.meno}.` },
      ...arrivo],
    decollo: [
      { chi: MARCO, voce: `Il comandante è svenuto, e stiamo già correndo in pista! ${nome}, aiuto!`, breve: "Il pilota è svenuto!", fermo: true, durata: 3.6 },
      { voce: `Qui torre di controllo! Troppo tardi per frenare: dobbiamo decollare. Motore al massimo con ${k.piu}!`, breve: "Motore al massimo!", luce: "piu", subito: true, salva: true, fatto: () => s.manetta > 0.9, avanti: () => s.manetta, aiuto: () => "Motore, motore! Tutto!" },
      { voce: "Forza! Tieni l'aereo al centro della pista.", breve: "Resta al centro", luce: "dritto", subito: true, fatto: () => s.v > 68 || !s.terra, avanti: () => stringi(s.v / 68, 0, 1), aiuto: () => Math.abs(s.x) > 9 ? (s.x > 0 ? "Un po' a sinistra!" : "Un po' a destra!") : null },
      { voce: `Adesso! Tieni premuta ${k.su}!`, breve: "Decolla: muso su!", luce: "su", subito: true, inizio: () => { s.basso = true; }, fatto: () => s.y - quota(s.x, s.z) > 30, aiuto: () => `Su! Tieni premuta ${k.su}!` },
      { voce: `Siamo in volo, sei stato grande! Io sono Sara. Ora premi ${k.carrello} e ritira le ruote.`, breve: "Ritira il carrello", luce: "carrello", fatto: () => s.carrelloVoluto === 0, aiuto: () => `Premi ${k.carrello}.` },
      { voce: "Continua a salire fino a trecento metri.", breve: "Sali a 300 metri", luce: "su", salva: true, fatto: () => s.y > 300, avanti: () => stringi(s.y / 300, 0, 1), aiuto: () => s.gamma < 3 * G ? "Alza ancora il muso." : "Così, continua." },
      { voce: `Bene. Muso sulla linea dell'orizzonte, e con ${k.meno} porta i motori a metà.`, breve: "Muso dritto, motori a metà", luce: "giu meno", inizio: () => { s.basso = false; }, fatto: () => Math.abs(s.gamma) < 1.5 * G && s.manetta < 0.55, aiuto: () => s.manetta >= 0.55 ? "Togli un po' di motore." : s.gamma > 0 ? "Giù un pochino il muso." : "Su un pochino il muso." },
      { voce: "Il comandante respira bene, c'è un medico con lui. Noi facciamo il giro e torniamo alla pista.", breve: "Ascolta la torre", durata: 4.5 },
      ...arrivo],
    temporale: [
      { chi: MARCO, voce: `Il comandante è svenuto, e fuori c'è il temporale! ${nome}, vieni tu!`, breve: "Il pilota è svenuto!", fermo: true, durata: 5 },
      ...risposta,
      { voce: `Ciao ${nome}, balla un po' ma l'aereo è robusto. Prendi i comandi e tienilo dritto.`, breve: "Tieni l'aereo dritto", luce: "dritto", fatto: () => Math.abs(gradi()) < 9, tieni: 5, aiuto: () => Math.abs(gradi()) < 9 ? "Bene così." : gradi() > 0 ? "Raddrizza a sinistra." : "Raddrizza a destra.", salva: true },
      { voce: "Un fulmine! Il motore sinistro si è spento. Calma: con uno si vola lo stesso. L'aereo tira a sinistra: tieni girato un pochino a destra.", breve: "Tieni un pochino a destra", luce: "destra", inizio: () => { s.motoreRotto = true; evento("fulmine", { vicino: true }); }, fatto: () => Math.abs(gradi()) < 6, tieni: 3.5, aiuto: () => gradi() < -5 ? "Ancora un pochino a destra." : gradi() > 5 ? "Troppo, torna un pochino." : null },
      { voce: `Bravissimo. Dai un po' più di motore con ${k.piu}: quello buono deve lavorare per due.`, breve: "Un po' più di motore", luce: "piu", fatto: () => s.manetta > 0.62, aiuto: () => `Premi ${k.piu}.` },
      ...arrivo.map(p => p === carrelloGiu ? { ...carrelloGiu, voce: `Le ruote sono bloccate dal ghiaccio! Tieni premuto ${k.carrello} per quattro secondi: le sblocchiamo a mano.`, breve: "Tieni premuto: sblocca il carrello", inizio: () => { base = 0; s.bloccato = true; },
        fatto: (c, dt) => { if (s.bloccato) { base = c.tieniCarrello ? base + dt : Math.max(0, base - dt); if (base > 3.6) { s.bloccato = false; s.carrelloVoluto = 1; evento("carrello", { giu: true }); } } return !s.bloccato && s.carrello > 0.98; }, avanti: () => s.bloccato ? base / 3.6 : 1, aiuto: () => s.bloccato ? `Tieni premuto ${k.carrello}, senza lasciare.` : null } : p)]
  };

  // ---------- regia: un passo alla volta ----------
  let passi = lezioni[missione], n = -1, passo = null, daQuanto = 0, tenuto = 0, ultimoAiuto = 0, ultimaChiave = "", salvato = null, minimo = 0, dettoAlto = [];
  const di = (testo, chi = TORRE, urgente = false) => evento("radio", { chi, testo, urgente });
  const leggere = t => t.length / 14.5 + 0.8;              // secondi per dire una frase
  function prossimo() {
    passo = passi[++n];
    daQuanto = tenuto = 0; ultimaChiave = "";
    if (passo.chiudi) return chiudi("pista");
    passo.inizio?.();
    if (passo.salva || !salvato) salvato = { s: structuredClone(s), n, passi, strada: structuredClone(strada), base };
    minimo = passo.attesa ?? passo.subito ? passo.attesa ?? 0.5 : leggere(passo.voce) * 0.8;
    ultimoAiuto = leggere(passo.voce);
    s.guida = !passo.fermo;
    di(passo.voce, passo.chi, passo.subito);
    evento("passo", passo);
  }
  function salta(altri) { passi = altri; n = -1; prossimo(); }
  function regia(dt, c) {
    daQuanto += dt; ultimoAiuto -= dt;
    const ok = passo.fatto ? passo.fatto(c, dt) : daQuanto > passo.durata;
    tenuto = ok ? tenuto + dt : 0;
    s.avanti = passo.avanti ? passo.avanti() : passo.tieni ? Math.min(1, tenuto / passo.tieni) : null;
    if (ok && tenuto >= (passo.tieni ?? 0) && daQuanto > minimo) { evento("bravo"); return prossimo(); }
    const alto = s.y - quota(s.x, s.z);
    // in finale: se si arriva lunghi o fuori linea si riprova, come i piloti veri
    if (s.finale && !s.terra && ((s.z < 250 && alto > 12) || s.z < -350 || (s.z < 2600 && Math.abs(s.x) > 260))) return salta(riattacca);
    if (s.terra && s.tocco && !passo.finale && !passo.frenata) return salta(fermati);         // atterrati prima del previsto, magari in un prato
    s.consiglio = s.terra || passo.luce === "meno su" ? null : consiglio();
    if (s.finale && passo.finale) for (const q of [200, 100, 50]) if (alto < q && !dettoAlto.includes(q)) { dettoAlto.push(q); if (ultimoAiuto < 1.5) { di(q + " metri."); ultimoAiuto = 1.6; } }
    if (s.consiglio?.urgente && ultimaChiave !== s.consiglio.chiave || (s.consiglio?.urgente && ultimoAiuto < -4)) { ultimaChiave = s.consiglio.chiave; ultimoAiuto = 3; return di(s.consiglio.testo, TORRE, true); }
    if (ultimoAiuto > 0) return;
    const mio = passo.aiuto?.();
    if (mio) { di(mio); ultimoAiuto = 6.5; return; }
    if (passo.naviga && !passo.muto && s.consiglio) {
      const { chiave, testo } = s.consiglio;
      if (chiave !== ultimaChiave || ultimoAiuto < (chiave === "ok" ? -9 : -4)) { di(testo); ultimaChiave = chiave; ultimoAiuto = chiave === "ok" ? 5 : 2.8; }
    }
  }

  const premuti = {};
  function aggiorna(dt, c) {
    if (s.finita) return;
    s.tempo += dt;
    const colpo = t => { const ora = !!c[t], si = ora && !premuti[t]; premuti[t] = ora; return si; };
    const ok = colpo("ok"), carrello = colpo("carrello"), flap = colpo("flap");
    if (s.guida && carrello && !s.terra) { if (s.bloccato) evento("bloccato"); else { s.carrelloVoluto = 1 - s.carrelloVoluto; evento("carrello", { giu: !!s.carrelloVoluto }); } }
    if (s.guida && flap && !s.terra) { s.flapVoluto = 1 - s.flapVoluto; evento("flap", { giu: !!s.flapVoluto }); }
    vola(dt, s.guida ? c : { sterzo: 0 });
    if (s.finita) return;
    avanza();
    regia(dt, { ok: ok || c.ok, tieniCarrello: s.guida && c.carrello });
  }
  // dopo uno schianto si torna all'ultimo momento buono
  function riprova() {
    const { finita, ...resto } = structuredClone(salvato.s);
    for (const chiave of Object.keys(s)) delete s[chiave];
    Object.assign(s, resto, { finita: false, calma: Math.max(40, resto.calma), tocco: null, rimbalzi: 0 });
    spinta = 0; dettoAlto = [];
    passi = salvato.passi; strada = structuredClone(salvato.strada); base = salvato.base; n = salvato.n - 1;
    evento("strada", strada);
    const rimetti = passi[n + 1].inizio;                   // la strada è già tracciata: non va rifatta
    n++; passo = passi[n]; daQuanto = tenuto = 0; ultimaChiave = "";
    if (passo.finale) rimetti?.();
    minimo = 0.5; ultimoAiuto = 4; s.guida = !passo.fermo;
    di("Tranquillo, ricominciamo da qui. " + passo.voce); evento("passo", passo);
  }

  // partenze
  if (missione === "sereno") Object.assign(s, { x: -900, y: 760, z: 16500, v: 95, manetta: 0.48, carrello: 0, carrelloVoluto: 0, aiuto: true });
  if (missione === "decollo") Object.assign(s, { x: 0, z: 1230, v: 30, manetta: 0.3, flap: 0.6, flapVoluto: 0, terra: true, vento: 0 });
  if (missione === "temporale") Object.assign(s, { x: -1200, y: 600, z: 13000, v: 95, manetta: 0.5, carrello: 0, carrelloVoluto: 0, vento: 2.2, turbolenza: 1 });
  if (s.terra) s.y = quota(s.x, s.z);
  return { s, aggiorna, riprova, avvia: prossimo, get passo() { return passo; }, get strada() { return strada; }, kmh, metri, salta: z => { Object.assign(s, { x: 0, z, y: planata(z), rotta: 0, gamma: -DISCESA, v: 72, manetta: 0.42, carrello: 1, carrelloVoluto: 1, flap: 1, flapVoluto: 1 }); strada = FINALE.filter(p => p.z < z).map(p => ({ ...p })); evento("strada", strada); passi = arrivo; n = 3; prossimo(); } };
}
