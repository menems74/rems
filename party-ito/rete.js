// La "rete" del gioco: stesse tre funzioni con Firebase (più telefoni) o in prova (stesso browser).
import { CONFIG_FIREBASE } from "./config.js";

// applica modifiche del tipo { "risposte.abc": valore } a un oggetto
function applica(dati, modifiche) {
  for (const [percorso, valore] of Object.entries(modifiche)) {
    const chiavi = percorso.split("."), ultima = chiavi.pop();
    let qui = dati;
    for (const k of chiavi) qui = qui[k] ??= {};
    qui[ultima] = valore;
  }
  return dati;
}

function reteDiProva() {
  const chiave = c => "partyito.stanza." + c;
  const leggi = c => JSON.parse(localStorage.getItem(chiave(c)) || "null");
  const ascoltatori = [];
  const avvisa = () => ascoltatori.forEach(f => f());
  addEventListener("storage", avvisa);
  const scrivi = (c, d) => { localStorage.setItem(chiave(c), JSON.stringify(d)); setTimeout(avvisa, 0); };
  return {
    prova: true,
    io: () => sessionStorage.io ||= Math.random().toString(36).slice(2, 10),
    leggi: async c => leggi(c),
    crea: async (c, d) => scrivi(c, d),
    aggiorna: async (c, m) => { const d = leggi(c); if (d) scrivi(c, applica(d, m)); },
    ascolta(c, funzione) { ascoltatori.push(() => funzione(leggi(c))); funzione(leggi(c)); }
  };
}

async function reteFirebase() {
  const base = "https://www.gstatic.com/firebasejs/10.12.5/";
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
  const app = initializeApp(CONFIG_FIREBASE);
  const accesso = auth.getAuth(app), db = fs.getFirestore(app);
  const { user } = await auth.signInAnonymously(accesso);          // nessun account, nessun dato personale
  const rif = c => fs.doc(db, "stanze", c);
  return {
    prova: false,
    io: () => user.uid,
    leggi: async c => (await fs.getDoc(rif(c))).data() ?? null,
    crea: (c, d) => fs.setDoc(rif(c), d),
    aggiorna: (c, m) => fs.updateDoc(rif(c), m),
    ascolta: (c, funzione) => fs.onSnapshot(rif(c), s => funzione(s.data() ?? null))
  };
}

export const apriRete = async () => CONFIG_FIREBASE ? reteFirebase() : reteDiProva();
