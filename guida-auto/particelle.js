// Particelle per tutti i giochi: fumo che prende luce, scintille, polvere, gocce, sassi. Un numero fisso di posti: finiti quelli, la più vecchia lascia spazio.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { comuni } from "./trame.js?v=5";

const FUMO = 0, SCIA = 1, SASSO = 2, tra = (a, b) => a + Math.random() * (b - a);
export function creaParticelle(scena, leggero) {
  const N = leggero ? 170 : 520, posto = new Float32Array(N * 4), moto = new Float32Array(N * 4), tinta = new Float32Array(N * 4), tipo = new Float32Array(N * 2), vive = Array.from({ length: N }, () => ({ vita: 0 }));
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const dati = Object.entries({ posto: [posto, 4], moto: [moto, 4], tinta: [tinta, 4], tipo: [tipo, 2] }).map(([n, [v, k]]) => { const a = new THREE.InstancedBufferAttribute(v, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { rumore: comuni.rumore, versoSole: comuni.versoSole },
    // posto = dove e quanto grande; moto = velocità e giro; tinta = colore e trasparenza; tipo = forma e caso
    vertexShader: `attribute vec4 posto, moto, tinta; attribute vec2 tipo; uniform vec3 versoSole; varying vec2 vQ; varying vec4 vTinta; varying vec2 vTipo; varying vec3 vSole;
      void main() {
        vQ = position.xy; vTinta = tinta; vTipo = tipo; vec4 c = viewMatrix * vec4(posto.xyz, 1.0); vec2 q = position.xy;
        if (tipo.x > 0.5 && tipo.x < 1.5) {                          // scintille e gocce: strisce allungate lungo il movimento
          vec3 v = (viewMatrix * vec4(moto.xyz, 0.0)).xyz; vec2 a = length(v.xy) > 0.01 ? normalize(v.xy) : vec2(0.0, 1.0);
          c.xy += a * q.y * (posto.w + length(v.xy) * 0.014) + vec2(-a.y, a.x) * q.x * posto.w * 0.5;
        } else { float s = sin(moto.w), k = cos(moto.w); c.xy += vec2(q.x * k - q.y * s, q.x * s + q.y * k) * posto.w; if (tipo.x < 0.5) c.y += posto.w * 0.45; }
        vSole = (viewMatrix * vec4(versoSole, 0.0)).xyz; gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: `uniform sampler2D rumore; varying vec2 vQ; varying vec4 vTinta; varying vec2 vTipo; varying vec3 vSole;
      void main() {
        float r = length(vQ); if (r > 1.0) discard;
        if (vTipo.x < 0.5) {                                         // sbuffo di fumo: una pallina di nebbia bucherellata, chiara dove prende il sole
          vec2 p = vQ * 0.16 + vTipo.y * 7.0; float n = texture2D(rumore, p).r * 0.5 + texture2D(rumore, p * 2.7).g * 0.32 + texture2D(rumore, p * 6.5).b * 0.18;
          float pieno = smoothstep(0.30, 0.78, n + (0.55 - r) * 0.55) * smoothstep(1.0, 0.25, r);
          vec3 N = normalize(vec3(vQ * 0.7 + (n - 0.5) * 1.6, sqrt(max(0.05, 1.0 - r * r)))); float luce = 0.55 + 0.62 * max(0.0, dot(N, vSole)) + 0.25 * max(0.0, -vSole.z) * (1.0 - r);
          gl_FragColor = vec4(vTinta.rgb * luce, min(0.95, vTinta.a * 1.35) * pieno);
        } else if (vTipo.x < 1.5) gl_FragColor = vec4(vTinta.rgb, vTinta.a * (1.0 - abs(vQ.x)) * (1.0 - vQ.y * vQ.y));
        else { if (max(abs(vQ.x), abs(vQ.y)) > 0.72) discard; gl_FragColor = vec4(vTinta.rgb * (0.7 + 0.4 * vQ.y), vTinta.a); }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 9; scena.add(o); g.instanceCount = 0;
  let prossima = 0;
  function nuova(p) { const k = vive[prossima]; prossima = (prossima + 1) % N; Object.assign(k, { tipo: FUMO, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grande: 0.3, cresce: 0, peso: 0, attrito: 0, vita: 1, a: 1, colore: [1, 1, 1], giro: tra(0, 6.28), gira: tra(-1, 1), suolo: null, caso: Math.random() }, p); k.totale = k.vita; return k; }
  const mille = n => { const v = n * (leggero ? 0.45 : 1); return Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); };      // quante davvero, sul telefono meno della metà
  return {
    nuova, FUMO, SCIA, SASSO,
    fumo(n, x, y, z, { vx = 0, vy = 0.7, vz = 0, sparso = 0.3, grande = 0.35, cresce = 1.3, vita = 1.2, a = 0.42, colore = [0.86, 0.87, 0.9] } = {}) { for (let i = mille(n); i--;) nuova({ x: x + tra(-sparso, sparso), y, z: z + tra(-sparso, sparso), vx: vx + tra(-0.6, 0.6), vy: vy * tra(0.6, 1.4), vz: vz + tra(-0.6, 0.6), grande: grande * tra(0.7, 1.3), cresce, attrito: 1.4, vita: vita * tra(0.7, 1.3), a, colore }); },
    scintille(n, x, y, z, { vx = 0, vy = 2.5, vz = 0, forza = 4, suolo = null } = {}) { for (let i = mille(n); i--;) { const k = tra(0.6, 1); nuova({ tipo: SCIA, x, y, z, vx: vx + tra(-forza, forza), vy: vy + tra(-1, forza), vz: vz + tra(-forza, forza), grande: tra(0.05, 0.11), peso: 11, attrito: 0.4, vita: tra(0.35, 0.95), a: 1, colore: [9 * k, 4.2 * k, 1.1 * k], suolo }); } },
    gocce(n, x, y, z, { vx = 0, vy = 2, vz = 0, forza = 1.2, suolo = null, a = 0.5 } = {}) { for (let i = mille(n); i--;) nuova({ tipo: SCIA, x: x + tra(-0.15, 0.15), y, z: z + tra(-0.15, 0.15), vx: vx + tra(-forza, forza), vy: vy * tra(0.5, 1.4), vz: vz + tra(-forza, forza), grande: tra(0.03, 0.065), peso: 9.8, attrito: 0.6, vita: tra(0.3, 0.7), a, colore: [0.85, 0.93, 1], suolo }); },
    sassi(n, x, y, z, { vx = 0, vy = 3, vz = 0, forza = 2, colore = [0.25, 0.2, 0.15], grande = 0.05, suolo = null, vita = 1 } = {}) { for (let i = mille(n); i--;) nuova({ tipo: SASSO, x, y, z, vx: vx + tra(-forza, forza), vy: vy * tra(0.4, 1.4), vz: vz + tra(-forza, forza), grande: grande * tra(0.5, 1.4), gira: tra(-14, 14), peso: 9.8, attrito: 0.2, vita: vita * tra(0.6, 1.2), a: 1, colore: colore.map(v => v * tra(0.7, 1.3)), suolo }); },
    aggiorna(dt) {
      let n = 0;
      for (const k of vive) {
        if (k.vita <= 0) continue; k.vita -= dt; if (k.vita <= 0) continue;
        const f = Math.max(0, 1 - k.attrito * dt); k.vx *= f; k.vz *= f; k.vy = k.vy * f - k.peso * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.giro += k.gira * dt; k.grande += k.cresce * dt;
        if (k.suolo !== null && k.y < k.suolo + 0.02) { k.y = k.suolo + 0.02; k.vy = Math.abs(k.vy) * 0.38; k.vx *= 0.7; k.vz *= 0.7; }
        const t = k.vita / k.totale, a = k.a * (k.tipo === FUMO ? Math.min(1, (1 - t) * 7) * t : Math.min(1, t * 2.5)), i = n * 4;
        posto[i] = k.x; posto[i + 1] = k.y; posto[i + 2] = k.z; posto[i + 3] = k.grande; moto[i] = k.vx; moto[i + 1] = k.vy; moto[i + 2] = k.vz; moto[i + 3] = k.giro; tinta[i] = k.colore[0]; tinta[i + 1] = k.colore[1]; tinta[i + 2] = k.colore[2]; tinta[i + 3] = a; tipo[n * 2] = k.tipo; tipo[n * 2 + 1] = k.caso; n++;
      }
      g.instanceCount = n; o.visible = n > 0; if (n) dati.forEach(d => d.needsUpdate = true);
      return n;
    },
    pulisci() { vive.forEach(k => k.vita = 0); }
  };
}
