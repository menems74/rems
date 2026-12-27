// I disegni di 4 Pasticcerie: un dolce per ogni giurato, un'icona per ogni voto, la torta del punteggio.
const DOLCI = {
  // Chiara: cupcake
  cupcake: `<path d="M24 56h52l-7 34q-1 4-5 4H36q-4 0-5-4Z" fill="#7c5cf0"/><path d="M35 58l4 34M50 58v34M65 58l-4 34" stroke="#5a3dcc" stroke-width="4" stroke-linecap="round"/>
    <path d="M18 57q-3-14 12-16 0-15 15-15 3-10 13-6 9 3 6 12 11 1 10 11 12 2 8 14Z" fill="#ff8fb1"/><path d="M30 47q8 5 18 2M44 33q8 4 16 0" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="53" cy="15" r="8" fill="#e0123f"/><circle cx="50" cy="12" r="2.4" fill="#fff"/>`,
  // Rems: cannolo
  cannolo: `<g transform="rotate(-32 50 50)"><rect x="-6" y="35" width="112" height="30" rx="14" fill="#fff6e3"/><path d="M8 34q0-5 6-5h72q6 0 6 5v32q0 5-6 5H14q-6 0-6-5Z" fill="#e09a42"/><path d="M8 58h84v8q0 5-6 5H14q-6 0-6-5Z" fill="#b9691d"/><path d="M34 29q20 16 12 42h16q8-28-14-42Z" fill="#c77a28"/><path d="M18 35h44" stroke="#ffd9a3" stroke-width="4" stroke-linecap="round"/><path d="M20 47h.1M28 57h.1M74 44h.1M82 55h.1M70 60h.1" stroke="#9a5514" stroke-width="5" stroke-linecap="round"/>
    <g fill="#7cb342"><circle cx="-1" cy="44" r="3.6"/><circle cx="1" cy="56" r="3.2"/><circle cx="100" cy="45" r="3.2"/><circle cx="101" cy="56" r="3.6"/></g></g>`,
  // Eleonora: macaron
  macaron: `<path d="M12 44q0-26 38-26t38 26q0 5-6 5H18q-6 0-6-5Z" fill="#8fd694"/><path d="M12 47q5 6 10 1t10 1 9 0 9 0 9 0 9 0 10-1 10-1v5H12Z" fill="#6fbd77"/><rect x="15" y="51" width="70" height="12" rx="6" fill="#fff3dc"/><path d="M12 63h76v3q-5 5-10 1t-10 0-9 0-9 0-9 0-9 0-10 0-10-1Z" fill="#6fbd77"/><path d="M12 68h76q0 18-38 18T12 68Z" fill="#8fd694"/><path d="M26 31q8-6 20-6" stroke="#fff" stroke-opacity=".8" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  // Nicolò: ciambella
  ciambella: `<circle cx="50" cy="52" r="40" fill="#d5862f"/><path d="M50 14c22 0 37 16 37 35 0 9-7 7-10 13s-9 5-13 8-9 9-15 8-8-7-14-9-9-1-13-7-9-6-9-14c0-19 15-34 37-34Z" fill="#ff5c8a"/><circle cx="50" cy="50" r="13" fill="#a35a14"/><circle cx="50" cy="52" r="11" fill="#24110d"/><path d="M24 40q6-13 18-16" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round" fill="none"/>
    <g stroke-width="5" stroke-linecap="round"><path d="M60 24l5 3M29 56l-3 5" stroke="#ffd23f"/><path d="M74 40l1 6M45 70l6 1" stroke="#7de0ff"/><path d="M68 58l5-3M34 33l-4 3" stroke="#fff"/></g>`,
  // il quinto giurato: bignè
  bigne: `<path d="M12 62q0-34 38-34t38 34q0 26-38 26T12 62Z" fill="#e2a04a"/><path d="M12 62h76q-2 9-10 8t-12 3-12 0-12 1-12-2-10 0-8-10Z" fill="#fff3dc"/><path d="M15 50q4-26 35-26t35 26q-2 7-8 3t-9 5-10 1-8-3-9 5-9-4-9-2-8-5Z" fill="#5a2c17"/><path d="M30 38q7-7 17-7" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round" fill="none"/>`
};
const DI_CHI = { Chiara: "cupcake", Rems: "cannolo", Eleonora: "macaron", "Nicolò": "ciambella" };
export const dolce = giurato => `<svg class="dolce" viewBox="0 0 100 100" aria-hidden="true">${DOLCI[DI_CHI[giurato] ?? "bigne"]}</svg>`;

