// Grobe Einrichtung für den Rohbau: jedes Stück aus der Liste DINGE in masse.js, dazu Rohre, Kanal und Lampen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, DINGE, DURCHGAENGE, LAMPEN, raum, zufall, RAEUME } from './masse.js';

const mitte = d => [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2, d.x1 - d.x0, d.z1 - d.z0];
const kiste = (b, mat, d, y0, y1, rand = 0) => b.box(mat, (d.x0 + d.x1) / 2, (y0 + y1) / 2, (d.z0 + d.z1) / 2, d.x1 - d.x0 - 2 * rand, y1 - y0, d.z1 - d.z0 - 2 * rand);
const beine = (b, mat, d, h, s = 0.04, rand = 0.04) => { for (const x of [d.x0 + rand, d.x1 - rand]) for (const z of [d.z0 + rand, d.z1 - rand]) b.box(mat, x, h / 2, z, s, h, s); };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const welle = (saat) => { const r = zufall(saat), w = Array.from({ length: 7 }, (_, i) => ({ a: r() * 6.28, k: 5 + i * 5 + r() * 6, p: r() * 6.28, h: 1 / (1 + i * 0.7) })); return (x, z) => { let s = 0; for (const q of w) s += Math.sin((x * Math.cos(q.a) + z * Math.sin(q.a)) * q.k + q.p) * q.h; return s / 3; }; };
let saat = 100;
// Wolldecke über der Matratze: liegt oben auf, hängt an drei Seiten herunter und wirft Falten
function wolldecke(b, mat, x0, x1, z0, z1, y, { ueber = 0.13, dick = 0.012, falten = 0.011 } = {}) {
  const n = welle(saat++), g = welle(saat++), bx = x1 - x0, bz = z1 - z0, r = 0.03;
  const aussen = d => d <= 0 ? [0, 0] : d < r * 1.57 ? [Math.sin(d / r) * r, r - Math.cos(d / r) * r] : [r, r + d - r * 1.57];   // Bogen über die Kante: hinaus, hinunter
  const f = (u, v) => {
    const px = -ueber + u * (bx + 2 * ueber), pz = v * (bz + ueber), dx = px < 0 ? -px : px > bx ? px - bx : 0, dz = Math.max(0, pz - bz), [ox, uy] = aussen(dx), [oz, uz] = aussen(dz), w = n(px, pz), grat = Math.pow(Math.max(0, 1 - Math.abs(g(px * 0.6, pz * 0.45)) * 2.2), 3);
    const unten = Math.min(ueber, Math.hypot(uy, uz)), haengt = unten / ueber, wo = Math.sin(pz * 23 + n(0, pz) * 5) * 0.012 * haengt;
    const X = Math.min(Math.max(px, 0), bx) + Math.sign(px - bx / 2) * (dx ? ox + wo : 0), Z = Math.min(pz, bz) + (dz ? oz + Math.sin(px * 21 + w * 4) * 0.01 * haengt : 0);
    return [x0 + X, y + dick + (w * falten + grat * 0.016) * (1 - haengt) - unten * (0.93 + 0.07 * w), z0 + Z];
  };
  b.flaeche(mat, f, 34, 54, bx + 2 * ueber, bz + ueber);
}
// Kopfkissen: in der Mitte dick, an den Ecken spitz, mit Kuhle vom Kopf
function kopfkissen(b, mat, x, y, z, bx, bz, h) {
  const n = welle(saat++), hoehe = (u, v) => { const a = Math.pow(1 - Math.abs(u) ** 2.6, 0.55), c = Math.pow(1 - Math.abs(v) ** 2.6, 0.55); return h * a * c; };
  for (const o of [1, -1]) b.flaeche(mat, (s, t) => { const u = s * 2 - 1, v = (t * 2 - 1) * o, q = hoehe(u, v), ein = 1 - 0.07 * (1 - Math.abs(u) ** 3) * (Math.abs(v) ** 6), ei2 = 1 - 0.07 * (1 - Math.abs(v) ** 3) * (Math.abs(u) ** 6); return [x + u * bx / 2 * ei2, y + (o > 0 ? q * 0.78 - 0.018 * Math.exp(-(u * u + v * v) * 5) + n(u * 0.25, v * 0.2) * 0.007 * Math.min(1, q / h * 2) : -q * 0.22), z + v * bz / 2 * ein]; }, 20, 14, bx, bz);
}
function liege(b, d, y, stapel) {
  const [x, , bx] = mitte(d), l = d.x0 + 0.025, r = d.x1 - 0.025, z0 = d.z0 + 0.05, z1 = d.z1 - 0.05, rz = b.rz;
  for (const q of [l, r]) { const s = q < x ? 1 : -1; b.box('gestell', q + s * 0.012, y + 0.02, (z0 + z1) / 2, 0.005, 0.05, z1 - z0); b.box('gestell', q + s * 0.028, y - 0.003, (z0 + z1) / 2, 0.034, 0.005, z1 - z0); }
  for (const z of [z0, z1]) { b.box('gestell', x, y + 0.02, z, bx - 0.05, 0.045, 0.005); for (const q of [l, r]) { b.box('gestell', q, y + 0.02, z - Math.sign(z - (z0 + z1) / 2) * 0.012, 0.05, 0.085, 0.046); for (const h of [-0.022, 0.022]) b.schraube('eisen', q + (q < x ? 0.024 : -0.024), y + 0.02 + h, z - Math.sign(z - (z0 + z1) / 2) * 0.012, [q < x ? 1 : -1, 0, 0], 0.008, 0.008); } if (stapel) b.bogen('gestell', [[l, y + 0.24, z + (z === z0 ? -0.02 : 0.02)], [r, y + 0.24, z + (z === z0 ? -0.02 : 0.02)]], 0.011, 0.05, 8); }
  for (let i = 1; i < 9; i++) { const q = l + 0.03 + (r - l - 0.06) * i / 9; b.rohr('eisen', [q, y + 0.004, z0], [q, y + 0.004, z1], 0.0022, 0.0022, 4); } for (let i = 1; i < 26; i++) { const z = z0 + (z1 - z0) * i / 26; b.rohr('eisen', [l + 0.02, y + 0.007, z], [r - 0.02, y + 0.007, z], 0.0022, 0.0022, 4); }   // Drahtgeflecht
  const mx0 = d.x0 + 0.055, mx1 = d.x1 - 0.055; b.polster('matratze', x, y + 0.068, (z0 + z1) / 2, mx1 - mx0, 0.115, z1 - z0 - 0.02, 0.035);
  kopfkissen(b, 'kissen', x + (rz() - 0.5) * 0.04, y + 0.155, z0 + 0.2, bx - 0.2, 0.34, 0.12);
  const anfang = z0 + 0.42 + rz() * 0.14; if (rz() > 0.12) { wolldecke(b, 'wolle', mx0 + 0.004, mx1 - 0.004, anfang, z1 - 0.03, y + 0.126, { ueber: 0.07 }); b.flaeche('leinen', (u, v) => [mx0 - 0.012 + u * (mx1 - mx0 + 0.024), y + 0.146 + Math.sin(u * 9 + v * 3) * 0.004 + Math.sin(v * Math.PI) * 0.012, anfang - 0.015 + v * 0.17 + Math.sin(u * 7) * 0.008], 18, 6, bx, 0.17); }
  if (rz() > 0.5) { const q = welle(saat++); for (let i = 0; i < 3; i++) b.polster('wolle', x + (rz() - 0.5) * 0.02, y + 0.168 + i * 0.032, z1 - 0.24, bx - 0.24 - i * 0.01, 0.034, 0.33 - i * 0.012, 0.016, (rz() - 0.5) * 0.04); void q; }   // gefaltete Decke am Fußende
}
const ZEICHNER = {
  bett(b, d) {   // drei Liegen übereinander: Rohrgestell mit runden Bügeln, Drahtgeflecht, Matratze, Kissen, Wolldecke
    const [x, , bx] = mitte(d), l = d.x0 + 0.025, r = d.x1 - 0.025;
    for (const z of [d.z0 + 0.03, d.z1 - 0.03]) { b.bogen('gestell', [[l, 0.01, z], [l, 2.02, z], [r, 2.02, z], [r, 0.01, z]], 0.019, 0.12, 12, 8); for (const q of [l, r]) b.rohr('gummi', [q, 0, z], [q, 0.05, z], 0.024, 0.022, 12); }
    for (const y of [0.32, 0.92, 1.52]) liege(b, d, y, true);
    void x; void bx;
  },
  spind(b, d) {   // Blechspinde mit einzelnen Türen, Lüftungsschlitzen und Füßen
    const n = Math.round((d.x1 - d.x0) / 0.3), zm = (d.z0 + d.z1) / 2, tz = d.z1 - d.z0; b.box('stahl', (d.x0 + d.x1) / 2, 0.98, zm + 0.012, d.x1 - d.x0, 1.74, tz - 0.024);
    for (let i = 0; i < n; i++) { const x = d.x0 + 0.15 + i * 0.3; b.box('stahl', x, 0.98, d.z0 + 0.011, 0.286, 1.7, 0.018); }
    for (let i = 0; i <= n; i += 2) for (const z of [d.z0 + 0.04, d.z1 - 0.04]) b.box('stahl', Math.min(d.x1 - 0.02, Math.max(d.x0 + 0.02, d.x0 + i * 0.3)), 0.055, z, 0.035, 0.11, 0.035);
  },
  tisch(b, d) {
    if (d.klein) { kiste(b, 'holz', d, 0.72, 0.76); beine(b, 'holz', d, 0.72, 0.05, 0.06); return; }
    const [x, z, , bz] = mitte(d), t = { x0: x - 0.4, x1: x + 0.4, z0: d.z0, z1: d.z1 };
    kiste(b, 'holz', t, 0.72, 0.76); beine(b, 'eisen', t, 0.72, 0.04, 0.08);
    for (const s of [-1, 1]) { const k = { x0: x + s * 0.65 - 0.14, x1: x + s * 0.65 + 0.14, z0: d.z0, z1: d.z1 }; kiste(b, 'holz', k, 0.42, 0.45); beine(b, 'eisen', k, 0.42, 0.03, 0.05); }
    void z; void bz;
  },
  aggregat(b, d) {   // Dieselmotor mit sechs Zylindern, Schwungrad, Stromerzeuger auf einem Rahmen aus Trägern, Auspuff zur Wand
    const [x, z] = mitte(d), r = raum('technik'), h = r.h, L = x - 1.12, R = x + 0.32, mx = (L + R) / 2, y0 = 0.25;
    kiste(b, 'beton', d, 0, y0);
    for (const s of [-1, 1]) { b.box('eisen', x - 0.02, y0 + 0.008, z + s * 0.36, 2.72, 0.016, 0.14); b.box('eisen', x - 0.02, y0 + 0.06, z + s * 0.36, 2.72, 0.09, 0.014); b.box('eisen', x - 0.02, y0 + 0.112, z + s * 0.36, 2.72, 0.014, 0.12); for (let i = 0; i < 5; i++) { b.schraube('rost', x - 1.25 + i * 0.62, y0 + 0.016, z + s * 0.405, [0, 1, 0], 0.017, 0.02); b.rohr('eisen', [x - 1.25 + i * 0.62, y0 + 0.03, z + s * 0.405], [x - 1.25 + i * 0.62, y0 + 0.055, z + s * 0.405], 0.008, 0.008, 6); } }
    const ym = y0 + 0.12;
    // Ölwanne, Kurbelgehäuse, Zylinderblock
    b.box('gruen', mx, ym + 0.09, z, R - L - 0.1, 0.18, 0.46); b.box('gruen', mx, ym + 0.19, z, R - L, 0.026, 0.62); b.box('gruen', mx, ym + 0.36, z, R - L - 0.03, 0.32, 0.54); b.box('gruen', mx, ym + 0.525, z, R - L, 0.026, 0.56); b.box('gruen', mx, ym + 0.66, z, R - L - 0.06, 0.25, 0.4); b.box('gruen', mx, ym + 0.795, z, R - L - 0.02, 0.022, 0.46);
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const q = L + 0.05 + i * (R - L - 0.1) / 14; b.schraube('gruen', q, ym + 0.203, z + s * 0.29, [0, 1, 0], 0.011, 0.012); b.schraube('gruen', q, ym + 0.538, z + s * 0.262, [0, 1, 0], 0.009, 0.01); }
    for (let i = 0; i < 6; i++) {
      const cx = L + 0.15 + i * 0.228;
      // Schaulukendeckel am Kurbelgehäuse
      b.box('gruen', cx, ym + 0.36, z + 0.276, 0.17, 0.2, 0.016); for (const a of [-1, 1]) for (const c of [-1, 1]) b.schraube('eisen', cx + a * 0.068, ym + 0.36 + c * 0.082, z + 0.284, [0, 0, 1], 0.009, 0.009);
      if (i) b.box('gruen', cx - 0.114, ym + 0.36, z + 0.272, 0.022, 0.3, 0.02);
      // Zylinderkopf mit Ventildeckel, Einspritzdüse, Schrauben
      b.box('gruen', cx, ym + 0.86, z, 0.206, 0.11, 0.4); b.box('gruen', cx, ym + 0.95, z - 0.05, 0.16, 0.075, 0.21); b.box('gruen', cx, ym + 0.918, z - 0.05, 0.18, 0.012, 0.235); b.schraube('blech', cx, ym + 0.988, z - 0.05, [0, 1, 0], 0.016, 0.018);
      for (const a of [-1, 1]) for (const c of [-0.17, 0.1, 0.17]) b.schraube('eisen', cx + a * 0.082, ym + 0.915, z + c, [0, 1, 0], 0.013, 0.016);
      b.rohr('messing', [cx, ym + 0.91, z + 0.13], [cx, ym + 0.975, z + 0.13], 0.014, 0.011, 8); b.rohr('eisen', [cx, ym + 0.975, z + 0.13], [cx, ym + 0.99, z + 0.13], 0.008, 0.008, 6);
      // Einspritzleitung zur Pumpe
      const px = mx - 0.2 + i * 0.07; b.schlauch('blech', new THREE.CatmullRomCurve3([V3(px, ym + 0.735, z + 0.33), V3(px, ym + 0.82, z + 0.335), V3((px + cx) / 2, ym + 0.93 + i % 2 * 0.02, z + 0.3), V3(cx, ym + 1.03, z + 0.2), V3(cx, ym + 0.985, z + 0.13)]).getPoints(16), 0.0048, 6);
      b.rohr('messing', [px, ym + 0.70, z + 0.33], [px, ym + 0.74, z + 0.33], 0.011, 0.009, 6);
      // Auspuffstutzen zum Sammler
      b.bogen('rost', [[cx, ym + 0.86, z - 0.2], [cx, ym + 0.86, z - 0.32], [cx, ym + 0.93, z - 0.32]], 0.032, 0.06, 10); b.box('eisen', cx, ym + 0.86, z - 0.207, 0.1, 0.09, 0.014);
    }
    // Einspritzpumpe mit Regler, Filtern und Ölleitungen
    b.box('gruen', mx - 0.03, ym + 0.64, z + 0.33, 0.46, 0.12, 0.1); b.rohr('gruen', [mx - 0.26, ym + 0.625, z + 0.33], [mx - 0.42, ym + 0.625, z + 0.33], 0.058, 0.058, 18); b.box('gruen', mx + 0.28, ym + 0.63, z + 0.33, 0.14, 0.17, 0.12); b.box('gruen', mx, ym + 0.56, z + 0.31, 0.6, 0.02, 0.14);
    for (const s of [0, 0.13]) { b.rohr('gruen', [R - 0.16 + s, ym + 0.42, z + 0.36], [R - 0.16 + s, ym + 0.64, z + 0.36], 0.05, 0.05, 18); b.rohr('eisen', [R - 0.16 + s, ym + 0.64, z + 0.36], [R - 0.16 + s, ym + 0.67, z + 0.36], 0.056, 0.05, 18); b.schraube('eisen', R - 0.16 + s, ym + 0.67, z + 0.36, [0, 1, 0], 0.013, 0.018); }
    b.schlauch('messing', new THREE.CatmullRomCurve3([V3(R - 0.03, ym + 0.655, z + 0.36), V3(R, ym + 0.76, z + 0.36), V3(mx + 0.3, ym + 0.78, z + 0.38), V3(mx + 0.26, ym + 0.7, z + 0.34)]).getPoints(20), 0.008, 7);
    b.schlauch('gummi', new THREE.CatmullRomCurve3([V3(R - 0.16, ym + 0.43, z + 0.4), V3(R - 0.25, ym + 0.27, z + 0.42), V3(mx, ym + 0.23, z + 0.36), V3(L + 0.2, ym + 0.14, z + 0.3)]).getPoints(24), 0.013, 8);
    // Auspuffsammler, dickes Rohr mit Bögen und Flanschen zur Nordwand
    const ax = L + 0.35, ay = ym + 0.95, az = z - 0.34; b.rohr('rost', [L + 0.06, ay, az], [R - 0.06, ay, az], 0.058, 0.058, 16); for (const q of [L + 0.06, R - 0.06]) b.flansch('rost', q, ay, az, [1, 0, 0], 0.085, 6);
    b.bogen('eisen', [[ax, ay, az], [ax, h - 0.32, az], [ax, h - 0.32, r.z0 - 0.01]], 0.1, 0.24, 20, 10); b.flansch('eisen', ax, ay + 0.12, az, [0, 1, 0], 0.15, 8); b.flansch('eisen', ax, h - 0.6, az, [0, 1, 0], 0.15, 8); b.flansch('eisen', ax, h - 0.32, az - 0.34, [0, 0, 1], 0.15, 8); b.flansch('eisen', ax, h - 0.32, r.z0 + 0.03, [0, 0, 1], 0.17, 8, 0.05); b.box('eisen', ax, h - 0.11, (az + r.z0) / 2, 0.02, 0.22, 0.03); b.dazu('eisen', new THREE.TorusGeometry(0.108, 0.007, 6, 24), new THREE.Matrix4().makeTranslation(ax, h - 0.32, (az + r.z0) / 2));
    // Luftfilter
    b.rohr('eisen', [R - 0.3, ym + 1.0, z - 0.05], [R - 0.3, ym + 1.1, z - 0.05], 0.04, 0.04, 14); b.rohr('gruen', [R - 0.3, ym + 1.1, z - 0.05], [R - 0.3, ym + 1.3, z - 0.05], 0.12, 0.12, 24); b.rohr('gruen', [R - 0.3, ym + 1.3, z - 0.05], [R - 0.3, ym + 1.33, z - 0.05], 0.135, 0.11, 24); b.schraube('blech', R - 0.3, ym + 1.33, z - 0.05, [0, 1, 0], 0.015, 0.022); for (let i = 0; i < 3; i++) b.rohr('eisen', [R - 0.3, ym + 1.13 + i * 0.05, z - 0.05], [R - 0.3, ym + 1.137 + i * 0.05, z - 0.05], 0.123, 0.123, 24);
    // Vorn: Riemenscheiben, Lüfter, Kühler mit Rippen und Schläuchen
    b.rohr('eisen', [L - 0.02, ym + 0.3, z], [L - 0.08, ym + 0.3, z], 0.13, 0.13, 24); b.rohr('eisen', [L, ym + 0.72, z], [L - 0.08, ym + 0.72, z], 0.08, 0.08, 20); for (const s of [-1, 1]) b.schlauch('gummi', [V3(L - 0.05, ym + 0.3, z + s * 0.132), V3(L - 0.05, ym + 0.72, z + s * 0.082)], 0.008, 6);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box('eisen', L - 0.1, ym + 0.72 + Math.sin(a) * 0.13, z + Math.cos(a) * 0.13, 0.008, 0.2, 0.07, -a + Math.PI / 2, 0.35, 0); }
    const kx = d.x0 + 0.11; b.box('eisen', kx, ym + 0.07, z, 0.14, 0.1, 0.78); b.box('gruen', kx, ym + 1.0, z, 0.15, 0.12, 0.78); for (const s of [-1, 1]) b.box('gruen', kx, ym + 0.53, z + s * 0.37, 0.14, 0.84, 0.04); b.box('schwarz', kx, ym + 0.53, z, 0.06, 0.82, 0.7); for (let i = 0; i < 44; i++) b.box('blech', kx, ym + 0.13 + i * 0.0186, z, 0.085, 0.0022, 0.7); for (let i = 0; i < 8; i++) b.box('eisen', kx - 0.045, ym + 0.53, z - 0.31 + i * 0.0886, 0.009, 0.82, 0.01);
    b.rohr('messing', [kx, ym + 1.06, z], [kx, ym + 1.1, z], 0.035, 0.035, 14); b.schlauch('gummi', new THREE.CatmullRomCurve3([V3(kx + 0.05, ym + 1.0, z + 0.15), V3(L - 0.04, ym + 1.03, z + 0.12), V3(L + 0.06, ym + 0.93, z + 0.02)]).getPoints(14), 0.03, 12); b.schlauch('gummi', new THREE.CatmullRomCurve3([V3(kx + 0.05, ym + 0.12, z + 0.2), V3(L - 0.06, ym + 0.14, z + 0.24), V3(L + 0.05, ym + 0.3, z + 0.25)]).getPoints(14), 0.03, 12);
    // Schwungrad mit Zahnkranz und Schutzbügel, Stromerzeuger mit Rippen und Klemmenkasten
    b.rohr('eisen', [R + 0.03, ym + 0.42, z], [R + 0.13, ym + 0.42, z], 0.36, 0.36, 48); b.rohr('blech', [R + 0.055, ym + 0.42, z], [R + 0.08, ym + 0.42, z], 0.366, 0.366, 48); b.rohr('eisen', [R + 0.13, ym + 0.42, z], [R + 0.2, ym + 0.42, z], 0.13, 0.11, 24); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.schraube('blech', R + 0.13, ym + 0.42 + Math.sin(a) * 0.24, z + Math.cos(a) * 0.24, [1, 0, 0], 0.017, 0.016); }
    const gx = R + 0.62; b.rohr('gruen', [R + 0.2, ym + 0.42, z], [R + 0.26, ym + 0.42, z], 0.2, 0.33, 32); b.rohr('gruen', [R + 0.26, ym + 0.42, z], [R + 0.96, ym + 0.42, z], 0.32, 0.32, 40); b.rohr('gruen', [R + 0.96, ym + 0.42, z], [R + 1.02, ym + 0.42, z], 0.33, 0.27, 32); b.rohr('eisen', [R + 1.02, ym + 0.42, z], [R + 1.06, ym + 0.42, z], 0.09, 0.07, 20);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.sin(a) > 0.86) continue; b.box('gruen', gx - 0.01, ym + 0.42 + Math.sin(a) * 0.33, z + Math.cos(a) * 0.33, 0.6, 0.032, 0.009, -a + Math.PI / 2 + Math.PI / 2, 0, 0); }
    for (const q of [R + 0.27, R + 0.95]) b.rohr('gruen', [q - 0.012, ym + 0.42, z], [q + 0.012, ym + 0.42, z], 0.345, 0.345, 40); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; b.schraube('eisen', R + 1.0, ym + 0.42 + Math.sin(a) * 0.29, z + Math.cos(a) * 0.29, [1, 0, 0], 0.013, 0.014); }
    for (const s of [-1, 1]) b.box('gruen', gx, ym + 0.05, z + s * 0.25, 0.5, 0.1, 0.12); b.box('stahl', gx, ym + 0.88, z, 0.36, 0.26, 0.24); b.box('stahl', gx, ym + 0.88, z + 0.126, 0.33, 0.23, 0.012); b.schlauch('gummi', new THREE.CatmullRomCurve3([V3(gx + 0.18, ym + 0.82, z), V3(gx + 0.34, ym + 0.78, z), V3(gx + 0.44, ym + 0.4, z + 0.12), V3(gx + 0.42, y0 + 0.03, z + 0.42)]).getPoints(24), 0.017, 8);
  },
  schaltschrank(b, d) {
    kiste(b, 'stahl', d, 0.1, 2.0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.rohr('email', [d.x1, 1.75 - j * 0.22, d.z0 + 0.25 + i * 0.3], [d.x1 + 0.015, 1.75 - j * 0.22, d.z0 + 0.25 + i * 0.3], 0.075, 0.075, 16);
    for (let i = 0; i < 4; i++) b.box('eisen', d.x1 + 0.02, 1.2, d.z0 + 0.25 + i * 0.3, 0.04, 0.07, 0.03);
  },
  toepfe(b, d) {   // drei Filtertöpfe mit gewölbten Böden in einem Rahmen, verbunden durch Rohrbögen
    const x = (d.x0 + d.x1) / 2, p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([0.29 * Math.sin(a), 0.42 - 0.16 * Math.cos(a)]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([0.29 * Math.cos(a), 1.48 + 0.18 * Math.sin(a)]); }
    for (let i = 0; i < 3; i++) { const z = d.z0 + 0.4 + i * 0.8; b.drehkoerper('stahl', p, x, 0, z, 36); b.bogen('blech', [[x, 1.64, z], [x, 2.08, z], [x, 2.08, z + 0.2]], 0.055, 0.1, 14); b.flansch('eisen', x, 1.72, z, [0, 1, 0], 0.1, 6); b.bogen('blech', [[x, 0.28, z], [x, 0.12, z], [x - 0.24, 0.12, z], [x - 0.24, 0.12, z + 0.35]], 0.035, 0.07, 12); b.flansch('eisen', x, 0.235, z, [0, 1, 0], 0.07, 6, 0.018); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box('eisen', x + s * 0.3, 0.36, z + q * 0.22, 0.03, 0.72, 0.03); }
    for (const s of [-1, 1]) for (const y of [0.12, 0.7]) b.box('eisen', x + s * 0.32, y, (d.z0 + d.z1) / 2, 0.03, 0.05, d.z1 - d.z0 - 0.2);
    b.rohr('blech', [x, 2.08, d.z0 + 0.3], [x, 2.08, d.z1], 0.07, 0.07, 18);
  },
  luefter(b, d) {   // Lüfter mit Handkurbel für den Notbetrieb
    const [x, z] = mitte(d);
    beine(b, 'eisen', d, 0.6, 0.05, 0.1); kiste(b, 'blech', d, 0.6, 1.35, 0.05);
    b.rohr('blech', [x, 1.35, z], [x, 2.15, z], 0.16); b.rohr('eisen', [x, 0.95, d.z1 - 0.05], [x, 0.95, d.z1 + 0.14], 0.02); b.rohr('eisen', [x, 0.95, d.z1 + 0.14], [x + 0.22, 0.95, d.z1 + 0.14], 0.015); b.rohr('holz', [x + 0.22, 0.95, d.z1 + 0.12], [x + 0.22, 0.95, d.z1 + 0.26], 0.02);
  },
  tank(b, d) { const [x, z] = mitte(d); beine(b, 'eisen', d, 0.5, 0.05, 0.1); b.rohr('rohrgelb', [x, 0.5, z], [x, 1.7, z], 0.34, 0.34, 20); b.rohr('rohrgelb', [x, 1.7, z], [x, 2.3, z], 0.025); },
  werkbank(b, d) { kiste(b, 'holz', d, 0.8, 0.86); beine(b, 'eisen', d, 0.8, 0.05, 0.06); b.box('eisen', (d.x0 + d.x1) / 2, 0.95, d.z0 + 0.35, 0.14, 0.18, 0.22); },
  kueche(b, d) {   // Spüle mit Becken, Schränke mit Türen und Griffen
    const x = (d.x0 + d.x1) / 2, L = d.z1 - d.z0, n = 5; b.box('stahl', x - 0.01, 0.48, (d.z0 + d.z1) / 2, d.x1 - d.x0 - 0.04, 0.76, L); b.box('schwarz', x - 0.03, 0.05, (d.z0 + d.z1) / 2, d.x1 - d.x0 - 0.1, 0.1, L);
    for (let i = 0; i < n; i++) { const z = d.z0 + (i + 0.5) * L / n; b.box('stahl', d.x1 - 0.022, 0.48, z, 0.02, 0.72, L / n - 0.012); b.box('blech', d.x1 - 0.002, 0.74, z + 0.17, 0.014, 0.1, 0.012); }
    const b0 = d.z0 + 0.35, b1 = d.z0 + 0.85; b.box('blech', x, 0.915, (d.z0 + b0) / 2, d.x1 - d.x0, 0.03, b0 - d.z0); b.box('blech', x, 0.915, (b1 + d.z1) / 2, d.x1 - d.x0, 0.03, d.z1 - b1); for (const q of [-1, 1]) b.box('blech', x + q * 0.25, 0.915, (b0 + b1) / 2, 0.1, 0.03, b1 - b0); b.box('blech', x, 0.875, (b0 + b1) / 2, 0.4, 0.008, 0.5); for (const q of [-1, 1]) b.box('blech', x + q * 0.2, 0.9, (b0 + b1) / 2, 0.01, 0.05, 0.5); b.box('blech', x, 0.97, d.z1 - 0.01, d.x1 - d.x0, 0.1, 0.012);
  },
  herd(b, d) { kiste(b, 'eisen', d, 0, 0.85); const x = (d.x0 + d.x1) / 2; for (const z of [d.z0 + 0.5, d.z1 - 0.5]) b.rohr('blech', [x, 0.85, z], [x, 1.25, z], 0.24, 0.24, 18); },
  krankenbett(b, d) { const l = d.x0 + 0.025, r = d.x1 - 0.025; for (const [z, h] of [[d.z0 + 0.03, 1.05], [d.z1 - 0.03, 0.82]]) { b.bogen('gestell', [[l, 0.06, z], [l, h, z], [r, h, z], [r, 0.06, z]], 0.017, 0.1, 12, 8); b.rohr('gestell', [l, h - 0.2, z], [r, h - 0.2, z], 0.01, 0.01, 8); for (const q of [l, r]) b.rohr('gummi', [q - 0.012, 0.04, z], [q + 0.012, 0.04, z], 0.04, 0.04, 16); } liege(b, d, 0.46, false); },
  schrank(b, d) { kiste(b, 'stahl', d, 0.05, 1.9); },
  pult(b, d) {   // Tisch mit Geräten (Fernschreiber, Telefone) ohne Beschriftung
    kiste(b, 'holz', d, 0.72, 0.76); beine(b, 'eisen', d, 0.72, 0.04, 0.06);
    const n = Math.max(1, Math.floor((d.lang === 'x' ? d.x1 - d.x0 : d.z1 - d.z0) / 1.1));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = d.lang === 'x' ? d.x0 + (d.x1 - d.x0) * t : (d.x0 + d.x1) / 2, z = d.lang === 'x' ? (d.z0 + d.z1) / 2 : d.z0 + (d.z1 - d.z0) * t; if (i % 2) b.box('schwarz', x, 0.815, z, 0.2, 0.1, 0.2); else funkgeraet(b, x, 0.76, z, 0.48, 0.28, 0.34, d.lang === 'x' ? 0 : 1, d.lang === 'x' ? -1 : 0); }
  },
  rinne(b, d) { const [x, z, bx, bz] = mitte(d); b.box('email', x, 0.7, z, bx, 0.02, bz); for (const q of [-1, 1]) { b.box('email', x + q * (bx / 2 - 0.0125), 0.8, z, 0.025, 0.22, bz); b.box('email', x, 0.8, z + q * (bz / 2 - 0.0125), bx, 0.22, 0.025); } b.rohr('blech', [x, 0.71, z], [x, 0.714, z], 0.035, 0.035, 18); b.bogen('blech', [[x, 0.69, z], [x, 0.5, z], [d.x0 + 0.02, 0.5, z]], 0.022, 0.06, 12); b.rohr('eisen', [d.x0 + 0.05, 0, d.z0 + 0.2], [d.x0 + 0.05, 0.7, d.z0 + 0.2], 0.03); b.rohr('eisen', [d.x0 + 0.05, 0, d.z1 - 0.2], [d.x0 + 0.05, 0.7, d.z1 - 0.2], 0.03); b.rohr('rohrblau', [d.x0 + 0.04, 1.15, d.z0], [d.x0 + 0.04, 1.15, d.z1], 0.018); for (let i = 0; i < 4; i++) b.rohr('blech', [d.x0 + 0.04, 1.15, d.z0 + 0.35 + i * 0.7], [d.x0 + 0.16, 1.1, d.z0 + 0.35 + i * 0.7], 0.012); },
  kabinen(b, d) {   // zwei Toilettenkabinen als geschlossener Block
    const m = (d.x0 + d.x1) / 2;
    b.box('stahl', m, 1.05, d.z0 + 0.015, d.x1 - d.x0, 1.9, 0.03); for (const x of [d.x0 + 0.015, m]) b.box('stahl', x, 1.05, (d.z0 + d.z1) / 2, 0.03, 1.9, d.z1 - d.z0);
    for (const x of [(d.x0 + m) / 2, (m + d.x1) / 2]) b.box('eisen', x - 0.3, 1.0, d.z0 - 0.02, 0.03, 0.1, 0.03);
  },
  regal(b, d) {
    beine(b, 'stahl', d, 2.0, 0.04, 0.02); const [x, z, bx, bz] = mitte(d), rz = b.rz;
    for (let i = 0; i < 5; i++) { const y = 0.15 + i * 0.43; b.box('stahl', x, y, z, bx, 0.03, bz); for (let k = d.z0 + 0.25; k < d.z1 - 0.2; k += 0.5) {
        const w = rz(), t = bx - 0.12;
        if (w < 0.2) continue;
        if (w < 0.45) karton(b, x, y + 0.016, k, t, 0.24 + rz() * 0.06, 0.34 + rz() * 0.06, (rz() - 0.5) * 0.12);
        else if (w < 0.6) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.rohr('blech', [x - 0.09 + j * 0.18, y + 0.015, k - 0.13 + i * 0.13], [x - 0.09 + j * 0.18, y + 0.135 + (rz() > 0.6 ? 0.12 : 0), k - 0.13 + i * 0.13], 0.05, 0.05, 10);   // Konserven
        else if (w < 0.72) { b.box('gruen', x, y + 0.19, k, 0.16, 0.34, 0.3); b.rohr('gruen', [x, y + 0.36, k - 0.08], [x, y + 0.4, k - 0.08], 0.025); b.box('gruen', x, y + 0.385, k + 0.05, 0.03, 0.02, 0.14); }   // Kanister
        else if (w < 0.86) b.polster('leinen', x, y + 0.115, k, t, 0.2, 0.42, 0.075, (rz() - 0.5) * 0.15, (rz() - 0.5) * 0.08);   // Sack
        else { b.box('holz', x, y + 0.14, k, t, 0.25, 0.4); for (const s of [-1, 1]) b.box('holz', x + s * (t / 2 + 0.006), y + 0.14, k, 0.012, 0.05, 0.42); }   // Kiste
      } }
  },
  wassertank(b, d) { const z = (d.z0 + d.z1) / 2, r = (d.z1 - d.z0) / 2; b.rohr('stahl', [d.x0, 0.3 + r, z], [d.x1, 0.3 + r, z], r, r, 28); for (const x of [d.x0 + 0.6, d.x1 - 0.6]) b.box('beton', x, 0.3, z, 0.35, 0.6, 2 * r); b.rohr('rohrblau', [d.x0 + 0.4, 0.3 + r, d.z0 + 0.1], [d.x0 + 0.4, 0.3 + r, d.z0 - 0.3], 0.04); },
  sandfilter(b, d) { const w = 0.15; b.box('beton', (d.x0 + d.x1) / 2, 0.6, d.z0 + w / 2, d.x1 - d.x0, 1.2, w); b.box('beton', (d.x0 + d.x1) / 2, 0.6, d.z1 - w / 2, d.x1 - d.x0, 1.2, w); b.box('beton', d.x0 + w / 2, 0.6, (d.z0 + d.z1) / 2, w, 1.2, d.z1 - d.z0 - 2 * w); kiste(b, 'sand', d, 0, 1.05, w); b.rohr('blech', [d.x1 - 0.4, 1.05, d.z0 + 0.6], [d.x1 - 0.4, 2.2, d.z0 + 0.6], 0.12); },
  pumpe(b, d) { const [x, z] = mitte(d); kiste(b, 'beton', d, 0, 0.15); b.rohr('gruen', [x - 0.25, 0.4, z], [x + 0.25, 0.4, z], 0.2); b.rohr('rohrblau', [x, 0.4, z], [x, 2.2, z], 0.04); },
  bank(b, d) { kiste(b, 'holz', d, 0.42, 0.46); beine(b, 'eisen', d, 0.42, 0.03, 0.04); },
  tonne(b, d) { const [x, z, bx] = mitte(d); b.rohr('blech', [x, 0, z], [x, 0.6, z], bx / 2 - 0.02); },
  tor(b, d) {   // Tor am Tunnelende, einen Spalt offen: dahinter Tageslicht
    b.box('stahl', (d.x0 + d.x1) / 2 - 0.14, 1.25, d.z1 - 0.03, d.x1 - d.x0 - 0.28, 2.5, 0.06);
    for (const y of [0.5, 1.25, 2.0]) b.box('eisen', (d.x0 + d.x1) / 2 - 0.14, y, d.z1 + 0.01, d.x1 - d.x0 - 0.28, 0.08, 0.03);
    b.viereck('tag', [[d.x0, 0, d.z0 + 0.02], [d.x1, 0, d.z0 + 0.02], [d.x1, 2.5, d.z0 + 0.02], [d.x0, 2.5, d.z0 + 0.02]]);
  },
  drucktuer(b, d) {   // 20 cm dickes Blatt, Handrad und vier Hebelverschlüsse, steht offen
    const [x, z] = mitte(d), h = M.drucktuer.hoehe + 0.12, zi = d.z0;   // zi = Seite zum Durchgang hin
    b.box('drucktuer', x, h / 2, z, d.x1 - d.x0 + 0.1, h, M.drucktuer.blatt);
    b.handrad('eisen', x, 1.05, zi - 0.1, [0, 0, -1], 0.17, 6);
    b.rohr('eisen', [x, 1.05, zi], [x, 1.05, zi - 0.09], 0.025); b.flansch('eisen', x, 1.05, zi - 0.012, [0, 0, 1], 0.09, 6);
    for (const y of [0.45, 1.6]) for (const s of [-1, 1]) b.box('eisen', x + s * 0.3, y, zi - 0.03, 0.22, 0.05, 0.05);
    for (const y of [0.35, 1.55]) b.rohr('eisen', [d.x1 + 0.02, y - 0.12, z], [d.x1 + 0.02, y + 0.12, z], 0.035);   // Bänder
  },
  tuerblatt() {},   // bewegliche Türen baut baueTuer
};

