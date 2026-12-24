// Sammelt einfache Körper je Material und fügt sie zu einem Netz zusammen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { zufall } from './masse.js';

// Oberflächen-Koordinaten in Metern. Große Flächen laufen über alle Teile durch, Stäbe und Bretter bekommen die Maserung längs.
const WELT = ['beton', 'boden', 'decke', 'wand', 'sockel'], GANZ = ['glas'];   // Glas behält 0 bis 1 je Scheibe
const weltUV = g => { const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b >= a && b >= c) t.setXY(i, p.getX(i), -p.getZ(i)); else if (a > c) t.setXY(i, -p.getZ(i), p.getY(i)); else t.setXY(i, p.getX(i), p.getY(i)); } };
// Kasten mit gebrochenen Kanten: Flächen etwas eingerückt, dazwischen schmale Streifen. Die Normalen laufen über die Kante, darum fängt sie Licht wie eine runde.
// teil.y = 1 auf den Kanten: dort ist im Spiel die Farbe abgestoßen.
function fasenKasten(mat, masse, r) {
  const h = masse.map(m => m / 2), pos = [], nor = [], tex = [], kan = [], idx = [], ecke = (s, k) => [0, 1, 2].map(i => s[i] * (h[i] - (i === k ? 0 : r)));
  const achsen = k => { let [a, b] = [0, 1, 2].filter(q => q !== k); if (masse[a] > masse[b]) [a, b] = [b, a]; if (mat === 'blech' && k !== 2) { a = 2; b = k === 0 ? 1 : 0; } return [a, b]; };
  const dazu = (s, k, ka, rand) => { const p = ecke(s, k), [a, b] = achsen(ka), n = [0, 0, 0]; n[k] = s[k]; pos.push(...p); nor.push(...n); tex.push(p[a] + (mat === 'blech' ? 0.52 : 0), p[b]); kan.push(rand); return pos.length / 3 - 1; };
  const flaeche = i => { const P = i.map(q => new THREE.Vector3(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2])), n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])), m = P.reduce((a, q) => a.add(q), new THREE.Vector3()); if (n.dot(m) < 0) i.reverse(); idx.push(i[0], i[1], i[2]); if (i.length > 3) idx.push(i[0], i[2], i[3]); };
  for (let k = 0; k < 3; k++) { const [a, b] = [0, 1, 2].filter(q => q !== k); for (const s of [-1, 1]) flaeche([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const v = []; v[k] = s; v[a] = p; v[b] = q; return dazu(v, k, k, 0); })); }
  for (let l = 0; l < 3; l++) { const [a, b] = [0, 1, 2].filter(q => q !== l); for (const p of [-1, 1]) for (const q of [-1, 1]) { const v = t => { const e = []; e[l] = t; e[a] = p; e[b] = q; return e; }; flaeche([dazu(v(-1), a, a, 1), dazu(v(1), a, a, 1), dazu(v(1), b, a, 1), dazu(v(-1), b, a, 1)]); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) flaeche([0, 1, 2].map(k => dazu([x, y, z], k, 0, 1)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx); g.userData.flansch = kan; return g;
}
function kastenUV(g, mat, masse, flansch) {   // vor dem Drehen aufrufen
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, f = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), k = N.indexOf(Math.max(...N)); let [a, b] = [0, 1, 2].filter(q => q !== k); if (masse[a] > masse[b]) [a, b] = [b, a]; if (mat === 'blech' && k !== 2) { a = 2; b = k === 0 ? 1 : 0; }
    t.setXY(i, p.getComponent(i, a) + (mat === 'blech' ? 0.52 : 0), p.getComponent(i, b)); if (k === 1) f[i] = flansch;
  }
  g.userData.flansch = f;
}
const malUV = (g, a, b) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * a, t.getY(i) * b); };

