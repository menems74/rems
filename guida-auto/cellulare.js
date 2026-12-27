// Scelta "volante o cellulare". Col cellulare si crea un volante finto (inclinazione + bottoni a video):
// i giochi lo leggono come quello vero, quindi la logica di guida non cambia.
const gioco = document.body.dataset.gioco;                 // "citta", "corsa" o "volo"
const finto = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
const premuti = new Set();                                 // numeri dei bottoni tenuti col dito
let inclinazione = 0, frecce = 0;

const stile = document.createElement("style");
stile.textContent = `
  #scegliComando{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#14181ff7;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:16px}
  #scegliComando button{width:min(340px,90vw);padding:22px;border:4px solid transparent;border-radius:20px;background:#2a313c;color:#fff;font:800 22px system-ui,sans-serif;cursor:pointer}
  #scegliComando button.scelto{border-color:#f0b429}
  .tasto{position:fixed;z-index:60;display:none;align-items:center;justify-content:center;border:3px solid #fffc;border-radius:50%;background:#14181fb0;color:#fff;font:800 26px system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .tasto.giu{background:#f0b429;color:#14181f}
  #gira{position:fixed;inset:0;z-index:190;display:none;align-items:center;justify-content:center;background:#14181f;color:#fff;font:800 26px system-ui,sans-serif;text-align:center;padding:24px}
  @media (orientation:portrait){body.cellulare #gira{display:flex}}
  body.cellulare{overscroll-behavior:none}
  body.cellulare canvas{touch-action:none}
  body.cellulare #menu,body.cellulare #garage,body.cellulare #negozio{zoom:.68;touch-action:pan-y}
  body.cellulare #gara{transform:scale(.62);transform-origin:top left}
  body.cellulare #consegna{transform:translateX(-50%) scale(.62);transform-origin:top center}
  body.cellulare #mappetta{left:8px;top:96px;bottom:auto;width:27vh;height:27vh;border-width:2px}
  body.cellulare #cruscotto{right:auto;left:50%;bottom:6px;transform:translateX(-50%) scale(.7);transform-origin:bottom center;text-align:center}
`;
document.head.append(stile);

// ---------- i bottoni a video ----------
const tasti = [];
function tasto(n, testo, quando, posizione, lato = 56) {
  const t = document.createElement("div");
  t.className = "tasto";
  t.textContent = testo;
  t.dataset.tasto = n;
  t.style.cssText = `${posizione};width:${lato}px;height:${lato}px`;
  const lascia = () => { premuti.delete(n); t.classList.remove("giu"); };
  t.addEventListener("pointerdown", e => { e.preventDefault(); t.setPointerCapture(e.pointerId); premuti.add(n); t.classList.add("giu"); });
  for (const fine of ["pointerup", "pointercancel", "lostpointercapture"]) t.addEventListener(fine, lascia);
  t.addEventListener("contextmenu", e => e.preventDefault());
  document.body.append(t);
  tasti.push({ t, n, quando, lascia });
}
// guida: sterzo a sinistra, pedali a destra
tasto("sx", "◀", "guida", "left:14px;bottom:14px", 84);
tasto("dx", "▶", "guida", "left:112px;bottom:14px", 84);
if (gioco === "volo") {                                    // in aereo: muso su e giù a destra, motori accanto
  tasto(5, "▲", "guida", "right:14px;bottom:112px", 88); tasto(4, "▼", "guida", "right:14px;bottom:14px", 88);
  tasto(7, "+", "guida", "right:114px;bottom:104px", 70); tasto(6, "−", "guida", "right:114px;bottom:18px", 70);
  tasto(1, "🛞", "guida", "right:198px;bottom:76px", 56); tasto(2, "🪽", "guida", "right:198px;bottom:14px", 56);
  tasto(0, "📻", "guida", "left:14px;bottom:108px", 64); tasto(3, "🎥", "guida", "left:88px;bottom:112px", 48);
} else {
  tasto(7, "GAS", "guida", "right:14px;bottom:14px", 100);
  tasto(6, "STOP", "guida", "right:128px;bottom:14px", 80);
}
const extra = gioco === "volo" ? [] : gioco === "citta"
  ? [[0, "📯"], [10, "🗺️"], [11, "🛒"], [3, "🎥"], [4, "🦘"], [5, "🪽"], [9, "🏁"]]
  : [[0, "📯"], [1, "⚡"], [11, "⚙️"], [4, "➖"], [5, "➕"]];