// Feine Einrichtung: Kleinteile zu jedem Stück. Alles liegt innerhalb der Grundfläche oder flach an der Wand, darum ändert sich an der Berührung nichts.
const teller = (b, x, y, z, n = 1) => { for (let i = 0; i < n; i++) b.rohr('email', [x, y + i * 0.012, z], [x, y + 0.012 + i * 0.012, z], 0.07, 0.105, 14); };
const becher = (b, x, y, z) => { b.rohr('email', [x, y, z], [x, y + 0.08, z], 0.034, 0.04, 10); b.dazu('email', new THREE.TorusGeometry(0.022, 0.005, 5, 10), new THREE.Matrix4().makeTranslation(x + 0.045, y + 0.04, z)); };
const hocker = (b, x, z) => { b.box('holz', x, 0.45, z, 0.32, 0.03, 0.32); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('holz', x + sx * 0.12, 0.22, z + sz * 0.12, 0.035, 0.44, 0.035); };
const gestellStangen = (b, d, y) => {   // Längsholme und Querstangen eines Bettgestells
  for (const x of [d.x0 + 0.02, d.x1 - 0.02]) b.rohr('gestell', [x, y + 0.02, d.z0 + 0.02], [x, y + 0.02, d.z1 - 0.02], 0.014, 0.014, 8);
  for (const z of [d.z0 + 0.02, d.z1 - 0.02]) b.rohr('gestell', [d.x0 + 0.02, y + 0.3, z], [d.x1 - 0.02, y + 0.3, z], 0.012, 0.012, 8);
};
function kanister(b, x, y, z, ry = 0) {   // 20-Liter-Kanister mit geprägten Seiten, drei Griffen und Verschluss
  const m = (g, mat) => b.dazu(mat, g, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)), k = (bx, by, bz, px, py, pz) => { const g = new RoundedBoxGeometry(bx, by, bz, 2, Math.min(bx, by, bz) * 0.22); g.translate(px, py, pz); return g; };
  m(k(0.155, 0.43, 0.33, 0, 0.215, 0), 'gruen'); for (const s of [-1, 1]) { m(k(0.012, 0.3, 0.02, s * 0.078, 0.21, 0).rotateX(0), 'gruen'); const a = k(0.012, 0.36, 0.022, s * 0.078, 0, 0); a.rotateX(0.66); a.translate(0, 0.21, 0); m(a, 'gruen'); const c = k(0.012, 0.36, 0.022, s * 0.078, 0, 0); c.rotateX(-0.66); c.translate(0, 0.21, 0); m(c, 'gruen'); }
  for (const s of [-0.045, 0, 0.045]) { const g = new THREE.TorusGeometry(0.055, 0.007, 6, 14, Math.PI); g.scale(1, 0.7, 1); g.rotateY(Math.PI / 2); g.translate(s, 0.43, 0.03); m(g, 'gruen'); } const t = new THREE.CylinderGeometry(0.026, 0.03, 0.05, 14); t.rotateX(-0.5); t.translate(0, 0.445, -0.105); m(t, 'gruen'); m(k(0.06, 0.012, 0.07, 0, 0.475, -0.12), 'eisen');
}
// Pappkarton mit Klappen, Klebestreifen und eingedrückten Seiten
function karton(b, x, y, z, bx, h, bz, ry = 0) {
  const n = welle(saat++), m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), g = new RoundedBoxGeometry(bx, h, bz, 4, 0.006); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), e = 0.004 * n(X * 0.5 + Y * 0.7, Z * 0.5); p.setXYZ(i, X + e * Math.sign(X), Y + h / 2 + (Y > 0 ? e : 0), Z + e * Math.sign(Z)); } g.computeVertexNormals(); b.kasten('karton', g, [bx, h, bz], m);
  for (const s of [-1, 1]) { const k = new THREE.BoxGeometry(bx + 0.004, 0.004, bz / 2 - 0.002); k.rotateX(s * 0.025); k.translate(0, h + 0.005, s * bz / 4); b.kasten('karton', k, [bx, 0.004, bz / 2], m.clone()); } const t = new THREE.BoxGeometry(bx + 0.007, 0.0015, 0.05); t.translate(0, h + 0.009, 0); b.kasten('leinen', t, [bx, 0.0015, 0.05], m); const u = new THREE.BoxGeometry(0.0015, h * 0.3, 0.05); for (const s of [-1, 1]) { const w = u.clone(); w.translate(s * (bx / 2 + 0.004), h * 0.86, 0); b.kasten('leinen', w, [0.0015, h * 0.3, 0.05], m); }
}
// Funkgerät: Gehäuse mit Frontplatte (Richtung nx, nz), Skala, Knöpfe, Lautsprecher, Griffe. y = Unterkante
function funkgeraet(b, x, y, z, br, h, t, nx, nz) {
  const m = new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(x, y, z), k = (mat, X, Y, Z, a, c, e) => { const g = new THREE.BoxGeometry(a, c, e); b.kasten(mat, g, [a, c, e], new THREE.Matrix4().makeTranslation(X, Y, Z).premultiply(m)); }, rund = (mat, X, Y, Z, r, l, n = 18) => { const g = new THREE.CylinderGeometry(r * 0.88, r, l, n); g.rotateX(Math.PI / 2); g.translate(X, Y, Z + l / 2); b.dazu(mat, g, m); };
  const g = new RoundedBoxGeometry(br, h, t, 2, 0.008); g.translate(0, h / 2 + 0.012, 0); b.kasten('stahl', g, [br, h, t], m); for (const s of [-1, 1]) for (const q of [-1, 1]) k('gummi', s * (br / 2 - 0.04), 0.006, q * (t / 2 - 0.04), 0.03, 0.012, 0.03);
  const f = t / 2; k('zarge', 0, h / 2 + 0.012, f + 0.003, br - 0.025, h - 0.025, 0.007); k('schwarz', -br * 0.2, h * 0.72, f + 0.007, br * 0.48, h * 0.26, 0.004); k('papier', -br * 0.2, h * 0.72, f + 0.0095, br * 0.44, h * 0.2, 0.002); for (let i = 0; i < 21; i++) k('schwarz', -br * 0.2 + (i / 20 - 0.5) * br * 0.4, h * 0.70 + (i % 5 ? 0 : 0.004), f + 0.011, 0.0012, i % 5 ? 0.012 : 0.022, 0.001); k('rot', -br * 0.27, h * 0.72, f + 0.0115, 0.0018, h * 0.18, 0.001);
  rund('schwarz', br * 0.27, h * 0.7, f + 0.006, 0.036, 0.022, 28); rund('blech', br * 0.27, h * 0.7, f + 0.028, 0.02, 0.004, 24); for (let i = 0; i < 4; i++) { rund('schwarz', -br * 0.36 + i * br * 0.145, h * 0.36, f + 0.006, 0.015, 0.02); rund('blech', -br * 0.36 + i * br * 0.145, h * 0.17, f + 0.006, 0.006, 0.016, 10); } for (let i = 0; i < 8; i++) k('schwarz', br * 0.29, h * 0.13 + i * h * 0.04, f + 0.007, br * 0.24, 0.0045, 0.003); rund(b.rz() > 0.5 ? 'rot' : 'gruen', br * 0.42, h * 0.88, f + 0.006, 0.008, 0.008, 12);
  for (const s of [-1, 1]) { b.dazu('blech', new THREE.TorusGeometry(0.04, 0.005, 8, 14, Math.PI).rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2).rotateY(0).scale(0.4, 1, 1).translate(s * (br / 2), h * 0.5, 0), m); }
}
const FEIN = {
  spind(b, d) {
    const n = Math.round((d.x1 - d.x0) / 0.3), z = d.z0 - 0.003;
    for (let i = 0; i < n; i++) { const x = d.x0 + 0.15 + i * 0.3; for (const y of [1.6, 1.635, 1.67, 0.3, 0.335]) { b.box('gummi', x, y, z, 0.14, 0.009, 0.004); b.box('stahl', x, y + 0.009, z - 0.003, 0.15, 0.007, 0.011, 0.5); } b.box('eisen', x + 0.1, 1.0, z - 0.012, 0.014, 0.09, 0.024); b.box('email', x, 1.45, z, 0.07, 0.03, 0.004); }
    if (b.rz() > 0.3) karton(b, d.x0 + 0.35, 1.855, (d.z0 + d.z1) / 2, 0.5, 0.17, 0.32, 0.1); if (b.rz() > 0.5) b.box('leinen', d.x1 - 0.35, 1.93, (d.z0 + d.z1) / 2, 0.4, 0.15, 0.3, 0, -0.15);
  },
  tisch(b, d) {
    if (d.klein) { const [x, z] = mitte(d); becher(b, x - 0.2, 0.76, z); b.box('papier', x + 0.1, 0.763, z, 0.21, 0.004, 0.3, 0, 0.3); return; }
    const x = (d.x0 + d.x1) / 2;
    for (let z = d.z0 + 0.3; z < d.z1 - 0.2; z += 0.45) for (const s of [-1, 1]) { const w = b.rz(); if (w > 0.75) continue; teller(b, x + s * 0.22, 0.76, z); if (w > 0.25) becher(b, x + s * 0.1, 0.76, z + 0.14); if (w < 0.2) b.box('blech', x + s * 0.3, 0.763, z + 0.1, 0.016, 0.004, 0.17, 0, 0.2); }
    b.rohr('blech', [x, 0.76, (d.z0 + d.z1) / 2], [x, 0.9, (d.z0 + d.z1) / 2], 0.11, 0.12, 16); b.rohr('email', [x, 0.76, d.z0 + 0.45], [x, 0.94, d.z0 + 0.45], 0.06, 0.045, 12);
  },
  aggregat(b, d) {
    const [x, z] = mitte(d), gx = x + 0.94, ym = 0.37;
    for (const s of [-1, 1]) { b.rohr('email', [gx + s * 0.085, ym + 0.93, z + 0.132], [gx + s * 0.085, ym + 0.93, z + 0.142], 0.052, 0.052, 20); b.dazu('blech', new THREE.TorusGeometry(0.053, 0.005, 6, 24), new THREE.Matrix4().makeTranslation(gx + s * 0.085, ym + 0.93, z + 0.142)); b.box('gummi', gx + s * 0.085, ym + 0.945, z + 0.144, 0.004, 0.04, 0.002, 0, 0, s * 0.6); } b.box('rot', gx, ym + 0.82, z + 0.14, 0.035, 0.035, 0.02);
    for (let i = 0; i < 3; i++) kanister(b, d.x0 + 0.25 + i * 0.26, 0.25, d.z1 - 0.13, (b.rz() - 0.5) * 0.3);
    b.box('blech', x - 0.45, 0.262, z - 0.57, 1.2, 0.025, 0.2); b.box('gummi', d.x1 - 0.22, 0.37, d.z0 + 0.14, 0.36, 0.24, 0.2);   // Ölwanne, Batterie
    for (const s of [-1, 1]) { b.rohr('messing', [d.x1 - 0.22 + s * 0.1, 0.49, d.z0 + 0.14], [d.x1 - 0.22 + s * 0.1, 0.53, d.z0 + 0.14], 0.015, 0.015, 8); b.schlauch(s > 0 ? 'rot' : 'schwarz', new THREE.CatmullRomCurve3([V3(d.x1 - 0.22 + s * 0.1, 0.53, d.z0 + 0.14), V3(d.x1 - 0.3 + s * 0.12, 0.62, d.z0 + 0.2), V3(x + 0.5 + s * 0.05, 0.4, z - 0.4)]).getPoints(16), 0.008, 7); }
  },
  schaltschrank(b, d) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const y = 1.75 - j * 0.22, z = d.z0 + 0.25 + i * 0.3; b.dazu('eisen', new THREE.TorusGeometry(0.078, 0.008, 6, 18), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(d.x1 + 0.012, y, z)); b.box('gummi', d.x1 + 0.018, y + 0.012, z, 0.004, 0.06, 0.006, (b.rz() - 0.5) * 1.8); }
    for (let i = 0; i < 4; i++) { const z = d.z0 + 0.25 + i * 0.3; b.rohr('schwarz', [d.x1 + 0.04, 1.2, z], [d.x1 + 0.12, 1.26, z], 0.012, 0.018, 8); b.box('email', d.x1 + 0.003, 1.06, z, 0.004, 0.035, 0.12); b.dazu(i === 2 ? 'rot' : 'lampenglas', new THREE.SphereGeometry(0.018, 8, 6), new THREE.Matrix4().makeTranslation(d.x1 + 0.01, 1.4, z)); }
    b.box('eisen', d.x1 + 0.004, 0.6, (d.z0 + d.z1) / 2, 0.006, 0.7, 0.012); b.box('eisen', d.x1 + 0.02, 0.62, (d.z0 + d.z1) / 2 + 0.06, 0.03, 0.1, 0.02);
    for (let i = 0; i < 4; i++) b.rohr('eisen', [(d.x0 + d.x1) / 2, 2.0, d.z0 + 0.3 + i * 0.25], [(d.x0 + d.x1) / 2, 2.4, d.z0 + 0.3 + i * 0.25], 0.02, 0.02, 8);
  },
  toepfe(b, d) { const x = (d.x0 + d.x1) / 2; for (let i = 0; i < 3; i++) { const z = d.z0 + 0.4 + i * 0.8; for (const y of [0.4, 1.5]) b.rohr('eisen', [x, y, z], [x, y + 0.035, z], 0.305, 0.305, 18); b.rohr('email', [x - 0.295, 1.0, z], [x - 0.3, 1.0, z], 0.05, 0.05, 12); b.handrad(i % 2 ? 'rohrgelb' : 'rot', x - 0.12, 1.86, z, [-1, 0, 0], 0.055); b.rohr('messing', [x, 1.86, z], [x - 0.12, 1.86, z], 0.012, 0.012, 8); } },
  werkbank(b, d) {
    const x = (d.x0 + d.x1) / 2; b.box('holz', x, 0.3, (d.z0 + d.z1) / 2, d.x1 - d.x0 - 0.1, 0.025, d.z1 - d.z0 - 0.1);
    b.rohr('holz', [x - 0.1, 0.875, d.z0 + 0.8], [x + 0.14, 0.875, d.z0 + 0.9], 0.013, 0.013, 6); b.box('eisen', x + 0.15, 0.878, d.z0 + 0.905, 0.035, 0.035, 0.09, 0, 0.4);   // Hammer
    b.box('eisen', x - 0.05, 0.864, d.z0 + 1.15, 0.03, 0.008, 0.24, 0, -0.5); b.box('rot', x + 0.05, 0.91, d.z1 - 0.2, 0.2, 0.1, 0.34); b.rohr('blech', [x - 0.15, 0.86, d.z1 - 0.3], [x - 0.15, 0.95, d.z1 - 0.3], 0.045, 0.012, 10);
    b.box('gruen', x, 0.42, d.z0 + 0.4, 0.3, 0.2, 0.4);
  },
  kueche(b, d) {
    const z = d.z0 + 0.6, lang = d.z1 - d.z0; b.rohr('blech', [d.x0 + 0.06, 0.93, z], [d.x0 + 0.06, 1.2, z], 0.012, 0.012, 8); b.rohr('blech', [d.x0 + 0.06, 1.2, z], [d.x0 + 0.2, 1.17, z], 0.012, 0.012, 8);
    b.box('holz', d.x0 + 0.13, 1.5, (d.z0 + d.z1) / 2, 0.24, 0.03, lang - 0.3); for (const s of [0.2, lang - 0.2]) b.box('eisen', d.x0 + 0.1, 1.42, d.z0 + s, 0.2, 0.16, 0.02);
    for (let i = 0; i < 4; i++) teller(b, d.x0 + 0.13, 1.515, d.z0 + 0.4 + i * 0.25, 5 + (b.rz() * 5 | 0)); for (let i = 0; i < 6; i++) becher(b, d.x0 + 0.13, 1.515, d.z0 + 1.5 + i * 0.12);
    b.rohr('blech', [d.x0 + 0.3, 0.93, d.z1 - 0.5], [d.x0 + 0.3, 1.15, d.z1 - 0.5], 0.15, 0.16, 16); teller(b, d.x0 + 0.3, 0.93, d.z0 + 1.3, 3);
  },
  herd(b, d) { const x = (d.x0 + d.x1) / 2; for (const z of [d.z0 + 0.5, d.z1 - 0.5]) { b.rohr('blech', [x, 1.25, z], [x, 1.29, z], 0.25, 0.03, 18); b.rohr('schwarz', [x, 1.29, z], [x, 1.32, z], 0.02, 0.025, 8); for (const s of [-1, 1]) b.box('eisen', x, 1.15, z + s * 0.26, 0.1, 0.02, 0.04); } for (let i = 0; i < 4; i++) b.rohr('schwarz', [d.x0 - 0.02, 0.7, d.z0 + 0.3 + i * 0.45], [d.x0, 0.7, d.z0 + 0.3 + i * 0.45], 0.025, 0.025, 10); },
  schrank(b, d) {   // Zwei Türen mit Falz, Lüftungsschlitzen, Drehgriff; obenauf Karton und Dosen
    const [x, z, bx, bz] = mitte(d), laengs = bz > bx, r = raum(RAEUME.find(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1).name), v = x < (r.x0 + r.x1) / 2 ? 1 : -1, lang = laengs ? bz : bx, f = v > 0 ? d.x1 : d.x0;
    for (const s of [-1, 1]) { const m = z + s * lang / 4; b.box('stahl', f + v * 0.006, 1.0, m, 0.014, 1.74, lang / 2 - 0.014); b.box('stahl', f + v * 0.014, 1.0, m, 0.006, 1.5, lang / 2 - 0.16); for (const y of [1.62, 1.65, 1.68, 0.32, 0.35, 0.38]) { b.box('schwarz', f + v * 0.017, y, m, 0.003, 0.009, 0.2); b.box('stahl', f + v * 0.021, y + 0.01, m, 0.011, 0.007, 0.21, 0, 0, -v * 0.5); } for (const y of [0.3, 1.0, 1.7]) b.rohr('stahl', [f + v * 0.008, y - 0.04, z + s * (lang / 2 - 0.006)], [f + v * 0.008, y + 0.04, z + s * (lang / 2 - 0.006)], 0.01, 0.01, 10); }
    b.rohr('blech', [f + v * 0.012, 1.02, z + 0.05], [f + v * 0.045, 1.02, z + 0.05], 0.016, 0.014, 14); b.box('blech', f + v * 0.047, 1.0, z + 0.05, 0.012, 0.1, 0.022); b.rohr('messing', [f + v * 0.012, 0.92, z + 0.05], [f + v * 0.018, 0.92, z + 0.05], 0.011, 0.011, 12);
    for (let i = 0; i < 3; i++) b.rohr(i % 2 ? 'email' : 'blech', [x, 1.9, z + (i - 1) * 0.17], [x, 2.0 + i * 0.03, z + (i - 1) * 0.17], 0.042, 0.042, 18); karton(b, x, 1.9, z + lang * 0.32, bx - 0.1, 0.14, 0.3, 0.06);
  },
  pult(b, d) {
    const lang = d.lang === 'x', n = Math.max(1, Math.floor((lang ? d.x1 - d.x0 : d.z1 - d.z0) / 1.1));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = lang ? d.x0 + (d.x1 - d.x0) * t : (d.x0 + d.x1) / 2, z = lang ? (d.z0 + d.z1) / 2 : d.z0 + (d.z1 - d.z0) * t;
      if (i % 2) { b.box('schwarz', x, 0.9, z, 0.05, 0.035, 0.2); for (const s of [-1, 1]) b.rohr('schwarz', [x, 0.86, z + s * 0.085], [x, 0.9, z + s * 0.085], 0.03, 0.028, 8); b.rohr('email', [x + 0.06, 0.88, z], [x + 0.065, 0.885, z], 0.04, 0.04, 12); }   // Telefon: Hörer und Wählscheibe
      // Gerät: Knöpfe und Anzeige
      const px = lang ? x + 0.4 : x + 0.05, pz = lang ? z - 0.05 : z + 0.4; b.box('papier', px, 0.763, pz, 0.21, 0.006, 0.3, 0, b.rz() * 0.6); b.rohr('rot', [px + 0.15, 0.766, pz - 0.05], [px + 0.2, 0.766, pz + 0.1], 0.004, 0.004, 5);
    }
    const [x, z] = mitte(d); hocker(b, lang ? x - 0.5 : x + 0.05, lang ? z - 0.05 : z - 0.5); if (!d.frei) hocker(b, lang ? x + 0.6 : x + 0.05, lang ? z - 0.05 : z + 0.6);
    if (lang && !d.frei) {   // Vermittlungsschrank an der Wand: Reihen von Buchsen und ein paar Schnüre
      b.box('stahl', x, 1.25, d.z1 - 0.02, 2.2, 0.95, 0.07); for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) b.rohr('gummi', [x - 0.98 + i * 0.13, 1.6 - j * 0.11, d.z1 - 0.055], [x - 0.98 + i * 0.13, 1.6 - j * 0.11, d.z1 - 0.062], 0.014, 0.014, 6);
      for (let i = 0; i < 5; i++) { const a = x - 0.9 + b.rz() * 1.8, c = x - 0.9 + b.rz() * 1.8; b.rohr('schwarz', [a, 1.5, d.z1 - 0.07], [(a + c) / 2, 1.0, d.z1 - 0.12], 0.006, 0.006, 5); b.rohr('schwarz', [(a + c) / 2, 1.0, d.z1 - 0.12], [c, 1.3, d.z1 - 0.07], 0.006, 0.006, 5); }
    }
  },
  rinne(b, d) {   // Handtücher an der Stange, Wasserhähne, Eimer
    b.rohr('blech', [d.x0 + 0.05, 1.72, d.z0 + 0.1], [d.x0 + 0.05, 1.72, d.z1 - 0.1], 0.009, 0.009, 10);
    for (let i = 0; i < 3; i++) { const z0 = d.z0 + 0.25 + i * 0.6, br = 0.34, h = 0.46 + b.rz() * 0.1, n = welle(saat++); for (const [o, hh] of [[1, h], [-1, h * 0.8]]) b.flaeche('leinen', (u, v) => { const t = v * hh, k = Math.sin(u * 19 + i * 2 + n(u * 0.2, 0) * 2) * 0.012 * Math.min(1, t * 5); return [d.x0 + 0.05 + o * (0.011 + 0.006 * Math.min(1, t * 9)) + k, 1.72 + 0.011 * Math.max(0, 1 - t * 40) - t + n(u * 0.3, v * 0.2) * 0.004, (o > 0 ? z0 + br * (1 - u) : z0 + br * u) + Math.sin(t * 6 + i) * 0.006 * (u - 0.5)]; }, 26, 14, br, hh); }
    const ex = d.x1 - 0.1, ez = d.z1 + 0.3; b.drehkoerper('blech', [[0, 0.01], [0.125, 0.0], [0.13, 0.02], [0.158, 0.29], [0.166, 0.3], [0.158, 0.302], [0.15, 0.28], [0.122, 0.03], [0, 0.03]], ex, 0, ez, 30); b.schlauch('blech', new THREE.CatmullRomCurve3([V3(ex, 0.285, ez - 0.16), V3(ex + 0.12, 0.2, ez - 0.13), V3(ex + 0.17, 0.17, ez), V3(ex + 0.12, 0.2, ez + 0.13), V3(ex, 0.285, ez + 0.16)]).getPoints(18), 0.004, 6);
  },
  kabinen(b, d) { const m = (d.x0 + d.x1) / 2, B = (d.x1 - d.x0) / 2; for (const x of [(d.x0 + m) / 2, (m + d.x1) / 2]) { b.box('schwarz', x, 1.05, d.z0 - 0.001, 0.72, 1.86, 0.004); b.box('stahl', x, 1.05, d.z0 - 0.009, 0.7, 1.84, 0.022); for (const y of [0.35, 1.05, 1.75]) b.rohr('eisen', [x + 0.36, y - 0.05, d.z0 - 0.018], [x + 0.36, y + 0.05, d.z0 - 0.018], 0.011, 0.011, 12); b.box('blech', x - 0.29, 1.03, d.z0 - 0.022, 0.05, 0.15, 0.006); b.bogen('blech', [[x - 0.29, 1.06, d.z0 - 0.022], [x - 0.29, 1.06, d.z0 - 0.06], [x - 0.19, 1.06, d.z0 - 0.06]], 0.009, 0.02, 10); for (let i = 0; i < 5; i++) { b.box('schwarz', x, 1.72 + i * 0.03, d.z0 - 0.021, 0.3, 0.01, 0.003); b.box('stahl', x, 1.731 + i * 0.03, d.z0 - 0.026, 0.31, 0.008, 0.012, -0.5); } } for (const x of [d.x0 + 0.04, m, d.x1 - 0.04]) b.box('stahl', x, 1.0, d.z0 - 0.004, 0.06, 2.0, 0.026); b.box('stahl', m, 2.0, d.z0 - 0.004, 2 * B, 0.05, 0.03); },
  wassertank(b, d) {
    const z = (d.z0 + d.z1) / 2, r = (d.z1 - d.z0) / 2, y = 0.3 + r, mx = (d.x0 + d.x1) / 2;
    for (const x of [d.x0 + 0.6, mx, d.x1 - 0.6]) b.rohr('eisen', [x - 0.03, y, z], [x + 0.03, y, z], r + 0.008, r + 0.008, 28);
    b.rohr('stahl', [mx, y + r - 0.05, z], [mx, y + r + 0.08, z], 0.24, 0.24, 18); b.rohr('eisen', [mx, y + r + 0.08, z], [mx, y + r + 0.1, z], 0.27, 0.27, 18);
    b.rohr('email', [d.x0 + 1.2, y - 0.5, d.z0 + 0.03], [d.x0 + 1.2, y + 0.5, d.z0 + 0.03], 0.012, 0.012, 6); for (const s of [-1, 1]) b.box('eisen', d.x0 + 1.2, y + s * 0.5, d.z0 + 0.04, 0.04, 0.03, 0.05);
    b.handrad('rot', d.x0 + 0.4, y + 0.12, d.z0 - 0.2, [0, 1, 0], 0.08);
  },
  sandfilter(b, d) { b.box('eisen', d.x0 + 0.3, 1.215, (d.z0 + d.z1) / 2, 0.5, 0.03, d.z1 - d.z0); b.rohr('holz', [d.x0 + 0.5, 1.07, d.z0 + 0.5], [d.x0 + 0.9, 1.5, d.z0 + 0.3], 0.018, 0.018, 6); b.box('blech', d.x0 + 0.48, 1.06, d.z0 + 0.52, 0.2, 0.02, 0.24, 0.3); },
  pumpe(b, d) { const [x, z] = mitte(d); b.rohr('eisen', [x + 0.25, 0.4, z], [x + 0.3, 0.4, z], 0.23, 0.23, 14); b.box('gruen', x - 0.1, 0.2, z, 0.5, 0.1, 0.3); b.handrad('rot', x, 1.3, z + 0.09, [0, 0, 1], 0.07); b.rohr('eisen', [x, 1.3, z], [x, 1.3, z + 0.08], 0.012, 0.012, 6); b.rohr('eisen', [x, 1.22, z], [x, 1.38, z], 0.055, 0.055, 10); },
  bank(b, d) { const [x, z] = mitte(d); for (let i = 0; i < 2; i++) { for (const q of [-0.06, 0.06]) { const Z = z - 0.4 + i * 0.8 + q; b.schlauch('gummi', [V3(x - 0.06, 0.47, Z), V3(x - 0.055, 0.6, Z), V3(x - 0.06, 0.78, Z)], 0.052, 16); b.polster('gummi', x + 0.0, 0.505, Z, 0.25, 0.085, 0.092, 0.04); } } for (const o of [-0.45, 0.02]) b.flaeche('leinen', (u, v) => [d.x0 + 0.03 + Math.abs(Math.sin(u * 14 + o)) * 0.035 * (0.4 + v) + 0.04 * Math.sin(u * Math.PI), 1.92 - v * 0.95 - Math.abs(u - 0.5) * 0.16 * (1 - v), z + o + 0.43 * (0.5 + (0.5 - u) * (0.35 + 0.65 * Math.min(1, v * 3 + 0.2)))], 30, 20, 0.5, 0.95); },   // Gummistiefel, Schutzmäntel am Haken
  tonne(b, d) { const [x, z, bx] = mitte(d); b.rohr('eisen', [x, 0.58, z], [x, 0.6, z], bx / 2, bx / 2, 14); },
  drucktuer(b, d) { const [x, z] = mitte(d); b.box('gummi', x, (M.drucktuer.hoehe + 0.12) / 2, d.z0 - 0.002, d.x1 - d.x0 + 0.02, M.drucktuer.hoehe + 0.04, 0.006); b.box('drucktuer', x, (M.drucktuer.hoehe + 0.12) / 2, d.z0 - 0.006, d.x1 - d.x0 - 0.06, M.drucktuer.hoehe - 0.04, 0.012); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.rohr('eisen', [x + s * 0.4, 0.2 + i * 0.32, d.z1], [x + s * 0.4, 0.2 + i * 0.32, d.z1 + 0.012], 0.014, 0.014, 6); },
};

