// Vorberechnetes Lampenlicht: Lichtkarte für Wände, Böden und Decken, Lichtgitter für die Einrichtung.
// Dazu im Bild gerechnet: Glanzlichter der nächsten Lampen und das Licht der flackernden Ganglampe.
import * as THREE from 'three';
import { Fn, vec3, float, uniform, uniformArray, texture, texture3D, uv, positionWorld, normalWorld, normalWorldGeometry, cameraPosition, select, mix, step } from 'three/tsl';
import { GITTER, LICHTKARTE, LAMPENLICHT } from './stoffe.js';
import { LAMPEN, RAEUME, raum } from './masse.js';

export async function lichtLaden() {
  const hol = async n => { const a = await fetch('licht/' + n); if (!a.ok) throw new Error('Licht fehlt: ' + n); return a; };
  const info = await hol('licht.json').then(a => a.json());
  const [uvs, karte, gitter, karte2] = await Promise.all(['karte-uv.bin', 'karte.bin', 'gitter.bin', ...(info.groesse2 ? ['karte2.bin'] : [])].map(n => hol(n).then(a => a.arrayBuffer())));
  const bild = (daten, gr) => { const k = new THREE.DataTexture(new Uint32Array(daten), gr, gr, THREE.RGBFormat, THREE.UnsignedInt5999Type); k.minFilter = k.magFilter = THREE.LinearFilter; k.channel = 1; k.needsUpdate = true; return k; };
  const [nx, ny, nz] = info.gitter.zahl, g = new THREE.Data3DTexture(new Uint16Array(gitter), nx, ny, nz * 6); g.format = THREE.RGBAFormat; g.type = THREE.HalfFloatType; g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true;
  return { info, uv: new Float32Array(uvs), karte: bild(karte, info.groesse), karte2: karte2 ? bild(karte2, info.groesse2) : null, gitter: g };
}

const PI = Math.PI, WATT = 1 / (4 * PI * PI);   // Blender-Watt einer Punktlampe -> Beleuchtungsstärke in 1 m Abstand
export const helligkeit = uniform(1), flacker = uniform(1);   // flacker: 0 = aus, 1 = an
const FL = LAMPEN.find(l => l.flackert), GANG = raum('gang'), lampenFarbe = l => { const a = LAMPENLICHT[l.kalt ? 'kalt' : 'warm']; return a.farbe.map(f => f * (l.watt ?? a.watt) * WATT); };
const seiten = l => {   // Licht aus sechs Richtungen an diesem Ort
  const [nx, ny, nz] = GITTER.zahl, von = vec3(...GITTER.von), weite = vec3(...GITTER.bis.map((b, i) => b - GITTER.von[i]));
  const p = positionWorld.add(normalWorldGeometry.mul(0.09)).sub(von).div(weite).clamp(0, 1).mul(vec3(nx - 1, ny - 1, nz - 1)).add(0.5).toVar();
  return seite => texture3D(l.gitter, vec3(p.x.div(nx), p.y.div(ny), p.z.add(seite.mul(nz)).div(nz * 6))).level(0).rgb;
};
// Die Flackerlampe fehlt im Lichtgitter: Für die Einrichtung im Gang wird ihr Licht hier ohne Schatten gerechnet.
const flackerDirekt = () => { if (!FL) return vec3(0); const w = positionWorld, d = vec3(FL.x, FL.y, FL.z).sub(w), d2 = d.dot(d), nl = normalWorld.dot(d.normalize()).max(0).mul(0.8).add(0.2), drin = step(GANG.x0 - 0.05, w.x).mul(step(w.x, GANG.x1 + 0.05)).mul(step(GANG.z0 - 0.05, w.z)).mul(step(w.z, GANG.z1 + 0.05)); return vec3(...lampenFarbe(FL)).mul(nl).div(d2.add(0.08)).mul(drin).mul(flacker); };
export const gitterLicht = l => Fn(() => {
  const n = normalWorld, lies = seiten(l), q = n.mul(n);
  return lies(select(n.x.greaterThan(0), float(0), float(1))).mul(q.x).add(lies(select(n.y.greaterThan(0), float(2), float(3))).mul(q.y)).add(lies(select(n.z.greaterThan(0), float(4), float(5))).mul(q.z)).mul(PI).add(flackerDirekt()).mul(helligkeit);
})();
export const karteLicht = l => Fn(() => { const a = texture(l.karte, uv(1)).rgb; return (l.karte2 ? a.add(texture(l.karte2, uv(1)).rgb.mul(flacker)) : a).mul(PI).mul(helligkeit); })();

export function lichtAnlegen(materialien, l) {
  for (const [n, m] of Object.entries(materialien)) if (m.isMeshStandardMaterial) { m.lightMapNode = LICHTKARTE.includes(n) ? karteLicht(l) : gitterLicht(l); m.needsUpdate = true; }
}

