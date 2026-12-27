// Rumore "a creste": spigoli affilati come nelle vere montagne
const rnd = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function morbido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  return (rnd(i, j) * (1 - p) + rnd(i + 1, j) * p) * (1 - q) + (rnd(i, j + 1) * (1 - p) + rnd(i + 1, j + 1) * p) * q;
}
export function creste(x, y, ottave = 5) {
  let s = 0, f = 0.5, k = 1, prima = 1;
  for (let i = 0; i < ottave; i++) {
    let n = 1 - Math.abs(morbido(x * k + i * 17.3, y * k - i * 9.1) * 2 - 1);
    n *= n; s += n * f * prima; prima = Math.min(1, n * 1.6); f *= 0.5; k *= 2.07;
  }
  return Math.min(1, s * 1.25);
}