// Dinge an Wänden und Decken: Schalter mit Leitung zur Lampe, Überdruckventile, Feuerlöscher, Ventile, Abläufe
function wandDinge(b) {
  for (const p of DURCHGAENGE.filter(p => p.raum)) {
    const r = raum(p.raum), zw = p.seite < 0 ? p.z0 - 0.012 : p.z1 + 0.012, x = p.x1 + 0.22, h = r.h - 0.012;
    b.box('schwarz', x, 1.3, zw, 0.07, 0.07, 0.03); b.rohr('email', [x, 1.3, zw + p.seite * 0.015], [x, 1.3, zw + p.seite * 0.03], 0.012, 0.01, 8);
    b.rohr('korb', [x, 1.335, zw], [x, h, zw], 0.009, 0.009, 6); let von = [x, zw];
    for (const l of LAMPEN.filter(l => l.raum === p.raum).sort((a, c) => (a.z - c.z) * p.seite)) { b.rohr('korb', [von[0], h, von[1]], [von[0], h, l.z], 0.009, 0.009, 6); b.rohr('korb', [von[0], h, l.z], [l.x, h, l.z], 0.009, 0.009, 6); von = [von[0], l.z]; }
    // Überdruckventil an der Rückwand des Raums
    const zr = p.seite < 0 ? r.z0 : r.z1, mx = (r.x0 + r.x1) / 2 + 1.1; b.rohr('eisen', [mx, 2.05, zr], [mx, 2.05, zr - p.seite * 0.05], 0.13, 0.13, 16); b.rohr('blech', [mx, 2.05, zr - p.seite * 0.05], [mx, 2.05, zr - p.seite * 0.07], 0.1, 0.1, 16); b.box('eisen', mx, 2.05, zr - p.seite * 0.08, 0.03, 0.2, 0.02);
  }
  const g = raum('gang'), hg = g.h - 0.012; b.rohr('korb', [g.x0, hg, 0.12], [g.x1, hg, 0.12], 0.012, 0.012, 6); b.rohr('korb', [g.x0, hg, 0.16], [g.x1, hg, 0.16], 0.009, 0.009, 6);
  for (const x of [10.6, 21.4]) { b.rohr('rot', [x, 0.75, -0.72], [x, 1.2, -0.72], 0.07, 0.07, 12); b.rohr('rot', [x, 1.2, -0.72], [x, 1.26, -0.72], 0.07, 0.025, 12); b.rohr('schwarz', [x, 1.26, -0.72], [x, 1.31, -0.72], 0.02, 0.02, 8); b.box('schwarz', x + 0.06, 1.3, -0.72, 0.1, 0.015, 0.02); b.box('eisen', x, 1.0, -0.79, 0.1, 0.04, 0.02); }   // Feuerlöscher
  for (const x of [15.6, 27.6]) { b.rohr('rot', [x, 0, 0.66], [x, 0.3, 0.66], 0.11, 0.14, 14); b.box('sand', x, 0.285, 0.66, 0.2, 0.02, 0.2); }   // Löschsandeimer
  for (const [x, z, mat] of [[8.2, -0.62, 'rohrblau'], [18.8, -0.62, 'rohrblau'], [14.2, -0.5, 'rohrrot'], [24.6, -0.5, 'rohrrot']]) { b.rohr('eisen', [x, 2.2, z], [x, 2.08, z], 0.012, 0.012, 6); b.handrad(mat, x, 2.06, z, [0, -1, 0], 0.062); b.rohr('eisen', [x - 0.05, 2.2 + (mat === 'rohrrot' ? 0.02 : 0), z], [x + 0.05, 2.2 + (mat === 'rohrrot' ? 0.02 : 0), z], 0.058, 0.058, 10); }   // Schieber
  for (let x = g.x0 + 3; x < g.x1; x += 6) for (const [z, y, r] of [[-0.62, 2.2, 0.052], [-0.5, 2.22, 0.042]]) b.flansch('eisen', x, y, z, [1, 0, 0], r * 1.35, 6);   // Flansche
  for (const [x, z] of [[1.5, -2.9], [9.4, 3.3], [1.5, 0.6]]) b.rohr('eisen', [x, 0.001, z], [x, 0.006, z], 0.09, 0.09, 14);   // Bodenabläufe
  const t = raum('tunnel'); for (const [y, r, mat] of [[2.25, 0.03, 'eisen'], [2.12, 0.02, 'rohrblau']]) { b.rohr(mat, [t.x0 + 0.06, y, t.z0 + 0.2], [t.x0 + 0.06, y, t.z1], r, r, 8); for (let z = t.z0 + 1; z < t.z1; z += 2) b.box('eisen', t.x0 + 0.03, y, z, 0.06, r * 2 + 0.03, 0.03); }
  b.rohr('korb', [t.x0 + 1, t.h - 0.012, t.z0 + 0.3], [t.x0 + 1, t.h - 0.012, t.z1], 0.012, 0.012, 6);
  // Technikraum: Rohre an Nord- und Westwand, Bodenrost vor dem Aggregat (Zielbild 3)
  const k = raum('technik'), zn = k.z0 + 0.07;
  for (const [y, r, mat, x0, x1] of [[2.2, 0.035, 'rohrgelb', 5.2, 8.4], [2.05, 0.05, 'eisen', 5.2, 9.2], [1.88, 0.03, 'rohrrot', 5.6, 8.4], [1.74, 0.025, 'rohrblau', 5.2, 8.0]]) { b.rohr(mat, [x0, y, zn], [x1, y, zn], r, r, 10); for (let x = x0 + 0.4; x < x1; x += 1.3) b.box('eisen', x, y, zn - 0.035, 0.03, r * 2 + 0.03, 0.07); b.rohr(mat, [x0, y, zn], [x0, y - 0.9 - r * 6, zn], r, r, 10); }
  for (const [x, mat] of [[6.4, 'rot'], [7.3, 'rohrgelb']]) { b.handrad(mat, x, 1.88, zn + 0.1, [0, 0, 1], 0.075); b.rohr('messing', [x - 0.05, 1.88, zn], [x + 0.05, 1.88, zn], 0.045, 0.045, 12); b.rohr('messing', [x, 1.88, zn], [x, 1.88, zn + 0.06], 0.026, 0.02, 12); b.rohr('eisen', [x, 1.88, zn], [x, 1.88, zn + 0.09], 0.012, 0.012, 6); }
  for (const [z, r, mat] of [[-7.6, 0.04, 'eisen'], [-7.4, 0.025, 'rohrgelb'], [-7.25, 0.025, 'rohrrot']]) { b.rohr(mat, [k.x0 + 0.06, 0, z], [k.x0 + 0.06, k.h, z], r, r, 10); b.box('eisen', k.x0 + 0.03, 1.5, z, 0.06, 0.03, r * 2 + 0.03); }
  b.box('schwarz', 6.8, 0.003, -4.4, 2.36, 0.005, 0.46); for (const q of [-1, 1]) { b.box('rost', 6.8, 0.01, -4.4 + q * 0.24, 2.42, 0.02, 0.03); b.box('rost', 6.8 + q * 1.2, 0.01, -4.4, 0.03, 0.02, 0.5); } for (let i = 1; i < 60; i++) b.box('rost', 5.6 + i * 0.04, 0.011, -4.4, 0.0085, 0.016, 0.46); for (let i = 1; i < 10; i++) b.box('rost', 6.8, 0.014, -4.64 + i * 0.048, 2.38, 0.0085, 0.0085);
  const s = raum('schleuse'); for (let i = 0; i < 5; i++) b.box('eisen', s.x0 + 0.9 + i * 0.3, 1.6, s.z1 - 0.02, 0.02, 0.04, 0.05);   // Haken in der Schleuse
}