// ---- Glanzlichter: die vier nächsten brennenden Lampen spiegeln sich auf glatten und nassen Flächen.
// Jede Lampe wirkt nur in ihrem Raum (Kasten), und nur dort, wo auch ihr vorberechnetes Licht hinkommt.
const N = 4, vier = () => Array.from({ length: N }, () => new THREE.Vector4());
const G = { ort: vier(), farbe: vier(), kasten: vier() }, U = { ort: uniformArray(G.ort), farbe: uniformArray(G.farbe), kasten: uniformArray(G.kasten) };
export function glanzAnlegen(materialien) {
  for (const m of Object.values(materialien)) {
    if (!m.isMeshStandardMaterial) continue;
    const rauh = m.roughnessNode ?? float(m.roughness), metall = m.metalnessNode ?? float(m.metalness), farbe = m.colorNode ?? vec3(m.color.r, m.color.g, m.color.b), lm = m.lightMapNode;
    m.emissiveNode = Fn(() => {
      const w = positionWorld, n = normalWorld, v = cameraPosition.sub(w).normalize(), a = rauh.mul(rauh).max(0.03), a2 = a.mul(a), f0 = mix(vec3(0.04), farbe, metall), summe = vec3(0).toVar();
      for (let i = 0; i < N; i++) {
        const o = U.ort.element(i), k = U.kasten.element(i), d = o.xyz.sub(w), d2 = d.dot(d), l = d.div(d2.sqrt()), h = l.add(v).normalize(), nl = n.dot(l).max(0), nh = n.dot(h).max(0), lh = l.dot(h).max(0.05);
        const D = a2.div(nh.mul(nh).mul(a2.sub(1)).add(1).pow2().mul(PI)), sicht = float(0.25).div(lh.mul(lh).mul(a.add(0.5))), F = f0.add(f0.oneMinus().mul(lh.oneMinus().pow(5)));
        const drin = step(k.x, w.x).mul(step(w.x, k.y)).mul(step(k.z, w.z)).mul(step(w.z, k.w));
        summe.addAssign(U.farbe.element(i).xyz.mul(D).mul(sicht).mul(F).mul(nl).div(d2.add(0.02)).mul(drin));
      }
      return lm ? summe.mul(lm.dot(vec3(0.3, 0.6, 0.1)).mul(4).clamp(0, 1)) : summe;
    })();
    m.needsUpdate = true;
  }
}
const AN = LAMPEN.filter(l => !l.aus).map(l => ({ l, r: RAEUME.find(r => r.name === l.raum), farbe: lampenFarbe(l) }));
export function glanzSetzen(x, z, ort) {   // jedes Bild: die Lampen wählen, die dem Betrachter am nächsten sind
  const nah = AN.map(a => ({ a, d: Math.hypot(a.l.x - x, a.l.z - z) + (a.l.raum === ort ? 0 : 2.5) })).sort((p, q) => p.d - q.d);
  for (let i = 0; i < N; i++) { const { l, r, farbe } = nah[i].a, f = l.flackert ? flacker.value : 1; G.ort[i].set(l.x, l.y, l.z, 0); G.farbe[i].set(farbe[0] * f, farbe[1] * f, farbe[2] * f, 0); G.kasten[i].set(r.x0 - 0.29, r.x1 + 0.29, r.z0 - 0.29, r.z1 + 0.29); }
}
export const glanzUniform = U;

// Staub in der Luft: schwebende Körner, hell nur im Schein der nächsten Lampen
import { attribute, time, sin, fract, length, smoothstep, cameraWorldMatrix, positionLocal, vec4 } from 'three/tsl';
export function staubAnlegen(szene) {
  const zahl = 2600, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('korn', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), k = attribute('korn', 'vec4'), kasten = vec3(9, 2.3, 9);
  const zug = vec3(sin(time.mul(0.21).add(k.w.mul(40))).mul(0.2).add(time.mul(0.012)), sin(time.mul(0.17).add(k.x.mul(50))).mul(0.15).sub(time.mul(0.008)), sin(time.mul(0.19).add(k.y.mul(60))).mul(0.2));
  const fuss = vec3(cameraPosition.x, 1.2, cameraPosition.z), mitte = fract(k.xyz.add(zug.sub(fuss).div(kasten))).sub(0.5).mul(kasten).add(fuss), gr = k.w.mul(k.w).mul(0.006).add(0.003);
  m.positionNode = mitte.add(cameraWorldMatrix.mul(vec4(positionLocal.xy, 0, 0)).xyz.mul(gr));
  const w = positionWorld, schein = Fn(() => { const hell = vec3(0).toVar(); for (let i = 0; i < N; i++) { const o = U.ort.element(i), kk = U.kasten.element(i), d = o.xyz.sub(w), drin = step(kk.x, w.x).mul(step(w.x, kk.y)).mul(step(kk.z, w.z)).mul(step(w.z, kk.w)).mul(step(w.y, o.y.add(0.02))); hell.addAssign(U.farbe.element(i).xyz.div(d.dot(d).add(0.15)).mul(drin)); } return hell.mul(1.5); })();
  const c = uv().sub(0.5), nah = length(w.sub(cameraPosition)); m.colorNode = schein; m.opacityNode = smoothstep(0.5, 0.1, length(c)).mul(0.5).mul(smoothstep(0.3, 0.9, nah)).mul(smoothstep(4.5, 3, nah));
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.name = 'staub'; szene.add(n); return n;
}
