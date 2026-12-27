// "Abbandona gioco" durante la partita: due tocchi (o due volte il tasto casetta del volante) per non uscire per sbaglio
const bottone = document.createElement("button");
bottone.id = "abbandona";
bottone.style.cssText = "position:fixed;top:70px;right:12px;z-index:30;padding:10px 16px;border:2px solid #fff;border-radius:14px;background:#14181fdd;color:#fff;font:800 16px system-ui,sans-serif;cursor:pointer;display:none";
document.body.append(bottone);
const scritta = "✖ Abbandona gioco";
bottone.textContent = scritta;
let armato = 0, casettaPrima = false;
function premi() {
  if (Date.now() - armato < 3000) return location.href = "./";
  armato = Date.now();
  bottone.textContent = "Sicuro? Premi ancora";
  bottone.style.background = "#d92b2b";
  setTimeout(() => { bottone.textContent = scritta; bottone.style.background = "#14181fdd"; }, 3000);
}
bottone.addEventListener("click", () => { premi(); bottone.blur(); });
// si vede solo mentre si gioca: nelle schermate iniziali e finali c'è già "Menu giochi"
function controlla() {
  const gioca = document.getElementById("tornaMenu")?.style.display === "none";
  bottone.style.display = gioca ? "block" : "none";
  const casetta = [...navigator.getGamepads()].some(g => g?.buttons[16]?.pressed);
  if (gioca && casetta && !casettaPrima) premi();
  casettaPrima = casetta;
  requestAnimationFrame(controlla);
}
controlla();