extra.forEach(([n, testo], i) => tasto(n, testo, "guida", `right:${14 + (i % 3) * 54}px;bottom:${126 + Math.floor(i / 3) * 52}px`, 46));
// nelle schermate di scelta si tocca direttamente; serve solo il tasto per uscire dal negozio
tasto(1, "✖", "negozio", "right:12px;top:12px", 54);

const gira = document.createElement("div");
gira.id = "gira";
gira.textContent = "📱↻ Gira il telefono in orizzontale";
document.body.append(gira);

// ---------- inclinazione: quanto è ruotato il telefono, come un volante ----------
function inclina(e) {
  if (e.beta === null || e.gamma === null) return;
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
  const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b);           // la direzione "su" vista dal telefono
  const giro = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360;
  const destra = giro === 90 ? -y : giro === 270 ? y : giro === 180 ? -x : x;
  const gradi = Math.asin(Math.max(-1, Math.min(1, -destra))) * 180 / Math.PI;
  // 4 gradi di zona morta, sterzo tutto girato a 35 gradi
  inclinazione = Math.sign(gradi) * Math.min(1, Math.max(0, Math.abs(gradi) - 4) / 31);
}

// ---------- il volante finto ----------
const visibile = id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== "none"; };
function aggiorna() {
  const menu = visibile("tornaMenu") || visibile("negozio"), mappa = visibile("grandemappa");
  for (const { t, n, quando, lascia } of tasti) {
    const serve = mappa ? n === 10 : visibile("negozio") ? quando === "negozio" : !menu && quando === "guida";
    if (serve !== (t.style.display === "flex")) { t.style.display = serve ? "flex" : "none"; if (!serve) lascia(); }
  }
  const voluto = (premuti.has("dx") ? 1 : 0) - (premuti.has("sx") ? 1 : 0);
  frecce = voluto ? frecce + Math.sign(voluto - frecce) * Math.min(Math.abs(voluto - frecce), 0.08) : 0;   // le frecce girano gradualmente
  finto.axes[0] = menu ? 0 : voluto ? frecce : inclinazione;
  finto.buttons.forEach((b, n) => { b.pressed = premuti.has(n); b.value = b.pressed ? 1 : 0; });
  requestAnimationFrame(aggiorna);
}

async function usaCellulare() {
  // iPhone chiede il permesso per il sensore; Android no
  if (window.DeviceOrientationEvent?.requestPermission) await DeviceOrientationEvent.requestPermission().catch(() => {});
  addEventListener("deviceorientation", inclina);
  navigator.getGamepads = () => [finto];
  document.body.classList.add("cellulare");
  aggiorna();                                              // i bottoni partono subito, senza aspettare il telefono
  schermoIntero();
}

// schermo intero e orizzontale, dove si può. Su alcuni Android il blocco non risponde mai: non va aspettato.
async function schermoIntero() {
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation.lock("landscape");
  } catch { /* non tutti i telefoni lo permettono */ }
  dispatchEvent(new Event("resize"));
}

// ---------- la domanda in partenza ----------
const scelta = document.createElement("div");
scelta.id = "scegliComando";
scelta.innerHTML = `<h1>Come vuoi giocare?</h1><button id="colVolante" class="scelto">🎡 Gioca col volante</button><button id="colCellulare">📱 Gioca col cellulare</button><a href="./" style="color:#9cd1ff">⬅ Menu giochi</a>`;
document.body.append(scelta);
let aperta = true;
const chiudi = () => { aperta = false; scelta.remove(); };
document.getElementById("colVolante").onclick = chiudi;
document.getElementById("colCellulare").onclick = () => { chiudi(); usaCellulare(); };
// chi ha il volante conferma col tondo in basso, senza toccare il mouse
(function aspettaVolante() {
  if (!aperta) return;
  if ([...navigator.getGamepads()].some(g => g?.buttons[0]?.pressed)) return chiudi();
  requestAnimationFrame(aspettaVolante);
})();