const oben = new THREE.Vector3(0, 1, 0);
export class Bau {
  constructor() { this.teile = new Map(); this.rz = zufall(4711); }
  dazu(mat, geo, m) {
    if (m) geo.applyMatrix4(m);
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (WELT.includes(mat)) weltUV(geo);
    const z = this.rz(), t = new Float32Array(geo.attributes.position.count * 2); for (let i = 0; i < t.length; i += 2) { t[i] = z; t[i + 1] = geo.userData.flansch?.[i / 2] ?? 0; } geo.setAttribute('teil', new THREE.BufferAttribute(t, 2));
    if (WELT.includes(mat) && !geo.attributes.rand) geo.setAttribute('rand', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 4).fill(9), 4));
    geo.clearGroups();
    if (!this.teile.has(mat)) this.teile.set(mat, []);
    this.teile.get(mat).push(geo); return geo;
  }
  box(mat, x, y, z, bx, by, bz, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const klein = Math.min(bx, by, bz);
    if (!WELT.includes(mat) && !GANZ.includes(mat) && klein >= 0.01) return this.dazu(mat, fasenKasten(mat, [bx, by, bz], Math.min(0.006, klein * 0.22)), m);
    const g = new THREE.BoxGeometry(bx, by, bz); if (!GANZ.includes(mat)) kastenUV(g, mat, [bx, by, bz], 0); return this.dazu(mat, g, m);
  }
  kasten(mat, g, masse, m) { kastenUV(g, mat, masse, 0); return this.dazu(mat, g, m); }
  // Stab von a nach b; breite quer (waagrecht), hoehe in Richtung "nach"
  stab(mat, a, b, breite, hoehe, nach = oben) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = new THREE.Vector3().subVectors(B, A), len = l.length(); l.normalize();
    let q = new THREE.Vector3().crossVectors(nach, l); if (q.lengthSq() < 1e-6) q.set(1, 0, 0); q.normalize();
    const h = new THREE.Vector3().crossVectors(l, q);
    const g = new THREE.BoxGeometry(breite, hoehe, len); kastenUV(g, mat, [breite, hoehe, len], mat === 'eisen' && breite >= 0.13 ? breite : 0);
    return this.dazu(mat, g, new THREE.Matrix4().makeBasis(q, h, l).setPosition(A.add(B).multiplyScalar(0.5)));
  }
  rohr(mat, a, b, r0, r1 = r0, seiten = 14) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = new THREE.Vector3().subVectors(B, A), len = l.length();
    const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(oben, l.normalize()), new THREE.Vector3(1, 1, 1));
    const g = new THREE.CylinderGeometry(r1, r0, len, seiten); malUV(g, Math.PI * (r0 + r1), len); return this.dazu(mat, g, m);
  }
  drehkoerper(mat, punkte, x, y, z, seiten = 20) {
    const g = new THREE.LatheGeometry(punkte.map(p => new THREE.Vector2(p[0], p[1])), seiten), l = [0]; for (let j = 1; j < punkte.length; j++) l.push(l[j - 1] + Math.hypot(punkte[j][0] - punkte[j - 1][0], punkte[j][1] - punkte[j - 1][1]));
    for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * 1.6, l[i % punkte.length]);
    return this.dazu(mat, g, new THREE.Matrix4().makeTranslation(x, y, z));
  }
  viereck(mat, p) {   // vier Ecken gegen den Uhrzeigersinn
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    { const l = Math.hypot(...p[1].map((v, i) => v - p[0][i])), h = Math.hypot(...p[2].map((v, i) => v - p[1][i])); g.setAttribute('rand', new THREE.Float32BufferAttribute([0, l, 0, h, l, 0, 0, h, l, 0, h, 0, 0, l, h, 0], 4)); }   // Abstand zu den vier Rändern der Fläche in Metern
    return this.dazu(mat, g);
  }
  // Rohr durch mehrere Punkte mit gerundeten Ecken (eck = Radius), offen = ohne Enden
  bogen(mat, punkte, r, eck = 0.05, seiten = 10, stufen = 6) {
    const V = punkte.map(p => new THREE.Vector3(...p)), w = [V[0]];
    for (let i = 1; i < V.length - 1; i++) { const a = V[i - 1].clone().sub(V[i]), c = V[i + 1].clone().sub(V[i]), e = Math.min(eck, a.length() * 0.49, c.length() * 0.49), A = V[i].clone().addScaledVector(a.normalize(), e), C = V[i].clone().addScaledVector(c.normalize(), e); for (let k = 0; k <= stufen; k++) { const t = k / stufen; w.push(new THREE.Vector3().addScaledVector(A, (1 - t) * (1 - t)).addScaledVector(V[i], 2 * t * (1 - t)).addScaledVector(C, t * t)); } }
    w.push(V[V.length - 1]); return this.schlauch(mat, w, r, seiten);
  }
  schlauch(mat, w, r, seiten = 8) {   // Rohr entlang einer Punktfolge
    const pos = [], nor = [], tex = [], idx = []; let q = null, lauf = 0;
    w = w.filter((p, i) => !i || p.distanceTo(w[i - 1]) > 1e-5);
    w.forEach((p, i) => {
      const t = (w[i + 1] ?? p).clone().sub(w[i - 1] ?? p).normalize(); if (!q) { q = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); } q = q.clone().addScaledVector(t, -q.dot(t)).normalize(); const s = new THREE.Vector3().crossVectors(t, q); if (i) lauf += p.distanceTo(w[i - 1]);
      for (let k = 0; k <= seiten; k++) { const a = k / seiten * Math.PI * 2, n = q.clone().multiplyScalar(Math.cos(a)).addScaledVector(s, Math.sin(a)); nor.push(n.x, n.y, n.z); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); tex.push(k / seiten * 2 * Math.PI * r, lauf); }
    });
    const z = seiten + 1; for (let i = 0; i < w.length - 1; i++) for (let k = 0; k < seiten; k++) { const a = i * z + k; idx.push(a, a + 1, a + z, a + 1, a + z + 1, a + z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx); return this.dazu(mat, g);
  }
  // Fläche aus einer Formel: f(u, v) → Punkt, u und v von 0 bis 1
  flaeche(mat, f, nu, nv, lu, lv, m) {
    const pos = [], tex = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); tex.push(i / nu * lu, j / nv * lv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx); g.computeVertexNormals(); return this.dazu(mat, g, m);
  }
  // Wulstiger Kasten (Matratze, Sack): runde Kanten
  polster(mat, x, y, z, bx, by, bz, r = 0.04, ry = 0, rz = 0) { const g = new RoundedBoxGeometry(bx, by, bz, 3, Math.min(r, by * 0.49)); kastenUV(g, mat, [bx, by, bz], 0); return this.dazu(mat, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(1, 1, 1))); }
  // Sechskantschraube, Achse n
  schraube(mat, x, y, z, n, r = 0.012, l = 0.01) { return this.rohr(mat, [x, y, z], [x + n[0] * l, y + n[1] * l, z + n[2] * l], r, r, 6); }
  // Flansch mit Schraubenkranz, Achse n
  flansch(mat, x, y, z, n, r, zahl = 6, dick = 0.024) {
    const N = new THREE.Vector3(...n), q = Math.abs(N.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), s = new THREE.Vector3().crossVectors(N, q).normalize(), t = new THREE.Vector3().crossVectors(s, N), e = k => [x + n[0] * k, y + n[1] * k, z + n[2] * k];
    this.rohr(mat, e(-dick / 2), e(dick / 2), r, r, 20); this.rohr(mat, e(-0.002), e(0.002), r * 1.02, r * 1.02, 20);
    for (let i = 0; i < zahl; i++) { const a = i / zahl * Math.PI * 2, o = s.clone().multiplyScalar(Math.cos(a) * r * 0.84).addScaledVector(t, Math.sin(a) * r * 0.84), sr = Math.min(0.011, r * 0.13), w = dick / 2 + sr; this.rohr('eisen', [x + o.x - n[0] * w, y + o.y - n[1] * w, z + o.z - n[2] * w], [x + o.x + n[0] * w, y + o.y + n[1] * w, z + o.z + n[2] * w], sr, sr, 6); }
  }
  // Handrad mit Speichen, Achse n
  handrad(mat, x, y, z, n, r, speichen = 5) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n)), new THREE.Vector3(1, 1, 1));
    this.dazu(mat, new THREE.TorusGeometry(r, r * 0.11, 8, 28), m); const nabe = new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.34, 12); nabe.rotateX(Math.PI / 2); this.dazu(mat, nabe, m);
    for (let i = 0; i < speichen; i++) { const g = new THREE.CylinderGeometry(r * 0.07, r * 0.1, r * 0.85, 6); g.translate(0, r * 0.55, 0); g.rotateZ(i / speichen * Math.PI * 2); this.dazu(mat, g, m); }
  }
  extrudiert(mat, form, tiefe, m) { return this.dazu(mat, new THREE.ExtrudeGeometry(form, { depth: tiefe, bevelEnabled: false, curveSegments: 14 }), m); }
  netze(materialien, karten = [], uvs = null, ohne = []) {   // karten: diese Materialien bekommen die Lichtkarten-Koordinaten, in dieser Reihenfolge
    const gruppe = new THREE.Group(), ab = {}; let summe = 0;
    for (const n of karten) { ab[n] = summe; for (const g of this.teile.get(n)) summe += g.index.count; }
    if (uvs && uvs.length !== summe * 2) throw new Error('Das vorberechnete Licht passt nicht mehr zum Bunker. Bitte neu rechnen (werkzeug/licht.bat).');
    for (const [name, liste] of this.teile) {
      if (ohne.includes(name)) continue;
      if (!materialien[name]) throw new Error('Material fehlt: ' + name);
      let g = mergeGeometries(liste, false); if (!g) throw new Error('Zusammenfügen misslungen: ' + name);
      if (uvs && name in ab) { g = g.toNonIndexed(); g.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(ab[name] * 2, (ab[name] + g.attributes.position.count) * 2), 2)); }
      const n = new THREE.Mesh(g, materialien[name]); n.name = name; n.castShadow = !materialien[name].userData.keinSchatten; n.receiveShadow = true; gruppe.add(n);
    }
    return gruppe;
  }
}