// Zurückgelassenes in den Schlafräumen: Koffer, Stiefel, Handtücher, Mäntel, Bücher
function koffer(b, x, y, z, bx, h, bz, ry = 0) {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), k = (mat, X, Y, Z, a, c, e, r = 0.012) => { const g = new RoundedBoxGeometry(a, c, e, 2, Math.min(r, Math.min(a, c, e) * 0.45)); g.translate(X, Y, Z); b.kasten(mat, g, [a, c, e], m); };
  k('koffer', 0, h * 0.31, 0, bx, h * 0.61, bz, 0.02); k('koffer', 0, h * 0.81, 0, bx + 0.004, h * 0.37, bz + 0.004, 0.02); k('schwarz', 0, h * 0.62, 0, bx + 0.002, 0.006, bz + 0.002, 0.002);
  for (const sx of [-1, 1]) { k('blech', sx * bx * 0.3, h * 0.62, bz / 2 + 0.004, 0.035, 0.05, 0.008, 0.003); for (const sz of [-1, 1]) for (const Y of [0.03, h - 0.03]) k('schwarz', sx * (bx / 2 - 0.022), Y, sz * (bz / 2 - 0.022), 0.052, 0.066, 0.052, 0.012); }
  const griff = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-0.06, h * 0.5, bz / 2 + 0.002), V3(-0.05, h * 0.5, bz / 2 + 0.03), V3(0.05, h * 0.5, bz / 2 + 0.03), V3(0.06, h * 0.5, bz / 2 + 0.002)]), 14, 0.008, 8); b.dazu('schwarz', griff, m);
}
function stiefel(b, x, z, ry) { const c = Math.cos(ry), s = Math.sin(ry), P = (a, q) => [x + a * c + q * s, z - a * s + q * c]; for (const q of [-0.065, 0.065]) { const [ax, az] = P(-0.06, q), [bx, bz] = P(0.01, q * 1.15); b.schlauch('gummi', [V3(ax, 0.02, az), V3(ax, 0.15, az), V3(ax - 0.006 * c, 0.33, az + 0.01 * q)], 0.05, 16); b.polster('gummi', bx, 0.045, bz, 0.25, 0.085, 0.09, 0.04, ry); } }
function haengt(b, mat, x, y, z, br, lang, dick = 0.012) {   // Tuch über einer Querstange (Stange längs x)
  const n = welle(saat++); for (const [o, L] of [[1, lang], [-1, lang * 0.7]]) b.flaeche(mat, (u, v) => { const t = v * L, q = o > 0 ? u : 1 - u; return [x + (q - 0.5) * br + Math.sin(t * 6) * 0.006 * (q - 0.5), y + dick * Math.max(0, 1 - t * 30) - t + n(q * 0.3, v * 0.2) * 0.005, z + o * (dick + 0.005 * Math.min(1, t * 9) + Math.abs(Math.sin(q * 17 + n(q * 0.3, 0) * 2)) * 0.012 * Math.min(1, t * 4))]; }, 26, 14, br, L);
}
function mantel(b, x, y, z, mat) {   // Mantel am Haken, Wand liegt bei z
  const n = welle(saat++); b.rohr('eisen', [x, y + 0.02, z], [x, y + 0.02, z + 0.06], 0.007, 0.007, 8);
  b.flaeche(mat, (u, v) => { const q = u * 2 - 1, br = 0.075 + 0.15 * Math.min(1, Math.sqrt(v * 9)) + 0.07 * v; return [x + q * br, y + 0.02 - v * 1.02 - Math.abs(q) * 0.045 * (1 - v), z + 0.012 + (1 - q * q) * (0.05 + 0.05 * Math.sqrt(v)) + Math.abs(Math.sin(q * 6 + n(q * 0.2, v * 0.1) * 1.5)) * 0.022 * (0.3 + v)]; }, 44, 26, 0.6, 1.02);
  for (const s of [-1, 1]) b.flaeche(mat, (u, v) => {   // Ärmel: wächst aus der Schulter heraus und hängt leicht nach vorn
    const a = u * Math.PI * 2, r = (0.03 + 0.03 * Math.min(1, v * 6)) * (1 - v * 0.18), auf = Math.min(1, v * 3.5), X = x + s * (0.15 + 0.085 * Math.sin(auf * Math.PI / 2) + v * 0.02); return [X + Math.cos(a) * r, y - 0.1 - v * 0.62 + Math.cos(a) * s * -0.03 * (1 - auf) + n(u * 0.2, v * 0.3) * 0.004, z + 0.068 + v * 0.02 + Math.sin(-a) * r * (0.85 + 0.12 * Math.sin(v * 15 + n(0, v) * 2))]; }, 18, 26, 0.34, 0.62);
  for (let i = 0; i < 4; i++) b.rohr('schwarz', [x + 0.02, y - 0.3 - i * 0.14, z + 0.115 + i * 0.006], [x + 0.02, y - 0.3 - i * 0.14, z + 0.13 + i * 0.006], 0.011, 0.011, 12);
}
function zurueckgelassen(b) {
  for (const [name, t] of [['schlaf1', 0], ['schlaf2', 1]]) {
    const r = raum(name), betten = DINGE.filter(d => d.typ === 'bett' && d.x0 > r.x0 && d.x1 < r.x1), L = betten.filter(d => d.x0 < r.x0 + 1), R = betten.filter(d => d.x0 > r.x0 + 1), m = (r.x0 + r.x1) / 2;
    koffer(b, L[1 + t].x1 - 0.2, 0, L[1 + t].z0 + 1.2, 0.58, 0.17, 0.4, Math.PI / 2 + 0.08); koffer(b, R[2 - t].x0 + 0.17, 0, R[2 - t].z0 + 0.8, 0.52, 0.16, 0.36, -Math.PI / 2 - 0.12); koffer(b, m + (t ? -0.62 : 0.66), 0, r.z0 + 0.34, 0.5, 0.18, 0.34, 0.3);
    stiefel(b, L[2 - t].x1 + 0.2, L[2 - t].z0 + 1.5, t ? 0.3 : -0.2); stiefel(b, R[1].x0 - 0.2, R[1].z0 + 1.0, Math.PI + 0.25);
    for (const [d, y, x, mat, br] of [[L[2], 1.76, 0.02, t ? 'stoffblau' : 'handtuch', 0.36], [R[2], 1.16, -0.05, 'handtuch', 0.38], [R[1], 1.76, 0.03, t ? 'handtuch' : 'stoffblau', 0.4]]) haengt(b, mat, (d.x0 + d.x1) / 2 + x, y + 0.012, d.z1 - 0.03, br, 0.42);
    mantel(b, m - 0.95, 1.78, r.z0, t ? 'leinen' : 'stoffblau'); mantel(b, m + 0.72, 1.78, r.z0, t ? 'stoffblau' : 'leinen');
    for (let i = 0; i < 3; i++) b.box(['koffer', 'stoffblau', 'papier'][i], m - 0.24 + i * 0.008, 0.775 + i * 0.03, r.z0 + 0.42, 0.13, 0.028, 0.19, 0, 0.2 + i * 0.25);
  }
}
// Stahlzargen in allen Raumtüren: Rahmen auf beiden Wandseiten, Futter in der Laibung, Schwelle
function zargen(b) {
  for (const p of DURCHGAENGE.filter(p => p.achse === 'z')) {
    const s = p.seite ?? -1, za = s < 0 ? p.z1 : p.z0, zi = s < 0 ? p.z0 : p.z1, zm = (p.z0 + p.z1) / 2, t = p.z1 - p.z0, xm = (p.x0 + p.x1) / 2, B = p.x1 - p.x0, h = p.h;
    for (const [z, r, dick, br] of [[za, -s, 0.034, 0.1], [zi, s, 0.014, 0.075]]) {   // Gangseite kräftig, Raumseite flach (dort schlägt das Blatt an)
      for (const [x, o] of [[p.x0, -1], [p.x1, 1]]) b.box('zarge', x + o * br / 2, (h + br) / 2, z + r * dick / 2, br, h + br, dick);
      b.box('zarge', xm, h + br / 2, z + r * dick / 2, B, br, dick);
      if (dick > 0.02) { for (const o of [-1, 1]) for (let i = 0; i < 6; i++) b.schraube('zarge', xm + o * (B / 2 + br * 0.55), 0.18 + i * 0.33, z + r * dick, [0, 0, r], 0.011, 0.006); }
    }
    for (const [x, o] of [[p.x0, 1], [p.x1, -1]]) { b.box('zarge', x + o * 0.003, h / 2, zm, 0.006, h, t); b.box('zarge', x + o * 0.014, h / 2, zi - s * 0.05, 0.028, h, 0.05); b.box('gummi', x + o * 0.02, h / 2, zi - s * 0.021, 0.014, h - 0.03, 0.01); }
    b.box('zarge', xm, h - 0.003, zm, B, 0.006, t); b.box('zarge', xm, h - 0.014, zi - s * 0.05, B, 0.028, 0.05); b.box('eisen', xm, 0.006, zm, B, 0.012, t + 0.03);
  }
}
// Abgeplatzte Farbe und Putzkrümel auf dem Boden, dicht an den Wänden
function splitter(b) {
  const r = zufall(77); for (const q of RAEUME) { const um = 2 * (q.x1 - q.x0 + q.z1 - q.z0); for (let i = 0; i < um * 9; i++) {
    let t = r() * um; const ab = r() ** 2.5 * 0.38 + 0.008, lx = q.x1 - q.x0, lz = q.z1 - q.z0; let x, z; if (t < lx) { x = q.x0 + t; z = q.z0 + ab; } else if ((t -= lx) < lx) { x = q.x0 + t; z = q.z1 - ab; } else if ((t -= lx) < lz) { x = q.x0 + ab; z = q.z0 + t; } else { x = q.x1 - ab; z = q.z0 + t - lz; }
    const gr = 0.004 + r() ** 3 * 0.028, n = 4 + (r() * 3 | 0), dreh = r() * 6, kipp = (r() - 0.5) * 0.5, P = [[0, 0]]; for (let k = 0; k < n; k++) { const a = dreh + k / n * 6.283, w = gr * (0.55 + r() * 0.6); P.push([Math.cos(a) * w, Math.sin(a) * w]); }
    const y = 0.002 + gr * 0.25 * Math.abs(kipp), pos = P.flatMap(([a, c]) => [x + a, y + a * kipp * 0.5 + (r()) * gr * 0.12, z + c]), idx = []; for (let k = 1; k <= n; k++) idx.push(0, k % n + 1, k);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flat(), 2)); g.setIndex(idx); g.computeVertexNormals(); b.dazu('splitter', g);
  } }
}
// Ein Türblatt in eigenen Koordinaten: Band bei x = 0, Blatt nach +x, zugeklappt. s = Seite des Raums (-1 Norden, 1 Süden).
// Schweres Stahlblatt (5,5 cm) mit umlaufendem Falz, Füllung, drei Bändern und doppeltem Hebelverschluss.
export function baueTuer(b, t) {
  const s = t.seite, z = s * 0.034, x0 = 0.022, w = t.breite - 0.012, m = (x0 + w) / 2, B = w - x0, H = 1.925, a = -s, aussen = z + a * 0.026, innen = z + s * 0.026;
  b.box('zarge', m, H / 2 + 0.014, z, B, H, 0.052);
  for (const [f, r] of [[aussen, a], [innen, s]]) {   // aufgesetzte Rahmen und Querriegel auf beiden Seiten
    for (const q of [x0 + 0.055, w - 0.055]) b.box('zarge', q, H / 2 + 0.014, f + r * 0.003, 0.09, H - 0.03, 0.012); for (const y of [0.09, 1.0, H - 0.05]) b.box('zarge', m, y, f + r * 0.003, B - 0.2, 0.1, 0.012);
    for (const y of [0.1, 0.42, 0.74, 1.28, 1.58, H - 0.06]) for (const q of [x0 + 0.055, w - 0.055]) b.rohr('zarge', [q, y, f + r * 0.009], [q, y, f + r * 0.014], 0.011, 0.007, 10);
    // Verschluss: Kasten, zwei Hebel, Schild
    b.box('eisen', w - 0.12, 1.0, f + r * 0.016, 0.2, 0.17, 0.02); for (const y of [0.955, 1.045]) { b.rohr('eisen', [w - 0.06, y, f + r * 0.02], [w - 0.06, y, f + r * 0.062], 0.017, 0.015, 14); b.bogen('blech', [[w - 0.06, y, f + r * 0.055], [w - 0.27, y, f + r * 0.055], [w - 0.3, y, f + r * 0.03]], 0.0105, 0.03, 10); } for (const q of [-1, 1]) for (const c of [-1, 1]) b.schraube('eisen', w - 0.12 + q * 0.085, 1.0 + c * 0.07, f + r * 0.026, [0, 0, r], 0.007, 0.004);
  }
  for (const y of [0.28, 0.98, 1.68]) { b.rohr('eisen', [0.004, y - 0.075, innen], [0.004, y + 0.075, innen], 0.017, 0.017, 14); b.rohr('blech', [0.004, y + 0.075, innen], [0.004, y + 0.086, innen], 0.013, 0.009, 10); b.box('eisen', 0.085, y, innen + s * 0.012, 0.17, 0.06, 0.01); for (const q of [0.07, 0.14]) b.schraube('eisen', q, y, innen + s * 0.017, [0, 0, s], 0.01, 0.006); }
  b.box('gummi', m, 0.016, z, B - 0.02, 0.02, 0.03);
}