const ICONE = {
  dolci: `<path d="M6 25 37 9q5 6 5 16Z"/><path d="M6 29h36v3H6ZM6 36h36v5q0 2-2 2H8q-2 0-2-2Z"/><circle cx="29" cy="8" r="4"/>`,
  posto: `<path fill-rule="evenodd" d="M24 4c10 0 17 7 17 16 0 11-17 25-17 25S7 31 7 20C7 11 14 4 24 4Zm0 9a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z"/>`,
  servizio: `<path d="M22 12V9h-4V5h12v4h-4v3c10 1 16 9 16 19H6c0-10 6-18 16-19Z"/><rect x="3" y="35" width="42" height="7" rx="3.5"/>`,
  locale: `<path d="M22 3h4v9l14 15H8l14-15Z"/><path d="M18 31h12a6 6 0 0 1-12 0ZM8 41h32v4H8Z"/>`,
  tutto: `<path d="M13 5h22v5h8c0 9-4 14-10 16-1 3-4 5-6 6v5h7v6H14v-6h7v-5c-2-1-5-3-6-6C9 24 5 19 5 10h8Zm0 9H9c1 3 2 5 4 6Zm22 0v6c2-1 3-3 4-6Z"/>`,
  indietro: `<path d="M29 9 14 24l15 15" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  telefoni: `<path fill-rule="evenodd" d="M15 3h18q4 0 4 4v34q0 4-4 4H15q-4 0-4-4V7q0-4 4-4Zm1 6v26h16V9Zm8 28a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/>`,
  cestino: `<path d="M18 4h12v4h10v5H8V8h10ZM11 17h26l-2 25q0 3-3 3H16q-3 0-3-3Z"/>`,
  fatto: `<path d="M10 25l10 10 19-22" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
};
export const icona = nome => `<svg class="icona" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${ICONE[nome]}</svg>`;

// La torta del punteggio: ogni piano è largo quanto il suo voto. Senza voti resta solo l'alzata vuota
let quante = 0;
export function torta(voci, voti, { cresce = false, ciliegina = false, etichetta = "" } = {}) {
  const alto = 34, base = 178, k = "t" + ++quante;
  const piani = voti ? [...voci].reverse().map((v, i) => {
    const largo = 58 + voti[v.id] * 16, y = base - (i + 1) * alto, x = 130 - largo / 2, r = x + largo;
    let glassa = `M${x} ${y + 10}q0-10 10-10h${largo - 20}q10 0 10 10`;
    const onde = Math.round(largo / 22), passo = largo / onde;
    for (let o = 0; o < onde; o++) glassa += `q${-passo * .1} ${[9, 14, 7][(o + i) % 3]} ${-passo / 2} ${[9, 14, 7][(o + i) % 3]}t${-passo / 2} ${-[9, 14, 7][(o + i) % 3]}`;
    return `<g class="strato" style="--n:${i}"><rect x="${x}" y="${y}" width="${largo}" height="${alto}" rx="9" fill="${v.fondo}"/><path d="${glassa}Z" fill="${v.colore}"/>
      <rect x="${x}" y="${y}" width="${largo}" height="${alto}" rx="9" fill="url(#${k})"/><path d="M${x + 12} ${y + 5}H${r - largo * .45}" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></g>`;
  }).join("") : "";
  const su = base - 4 * alto;
  return `<svg class="torta${cresce ? " cresce" : ""}" viewBox="0 0 260 216" ${etichetta ? `role="img" aria-label="${etichetta}"` : 'aria-hidden="true"'}>
    <defs><linearGradient id="${k}"><stop offset="0" stop-opacity=".28"/><stop offset=".3" stop-opacity="0"/><stop offset=".65" stop-opacity="0"/><stop offset="1" stop-opacity=".4"/></linearGradient>
      <linearGradient id="${k}o"><stop offset="0" stop-color="#a8691a"/><stop offset=".35" stop-color="#ffe2a0"/><stop offset=".6" stop-color="#e0a03a"/><stop offset="1" stop-color="#8a5210"/></linearGradient></defs>
    ${piani}${ciliegina ? `<g class="strato" style="--n:5"><path d="M130 ${su - 16}q3-14 16-17" fill="none" stroke="#7fae3f" stroke-width="4" stroke-linecap="round"/><circle cx="130" cy="${su - 9}" r="13" fill="#e0123f"/><circle cx="125" cy="${su - 14}" r="3.5" fill="#fff"/></g>` : ""}
    <path d="M8 ${base}H252q-3 11-18 11H26q-15 0-18-11Z" fill="url(#${k}o)"/><path d="M118 ${base + 11}h24q0 14 22 22v4H96v-4q22-8 22-22Z" fill="url(#${k}o)"/></svg>`;
}
