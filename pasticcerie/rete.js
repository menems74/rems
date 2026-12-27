// Il database condiviso di 4 Pasticcerie (Firebase, progetto "rems-famiglia").
// Questi valori non sono segreti: i dati li proteggono le regole in firestore-famiglia.rules
// e il codice della famiglia, che non sta nel codice dell'app ma solo nel link d'invito.
const CONFIG = {
  apiKey: "AIzaSyD4GxYHi5q1Q0gxuyARTwzUKkf_vSzExTw", authDomain: "rems-famiglia.firebaseapp.com", projectId: "rems-famiglia",
  storageBucket: "rems-famiglia.firebasestorage.app", messagingSenderId: "117798092687", appId: "1:117798092687:web:f5577931bce2338ef455fa"
};
const SDK = "https://www.gstatic.com/firebasejs/10.12.5/";

// quando(elenco) viene richiamata a ogni cambiamento, anche fatto da un altro telefono
export async function collega(codice, quando, problema) {
  const [{ initializeApp }, au, fs] = await Promise.all(["app", "auth", "firestore"].map(n => import(`${SDK}firebase-${n}.js`)));
  const app = initializeApp(CONFIG), accesso = au.getAuth(app);
  // copia sul telefono: senza rete si legge e si vota lo stesso, poi si allinea da solo
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  await accesso.authStateReady();
  if (!accesso.currentUser) await au.signInAnonymously(accesso);
  const raccolta = fs.collection(db, "famiglie", codice, "pasticcerie"), rif = id => fs.doc(raccolta, id);
  fs.onSnapshot(raccolta, { includeMetadataChanges: true }, s => quando(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata.fromCache), problema);
  return {
    crea: (id, dati) => fs.setDoc(rif(id), { ...dati, creata: Date.now() }),
    vota: (id, giurato, voto) => fs.updateDoc(rif(id), new fs.FieldPath("voti", giurato), voto),   // solo il proprio voto: due telefoni insieme non si pestano i piedi
    elimina: id => fs.deleteDoc(rif(id))
  };
}