export function baueDinge(b) {
  for (const d of DINGE) { const f = ZEICHNER[d.typ]; if (!f) throw new Error('Kein Zeichner für: ' + d.typ); f(b, d); FEIN[d.typ]?.(b, d); }
  wandDinge(b);
  // Hauptgang: Rohre und Lüftungskanal unter der Decke, mit Abhängern
  const g = raum('gang');
  b.rohr('rohrblau', [g.x0, 2.2, -0.62], [g.x1, 2.2, -0.62], 0.04, 0.04, 20); b.rohr('rohrrot', [g.x0, 2.22, -0.5], [g.x1, 2.22, -0.5], 0.03, 0.03, 18); b.rohr('eisen', [g.x0, 2.3, -0.36], [g.x1, 2.3, -0.36], 0.02);
  b.box('blech', (g.x0 + g.x1) / 2, 2.24, 0.5, g.x1 - g.x0 - 0.2, 0.26, 0.42);
  for (let x = g.x0 + 1; x < g.x1; x += 2) { b.box('eisen', x, 2.33, -0.56, 0.03, 0.14, 0.2); b.box('eisen', x, 2.385, 0.5, 0.03, 0.03, 0.46); }
  for (let x = g.x0 + 0.6; x < g.x1 - 0.3; x += 1.2) { b.box('blech', x, 2.24, 0.5, 0.012, 0.31, 0.47); b.box('blech', x + 0.016, 2.24, 0.5, 0.01, 0.305, 0.465); for (const z of [0.29, 0.71]) for (const y of [2.1, 2.24, 2.37]) b.schraube('eisen', x - 0.006, y, z < 0.5 ? z - 0.012 : z + 0.012, [-1, 0, 0], 0.007, 0.007); }   // Kanalstöße
  for (let x = g.x0 + 2.4; x < g.x1; x += 4.8) { b.box('blech', x, 2.107, 0.5, 0.36, 0.012, 0.26); b.box('schwarz', x, 2.1, 0.5, 0.31, 0.006, 0.21); for (let i = 0; i < 7; i++) b.box('blech', x, 2.097, 0.41 + i * 0.03, 0.31, 0.003, 0.02, 0.6); }   // Luftauslässe mit Lamellen
  // Gangende: achteckige Panzertür zum Notausstieg (geschlossen, nicht begehbar)
  {
    const X = g.x1, ym = 0.86, acht = (r, e) => { const f = new THREE.Shape(); [[-r + e, -r], [r - e, -r], [r, -r + e], [r, r - e], [r - e, r], [-r + e, r], [-r, r - e], [-r, -r + e]].forEach(([a, c], i) => i ? f.lineTo(a, c) : f.moveTo(a, c)); f.closePath(); return f; }, dreh = x => new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, ym, 0);
    const rahmen = acht(0.8, 0.28), loch = acht(0.64, 0.22); rahmen.holes.push(new THREE.Path(loch.getPoints().reverse())); b.extrudiert('zarge', rahmen, 0.1, dreh(X)); const innen = acht(0.7, 0.24); innen.holes.push(new THREE.Path(loch.getPoints().reverse())); b.extrudiert('eisen', innen, 0.125, dreh(X));
    b.extrudiert('drucktuer', acht(0.63, 0.215), 0.07, dreh(X)); b.extrudiert('drucktuer', acht(0.54, 0.19), 0.085, dreh(X)); b.handrad('eisen', X - 0.2, ym, -0.08, [-1, 0, 0], 0.15, 6); b.rohr('eisen', [X - 0.08, ym, -0.08], [X - 0.2, ym, -0.08], 0.025, 0.025, 14); b.flansch('eisen', X - 0.09, ym, -0.08, [1, 0, 0], 0.075, 6);
    for (const y of [-0.38, 0, 0.38]) { b.box('eisen', X - 0.115, ym + y, 0.56, 0.05, 0.075, 0.34); b.rohr('eisen', [X - 0.13, ym + y - 0.075, 0.68], [X - 0.13, ym + y + 0.075, 0.68], 0.034, 0.034, 16); for (const z of [0.44, 0.52]) b.schraube('blech', X - 0.14, ym + y, z, [-1, 0, 0], 0.014, 0.014); b.box('eisen', X - 0.115, ym + y, -0.57, 0.045, 0.06, 0.26); b.box('eisen', X - 0.125, ym + y, -0.7, 0.06, 0.11, 0.07); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, m = Math.min(0.755 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), 1.27 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)))); b.schraube('eisen', X - 0.1, ym + Math.sin(a) * m, Math.cos(a) * m, [-1, 0, 0], 0.013, 0.012); }
    b.box('eisen', X - 0.2, 0.03, 0, 0.4, 0.012, 0.9);
  }
  zargen(b); splitter(b); zurueckgelassen(b);
  // Zargen der beiden Drucktüren und Dusche im Entgiftungsraum
  for (const x of [-3, 3]) { b.box('zarge', x - 0.01, 0.96, -0.46, 0.05, 1.92, 0.12); b.box('zarge', x - 0.01, 0.96, 0.46, 0.05, 1.92, 0.12); b.box('zarge', x - 0.01, 1.91, 0, 0.05, 0.12, 1.04); for (let i = 0; i < 7; i++) for (const q of [-1, 1]) b.schraube('eisen', x - 0.035, 0.15 + i * 0.28, q * 0.485, [-1, 0, 0], 0.013, 0.012); }
  b.rohr('blech', [2.6, 0, -2.2], [2.6, 2.1, -2.2], 0.015); b.rohr('blech', [2.6, 2.1, -2.2], [2.3, 2.1, -2.2], 0.015); b.rohr('blech', [2.3, 2.1, -2.2], [2.3, 2.02, -2.2], 0.06, 0.02);
  // Lampen: Sockel an der Decke und leuchtender Glaskörper
  // Lampen: Fassung, flacher Emailleschirm (hält das Licht von der Decke ab), Glaskörper und Drahtkorb
  for (const l of LAMPEN) {
    if (l.roehre) {   // Leuchtstoffröhre: Blechwanne an der Decke, Fassungen, zwei Aufhängungen
      const h = l.y + 0.1; b.box('email', l.x, h - 0.03, l.z, 1.3, 0.05, 0.13); b.box('email', l.x, h - 0.058, l.z, 1.28, 0.006, 0.17); for (const s of [-1, 1]) { b.box('email', l.x + s * 0.625, l.y, l.z, 0.022, 0.07, 0.045); b.rohr('blech', [l.x + s * 0.612, l.y, l.z], [l.x + s * 0.575, l.y, l.z], 0.0135, 0.0135, 14); }
      b.rohr('kalt', [l.x - 0.577, l.y, l.z], [l.x + 0.577, l.y, l.z], 0.013, 0.013, 14); continue;
    }
    b.rohr('eisen', [l.x, l.y + 0.17, l.z], [l.x, l.y + 0.11, l.z], 0.05); b.rohr('eisen', [l.x, l.y + 0.155, l.z], [l.x, l.y + 0.169, l.z], 0.2, 0.2, 24); b.rohr('email', [l.x, l.y + 0.08, l.z], [l.x, l.y + 0.12, l.z], 0.13, 0.05, 20);
    b.dazu(l.aus ? 'lampenglas' : l.flackert ? 'flacker' : l.kalt ? 'kalt' : 'warm', new THREE.SphereGeometry(0.055, 14, 10), new THREE.Matrix4().makeScale(1, 1.3, 1).setPosition(l.x, l.y, l.z));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); b.rohr('korb', [l.x + c * 0.1, l.y + 0.08, l.z + s * 0.1], [l.x + c * 0.085, l.y - 0.07, l.z + s * 0.085], 0.004, 0.004, 5); b.rohr('korb', [l.x + c * 0.085, l.y - 0.07, l.z + s * 0.085], [l.x, l.y - 0.11, l.z], 0.004, 0.004, 5); }
    b.dazu('korb', new THREE.TorusGeometry(0.092, 0.004, 5, 18), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(l.x, l.y, l.z));
  }
}
