// Grobe Einrichtung für den Rohbau: jedes Stück aus der Liste DINGE in masse.js, dazu Rohre, Kanal und Lampen.
import * as THREE from 'three';
import { M, DINGE, DURCHGAENGE, LAMPEN, raum } from './masse.js';

const mitte = d => [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2, d.x1 - d.x0, d.z1 - d.z0];
const kiste = (b, mat, d, y0, y1, rand = 0) => b.box(mat, (d.x0 + d.x1) / 2, (y0 + y1) / 2, (d.z0 + d.z1) / 2, d.x1 - d.x0 - 2 * rand, y1 - y0, d.z1 - d.z0 - 2 * rand);
const beine = (b, mat, d, h, s = 0.04, rand = 0.04) => { for (const x of [d.x0 + rand, d.x1 - rand]) for (const z of [d.z0 + rand, d.z1 - rand]) b.box(mat, x, h / 2, z, s, h, s); };

const ZEICHNER = {
  bett(b, d) {   // drei Liegen übereinander
    beine(b, 'gestell', d, 1.9, 0.04, 0.02);
    for (const y of [0.32, 0.92, 1.52]) {
      kiste(b, 'gestell', d, y, y + 0.04); kiste(b, 'matratze', d, y + 0.04, y + 0.14, 0.03);
      const [x, z, bx, bz] = mitte(d); b.box('wolle', x, y + 0.155, z + 0.2, bx - 0.04, 0.03, bz - 0.5); b.box('kissen', x, y + 0.18, d.z0 + 0.22, bx - 0.2, 0.08, 0.32);
    }
  },
  spind(b, d) { const n = Math.round((d.x1 - d.x0) / 0.3); for (let i = 0; i < n; i++) b.box('stahl', d.x0 + 0.15 + i * 0.3, 0.95, (d.z0 + d.z1) / 2, 0.285, 1.8, d.z1 - d.z0); },
  tisch(b, d) {
    if (d.klein) { kiste(b, 'holz', d, 0.72, 0.76); beine(b, 'holz', d, 0.72, 0.05, 0.06); return; }
    const [x, z, , bz] = mitte(d), t = { x0: x - 0.4, x1: x + 0.4, z0: d.z0, z1: d.z1 };
    kiste(b, 'holz', t, 0.72, 0.76); beine(b, 'eisen', t, 0.72, 0.04, 0.08);
    for (const s of [-1, 1]) { const k = { x0: x + s * 0.65 - 0.14, x1: x + s * 0.65 + 0.14, z0: d.z0, z1: d.z1 }; kiste(b, 'holz', k, 0.42, 0.45); beine(b, 'eisen', k, 0.42, 0.03, 0.05); }
    void z; void bz;
  },
  aggregat(b, d) {   // Sockel, Dieselmotor, Schwungrad, Stromerzeuger, Auspuff zur Decke
    const [x, z] = mitte(d), h = raum('technik').h;
    kiste(b, 'beton', d, 0, 0.25);
    b.box('gruen', x - 0.45, 0.75, z, 1.5, 0.8, 0.7); b.box('gruen', x - 0.45, 1.2, z, 1.3, 0.14, 0.5); b.box('eisen', x - 0.45, 0.3, z, 2.7, 0.1, 0.9);
    b.rohr('eisen', [x + 0.35, 0.75, z], [x + 0.47, 0.75, z], 0.42, 0.42, 24);
    b.rohr('gruen', [x + 0.5, 0.75, z], [x + 1.35, 0.75, z], 0.36, 0.36, 20); b.box('gruen', x + 0.92, 1.16, z, 0.3, 0.14, 0.3);
    b.rohr('rost', [x - 0.9, 1.25, z - 0.2], [x - 0.9, h - 0.25, z - 0.2], 0.06); b.rohr('rost', [x - 0.9, h - 0.25, z - 0.2], [x - 0.9, h - 0.25, raum('technik').z0], 0.06);
  },
  schaltschrank(b, d) {
    kiste(b, 'stahl', d, 0.1, 2.0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.rohr('email', [d.x1, 1.75 - j * 0.22, d.z0 + 0.25 + i * 0.3], [d.x1 + 0.015, 1.75 - j * 0.22, d.z0 + 0.25 + i * 0.3], 0.075, 0.075, 16);
    for (let i = 0; i < 4; i++) b.box('eisen', d.x1 + 0.02, 1.2, d.z0 + 0.25 + i * 0.3, 0.04, 0.07, 0.03);
  },
  toepfe(b, d) {   // drei Filtertöpfe
    const x = (d.x0 + d.x1) / 2;
    for (let i = 0; i < 3; i++) { const z = d.z0 + 0.4 + i * 0.8; b.rohr('stahl', [x, 0.35, z], [x, 1.55, z], 0.29, 0.29, 18); b.rohr('stahl', [x, 1.55, z], [x, 1.7, z], 0.29, 0.1, 18); b.rohr('eisen', [x, 0, z], [x, 0.35, z], 0.05); b.rohr('blech', [x, 1.7, z], [x, 2.05, z], 0.07); }
    b.rohr('blech', [x, 2.05, d.z0 + 0.3], [x, 2.05, d.z1], 0.07);
  },
  luefter(b, d) {   // Lüfter mit Handkurbel für den Notbetrieb
    const [x, z] = mitte(d);
    beine(b, 'eisen', d, 0.6, 0.05, 0.1); kiste(b, 'blech', d, 0.6, 1.35, 0.05);
    b.rohr('blech', [x, 1.35, z], [x, 2.15, z], 0.16); b.rohr('eisen', [x, 0.95, d.z1 - 0.05], [x, 0.95, d.z1 + 0.14], 0.02); b.rohr('eisen', [x, 0.95, d.z1 + 0.14], [x + 0.22, 0.95, d.z1 + 0.14], 0.015); b.rohr('holz', [x + 0.22, 0.95, d.z1 + 0.12], [x + 0.22, 0.95, d.z1 + 0.26], 0.02);
  },
  tank(b, d) { const [x, z] = mitte(d); beine(b, 'eisen', d, 0.5, 0.05, 0.1); b.rohr('rohrgelb', [x, 0.5, z], [x, 1.7, z], 0.34, 0.34, 20); b.rohr('rohrgelb', [x, 1.7, z], [x, 2.3, z], 0.025); },
  werkbank(b, d) { kiste(b, 'holz', d, 0.8, 0.86); beine(b, 'eisen', d, 0.8, 0.05, 0.06); b.box('eisen', (d.x0 + d.x1) / 2, 0.95, d.z0 + 0.35, 0.14, 0.18, 0.22); },
  kueche(b, d) { kiste(b, 'stahl', d, 0, 0.9); kiste(b, 'blech', d, 0.9, 0.93); b.box('email', (d.x0 + d.x1) / 2, 0.9, d.z0 + 0.6, 0.4, 0.08, 0.5); },
  herd(b, d) { kiste(b, 'eisen', d, 0, 0.85); const x = (d.x0 + d.x1) / 2; for (const z of [d.z0 + 0.5, d.z1 - 0.5]) b.rohr('blech', [x, 0.85, z], [x, 1.25, z], 0.24, 0.24, 18); },
  krankenbett(b, d) { beine(b, 'gestell', d, 0.75, 0.04, 0.02); kiste(b, 'gestell', d, 0.42, 0.46); kiste(b, 'matratze', d, 0.46, 0.58, 0.03); const [x, z, bx, bz] = mitte(d); b.box('wolle', x, 0.6, z + 0.2, bx - 0.04, 0.03, bz - 0.55); b.box('kissen', x, 0.63, d.z0 + 0.25, bx - 0.25, 0.09, 0.35); },
  schrank(b, d) { kiste(b, 'stahl', d, 0.05, 1.9); },
  pult(b, d) {   // Tisch mit Geräten (Fernschreiber, Telefone) ohne Beschriftung
    kiste(b, 'holz', d, 0.72, 0.76); beine(b, 'eisen', d, 0.72, 0.04, 0.06);
    const n = Math.max(1, Math.floor((d.lang === 'x' ? d.x1 - d.x0 : d.z1 - d.z0) / 1.1));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = d.lang === 'x' ? d.x0 + (d.x1 - d.x0) * t : (d.x0 + d.x1) / 2, z = d.lang === 'x' ? (d.z0 + d.z1) / 2 : d.z0 + (d.z1 - d.z0) * t; b.box(i % 2 ? 'gummi' : 'stahl', x, i % 2 ? 0.82 : 0.9, z, i % 2 ? 0.22 : 0.45, i % 2 ? 0.12 : 0.28, i % 2 ? 0.22 : 0.4); }
  },
  rinne(b, d) { const [x, z, bx, bz] = mitte(d); b.box('email', x, 0.8, z, bx, 0.22, bz); b.rohr('eisen', [d.x0 + 0.05, 0, d.z0 + 0.2], [d.x0 + 0.05, 0.7, d.z0 + 0.2], 0.03); b.rohr('eisen', [d.x0 + 0.05, 0, d.z1 - 0.2], [d.x0 + 0.05, 0.7, d.z1 - 0.2], 0.03); b.rohr('rohrblau', [d.x0 + 0.04, 1.15, d.z0], [d.x0 + 0.04, 1.15, d.z1], 0.018); for (let i = 0; i < 4; i++) b.rohr('blech', [d.x0 + 0.04, 1.15, d.z0 + 0.35 + i * 0.7], [d.x0 + 0.16, 1.1, d.z0 + 0.35 + i * 0.7], 0.012); },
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
        if (w < 0.45) b.box('karton', x, y + 0.155, k, t, 0.27 + rz() * 0.03, 0.34 + rz() * 0.06, 0, (rz() - 0.5) * 0.12);
        else if (w < 0.6) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.rohr('blech', [x - 0.09 + j * 0.18, y + 0.015, k - 0.13 + i * 0.13], [x - 0.09 + j * 0.18, y + 0.135 + (rz() > 0.6 ? 0.12 : 0), k - 0.13 + i * 0.13], 0.05, 0.05, 10);   // Konserven
        else if (w < 0.72) { b.box('gruen', x, y + 0.19, k, 0.16, 0.34, 0.3); b.rohr('gruen', [x, y + 0.36, k - 0.08], [x, y + 0.4, k - 0.08], 0.025); b.box('gruen', x, y + 0.385, k + 0.05, 0.03, 0.02, 0.14); }   // Kanister
        else if (w < 0.86) b.box('leinen', x, y + 0.11, k, t, 0.19, 0.4, 0, 0, (rz() - 0.5) * 0.1);   // Sack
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
    const rad = new THREE.TorusGeometry(0.16, 0.018, 8, 24); b.dazu('eisen', rad, new THREE.Matrix4().makeTranslation(x, 1.05, zi - 0.09));
    b.rohr('eisen', [x, 1.05, zi], [x, 1.05, zi - 0.09], 0.025); b.box('eisen', x, 1.05, zi - 0.09, 0.32, 0.02, 0.02); b.box('eisen', x, 1.05, zi - 0.09, 0.02, 0.32, 0.02);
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
const FEIN = {
  bett(b, d) { const [x, , bx] = mitte(d); for (const y of [0.32, 0.92, 1.52]) { gestellStangen(b, d, y); if (b.rz() > 0.35) b.box('wolle', x + (b.rz() - 0.5) * 0.06, y + 0.2, d.z1 - 0.3, bx - 0.14, 0.07, 0.36, 0, (b.rz() - 0.5) * 0.1); if (b.rz() > 0.75) b.box('leinen', x, y + 0.21, d.z0 + 0.75, 0.3, 0.12, 0.22, 0, b.rz()); } },
  krankenbett(b, d) { const [x, , bx] = mitte(d); gestellStangen(b, d, 0.42); b.box('wolle', x, 0.66, d.z1 - 0.3, bx - 0.14, 0.07, 0.36); },
  spind(b, d) {
    const n = Math.round((d.x1 - d.x0) / 0.3), z = d.z0 - 0.003;
    for (let i = 0; i < n; i++) { const x = d.x0 + 0.15 + i * 0.3; for (const y of [1.6, 1.635, 1.67, 0.3, 0.335]) b.box('gummi', x, y, z, 0.14, 0.012, 0.006); b.box('eisen', x + 0.1, 1.0, z - 0.012, 0.014, 0.09, 0.024); b.box('email', x, 1.45, z, 0.07, 0.03, 0.004); }
    if (b.rz() > 0.3) b.box('karton', d.x0 + 0.35, 1.94, (d.z0 + d.z1) / 2, 0.5, 0.17, 0.32, 0, 0.1); if (b.rz() > 0.5) b.box('leinen', d.x1 - 0.35, 1.93, (d.z0 + d.z1) / 2, 0.4, 0.15, 0.3, 0, -0.15);
  },
  tisch(b, d) {
    if (d.klein) { const [x, z] = mitte(d); becher(b, x - 0.2, 0.76, z); b.box('papier', x + 0.1, 0.763, z, 0.21, 0.004, 0.3, 0, 0.3); return; }
    const x = (d.x0 + d.x1) / 2;
    for (let z = d.z0 + 0.3; z < d.z1 - 0.2; z += 0.45) for (const s of [-1, 1]) { const w = b.rz(); if (w > 0.75) continue; teller(b, x + s * 0.22, 0.76, z); if (w > 0.25) becher(b, x + s * 0.1, 0.76, z + 0.14); if (w < 0.2) b.box('blech', x + s * 0.3, 0.763, z + 0.1, 0.016, 0.004, 0.17, 0, 0.2); }
    b.rohr('blech', [x, 0.76, (d.z0 + d.z1) / 2], [x, 0.9, (d.z0 + d.z1) / 2], 0.11, 0.12, 16); b.rohr('email', [x, 0.76, d.z0 + 0.45], [x, 0.94, d.z0 + 0.45], 0.06, 0.045, 12);
  },
  aggregat(b, d) {
    const [x, z] = mitte(d);
    for (let i = 0; i < 6; i++) { const cx = x - 1.0 + i * 0.22; b.box('gruen', cx, 1.32, z, 0.17, 0.1, 0.32); b.rohr('eisen', [cx, 1.37, z + 0.1], [cx, 1.42, z + 0.3], 0.008, 0.008, 6); b.rohr('eisen', [cx, 1.2, z - 0.25], [cx, 1.25, z - 0.36], 0.03, 0.03, 8); }
    b.rohr('eisen', [x - 1.1, 1.42, z + 0.3], [x + 0.2, 1.42, z + 0.3], 0.012, 0.012, 6); b.rohr('rost', [x - 1.1, 1.25, z - 0.36], [x + 0.2, 1.25, z - 0.36], 0.045, 0.045, 10);
    b.box('eisen', x - 1.28, 0.82, z, 0.12, 0.95, 0.8); b.box('blech', x - 1.345, 0.82, z, 0.01, 0.8, 0.66); for (let i = 0; i < 9; i++) b.box('eisen', x - 1.352, 0.5 + i * 0.08, z, 0.01, 0.012, 0.66);   // Kühler
    b.rohr('eisen', [x + 0.1, 1.27, z + 0.2], [x + 0.1, 1.52, z + 0.2], 0.1, 0.1, 14); b.rohr('eisen', [x + 0.1, 1.52, z + 0.2], [x + 0.1, 1.55, z + 0.2], 0.12, 0.12, 14);   // Luftfilter
    b.box('stahl', x + 0.92, 1.38, z, 0.3, 0.3, 0.14); for (const s of [-1, 1]) { b.rohr('email', [x + 0.92 + s * 0.07, 1.42, z + 0.07], [x + 0.92 + s * 0.07, 1.42, z + 0.078], 0.045, 0.045, 14); b.box('gummi', x + 0.92 + s * 0.07, 1.43, z + 0.08, 0.004, 0.035, 0.003, 0, 0, s * 0.6); } b.box('rot', x + 0.92, 1.29, z + 0.075, 0.04, 0.04, 0.02);
    for (let i = 0; i < 3; i++) { const kx = d.x0 + 0.25 + i * 0.26, kz = d.z1 - 0.13; b.box('gruen', kx, 0.48, kz, 0.17, 0.46, 0.2, 0, (b.rz() - 0.5) * 0.3); b.box('gruen', kx, 0.73, kz, 0.03, 0.03, 0.12); }   // Kanister
    b.box('blech', x - 0.45, 0.262, z - 0.55, 1.2, 0.025, 0.22); b.box('gummi', d.x1 - 0.3, 0.37, d.z0 + 0.14, 0.36, 0.24, 0.2);   // Ölwanne, Batterie
    for (const s of [-1, 1]) b.rohr('rost', [d.x1 - 0.3 + s * 0.1, 0.49, d.z0 + 0.14], [d.x1 - 0.3 + s * 0.1, 0.53, d.z0 + 0.14], 0.015, 0.015, 6);
  },
  schaltschrank(b, d) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const y = 1.75 - j * 0.22, z = d.z0 + 0.25 + i * 0.3; b.dazu('eisen', new THREE.TorusGeometry(0.078, 0.008, 6, 18), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(d.x1 + 0.012, y, z)); b.box('gummi', d.x1 + 0.018, y + 0.012, z, 0.004, 0.06, 0.006, (b.rz() - 0.5) * 1.8); }
    for (let i = 0; i < 4; i++) { const z = d.z0 + 0.25 + i * 0.3; b.rohr('schwarz', [d.x1 + 0.04, 1.2, z], [d.x1 + 0.12, 1.26, z], 0.012, 0.018, 8); b.box('email', d.x1 + 0.003, 1.06, z, 0.004, 0.035, 0.12); b.dazu(i === 2 ? 'rot' : 'lampenglas', new THREE.SphereGeometry(0.018, 8, 6), new THREE.Matrix4().makeTranslation(d.x1 + 0.01, 1.4, z)); }
    b.box('eisen', d.x1 + 0.004, 0.6, (d.z0 + d.z1) / 2, 0.006, 0.7, 0.012); b.box('eisen', d.x1 + 0.02, 0.62, (d.z0 + d.z1) / 2 + 0.06, 0.03, 0.1, 0.02);
    for (let i = 0; i < 4; i++) b.rohr('eisen', [(d.x0 + d.x1) / 2, 2.0, d.z0 + 0.3 + i * 0.25], [(d.x0 + d.x1) / 2, 2.4, d.z0 + 0.3 + i * 0.25], 0.02, 0.02, 8);
  },
  toepfe(b, d) { const x = (d.x0 + d.x1) / 2; for (let i = 0; i < 3; i++) { const z = d.z0 + 0.4 + i * 0.8; for (const y of [0.4, 1.5]) b.rohr('eisen', [x, y, z], [x, y + 0.035, z], 0.305, 0.305, 18); b.rohr('email', [x - 0.295, 1.0, z], [x - 0.3, 1.0, z], 0.05, 0.05, 12); b.dazu('rot', new THREE.TorusGeometry(0.05, 0.008, 5, 12), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 1.85, z)); } },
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
  schrank(b, d) {
    const [x, z, bx, bz] = mitte(d), laengs = bz > bx; b.box('gummi', laengs ? d.x0 - 0.002 + (x > 26 && x < 28 ? 0 : 0) : x, 1.0, laengs ? z : d.z0 - 0.002, laengs ? 0.004 : 0.008, 1.8, laengs ? 0.008 : 0.004);
    for (let i = 0; i < 3; i++) b.rohr(i % 2 ? 'email' : 'rost', [x + (laengs ? 0 : (i - 1) * 0.12), 1.9, z + (laengs ? (i - 1) * 0.2 : 0)], [x + (laengs ? 0 : (i - 1) * 0.12), 2.02 + i * 0.03, z + (laengs ? (i - 1) * 0.2 : 0)], 0.04, 0.03, 10);
    b.box('karton', x, 1.96, z + (laengs ? 0.4 : 0) * (bz > 1.5 ? 1 : 0.6), laengs ? bx - 0.1 : 0.3, 0.12, laengs ? 0.3 : bz - 0.1);
  },
  pult(b, d) {
    const lang = d.lang === 'x', n = Math.max(1, Math.floor((lang ? d.x1 - d.x0 : d.z1 - d.z0) / 1.1));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = lang ? d.x0 + (d.x1 - d.x0) * t : (d.x0 + d.x1) / 2, z = lang ? (d.z0 + d.z1) / 2 : d.z0 + (d.z1 - d.z0) * t;
      if (i % 2) { b.box('schwarz', x, 0.9, z, 0.05, 0.035, 0.2); for (const s of [-1, 1]) b.rohr('schwarz', [x, 0.86, z + s * 0.085], [x, 0.9, z + s * 0.085], 0.03, 0.028, 8); b.rohr('email', [x + 0.06, 0.88, z], [x + 0.065, 0.885, z], 0.04, 0.04, 12); }   // Telefon: Hörer und Wählscheibe
      else { for (let k = 0; k < 3; k++) b.rohr('schwarz', [x - 0.12 + k * 0.12, 1.04, z - 0.1], [x - 0.12 + k * 0.12, 1.065, z - 0.1], 0.02, 0.016, 8); b.box('email', x, 1.042, z + 0.08, 0.2, 0.004, 0.09); b.box('gummi', x + 0.03, 1.046, z + 0.08, 0.004, 0.003, 0.07, 0, 0.5); }   // Gerät: Knöpfe und Anzeige
      const px = lang ? x + 0.4 : x + 0.05, pz = lang ? z - 0.05 : z + 0.4; b.box('papier', px, 0.763, pz, 0.21, 0.006, 0.3, 0, b.rz() * 0.6); b.rohr('rot', [px + 0.15, 0.766, pz - 0.05], [px + 0.2, 0.766, pz + 0.1], 0.004, 0.004, 5);
    }
    const [x, z] = mitte(d); hocker(b, lang ? x - 0.5 : x + 0.05, lang ? z - 0.05 : z - 0.5); if (!d.frei) hocker(b, lang ? x + 0.6 : x + 0.05, lang ? z - 0.05 : z + 0.6);
    if (lang && !d.frei) {   // Vermittlungsschrank an der Wand: Reihen von Buchsen und ein paar Schnüre
      b.box('stahl', x, 1.25, d.z1 - 0.02, 2.2, 0.95, 0.07); for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) b.rohr('gummi', [x - 0.98 + i * 0.13, 1.6 - j * 0.11, d.z1 - 0.055], [x - 0.98 + i * 0.13, 1.6 - j * 0.11, d.z1 - 0.062], 0.014, 0.014, 6);
      for (let i = 0; i < 5; i++) { const a = x - 0.9 + b.rz() * 1.8, c = x - 0.9 + b.rz() * 1.8; b.rohr('schwarz', [a, 1.5, d.z1 - 0.07], [(a + c) / 2, 1.0, d.z1 - 0.12], 0.006, 0.006, 5); b.rohr('schwarz', [(a + c) / 2, 1.0, d.z1 - 0.12], [c, 1.3, d.z1 - 0.07], 0.006, 0.006, 5); }
    }
  },
  rinne(b, d) { for (let i = 0; i < 3; i++) b.box('leinen', d.x0 + 0.012, 1.45, d.z0 + 0.4 + i * 0.6, 0.02, 0.5, 0.3); b.rohr('eisen', [d.x0 + 0.03, 1.72, d.z0 + 0.2], [d.x0 + 0.03, 1.72, d.z1 - 0.2], 0.008, 0.008, 6); b.rohr('blech', [d.x1 - 0.1, 0, d.z1 + 0.3], [d.x1 - 0.1, 0.3, d.z1 + 0.3], 0.13, 0.16, 14); },
  kabinen(b, d) { const m = (d.x0 + d.x1) / 2; for (const x of [(d.x0 + m) / 2, (m + d.x1) / 2]) { b.box('gummi', x + 0.42, 1.05, d.z0 - 0.002, 0.008, 1.9, 0.004); b.box('gummi', x - 0.42, 1.05, d.z0 - 0.002, 0.008, 1.9, 0.004); for (const y of [0.35, 1.7]) b.box('eisen', x + 0.4, y, d.z0 - 0.012, 0.03, 0.1, 0.02); } },
  wassertank(b, d) {
    const z = (d.z0 + d.z1) / 2, r = (d.z1 - d.z0) / 2, y = 0.3 + r, mx = (d.x0 + d.x1) / 2;
    for (const x of [d.x0 + 0.6, mx, d.x1 - 0.6]) b.rohr('eisen', [x - 0.03, y, z], [x + 0.03, y, z], r + 0.008, r + 0.008, 28);
    b.rohr('stahl', [mx, y + r - 0.05, z], [mx, y + r + 0.08, z], 0.24, 0.24, 18); b.rohr('eisen', [mx, y + r + 0.08, z], [mx, y + r + 0.1, z], 0.27, 0.27, 18);
    b.rohr('email', [d.x0 + 1.2, y - 0.5, d.z0 + 0.03], [d.x0 + 1.2, y + 0.5, d.z0 + 0.03], 0.012, 0.012, 6); for (const s of [-1, 1]) b.box('eisen', d.x0 + 1.2, y + s * 0.5, d.z0 + 0.04, 0.04, 0.03, 0.05);
    b.dazu('rot', new THREE.TorusGeometry(0.07, 0.01, 6, 14), new THREE.Matrix4().makeTranslation(d.x0 + 0.4, y, d.z0 - 0.2));
  },
  sandfilter(b, d) { b.box('eisen', d.x0 + 0.3, 1.215, (d.z0 + d.z1) / 2, 0.5, 0.03, d.z1 - d.z0); b.rohr('holz', [d.x0 + 0.5, 1.07, d.z0 + 0.5], [d.x0 + 0.9, 1.5, d.z0 + 0.3], 0.018, 0.018, 6); b.box('blech', d.x0 + 0.48, 1.06, d.z0 + 0.52, 0.2, 0.02, 0.24, 0.3); },
  pumpe(b, d) { const [x, z] = mitte(d); b.rohr('eisen', [x + 0.25, 0.4, z], [x + 0.3, 0.4, z], 0.23, 0.23, 14); b.box('gruen', x - 0.1, 0.2, z, 0.5, 0.1, 0.3); b.dazu('rot', new THREE.TorusGeometry(0.06, 0.009, 6, 14), new THREE.Matrix4().makeTranslation(x, 1.3, z + 0.08)); b.rohr('eisen', [x, 1.3, z], [x, 1.3, z + 0.08], 0.012, 0.012, 6); b.rohr('eisen', [x, 1.22, z], [x, 1.38, z], 0.055, 0.055, 10); },
  bank(b, d) { const [x, z] = mitte(d); for (let i = 0; i < 2; i++) { b.box('gummi', x, 0.56, z - 0.4 + i * 0.8, 0.26, 0.2, 0.3, 0, 0.2 * i); } b.box('leinen', x - 0.1, 1.5, z, 0.06, 0.8, 0.9); },   // Gummistiefel, Schutzmäntel am Haken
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
  for (const [x, z, mat] of [[8.2, -0.62, 'rohrblau'], [18.8, -0.62, 'rohrblau'], [14.2, -0.5, 'rohrrot'], [24.6, -0.5, 'rohrrot']]) { b.rohr('eisen', [x, 2.2, z], [x, 2.08, z], 0.012, 0.012, 6); b.dazu(mat, new THREE.TorusGeometry(0.06, 0.009, 6, 14), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 2.08, z)); b.rohr('eisen', [x - 0.05, 2.2 + (mat === 'rohrrot' ? 0.02 : 0), z], [x + 0.05, 2.2 + (mat === 'rohrrot' ? 0.02 : 0), z], 0.058, 0.058, 10); }   // Schieber
  for (let x = g.x0 + 3; x < g.x1; x += 6) for (const [z, y, r] of [[-0.62, 2.2, 0.052], [-0.5, 2.22, 0.042]]) b.rohr('eisen', [x - 0.012, y, z], [x + 0.012, y, z], r, r, 10);   // Flansche
  for (const [x, z] of [[1.5, -2.9], [9.4, 3.3], [1.5, 0.6]]) b.rohr('eisen', [x, 0.001, z], [x, 0.006, z], 0.09, 0.09, 14);   // Bodenabläufe
  const t = raum('tunnel'); for (const [y, r, mat] of [[2.25, 0.03, 'eisen'], [2.12, 0.02, 'rohrblau']]) { b.rohr(mat, [t.x0 + 0.06, y, t.z0 + 0.2], [t.x0 + 0.06, y, t.z1], r, r, 8); for (let z = t.z0 + 1; z < t.z1; z += 2) b.box('eisen', t.x0 + 0.03, y, z, 0.06, r * 2 + 0.03, 0.03); }
  b.rohr('korb', [t.x0 + 1, t.h - 0.012, t.z0 + 0.3], [t.x0 + 1, t.h - 0.012, t.z1], 0.012, 0.012, 6);
  // Technikraum: Rohre an Nord- und Westwand, Bodenrost vor dem Aggregat (Zielbild 3)
  const k = raum('technik'), zn = k.z0 + 0.07;
  for (const [y, r, mat, x0, x1] of [[2.2, 0.035, 'rohrgelb', 5.2, 8.4], [2.05, 0.05, 'eisen', 5.2, 9.2], [1.88, 0.03, 'rohrrot', 5.6, 8.4], [1.74, 0.025, 'rohrblau', 5.2, 8.0]]) { b.rohr(mat, [x0, y, zn], [x1, y, zn], r, r, 10); for (let x = x0 + 0.4; x < x1; x += 1.3) b.box('eisen', x, y, zn - 0.035, 0.03, r * 2 + 0.03, 0.07); b.rohr(mat, [x0, y, zn], [x0, y - 0.9 - r * 6, zn], r, r, 10); }
  for (const [x, mat] of [[6.4, 'rot'], [7.3, 'rohrgelb']]) { b.dazu(mat, new THREE.TorusGeometry(0.07, 0.01, 6, 14), new THREE.Matrix4().makeTranslation(x, 1.88, zn + 0.09)); b.rohr('eisen', [x, 1.88, zn], [x, 1.88, zn + 0.09], 0.012, 0.012, 6); }
  for (const [z, r, mat] of [[-7.6, 0.04, 'eisen'], [-7.4, 0.025, 'rohrgelb'], [-7.25, 0.025, 'rohrrot']]) { b.rohr(mat, [k.x0 + 0.06, 0, z], [k.x0 + 0.06, k.h, z], r, r, 10); b.box('eisen', k.x0 + 0.03, 1.5, z, 0.06, 0.03, r * 2 + 0.03); }
  b.box('eisen', 6.8, 0.006, -4.4, 2.4, 0.012, 0.5); for (let i = 0; i < 24; i++) b.box('gummi', 5.65 + i * 0.1, 0.013, -4.4, 0.03, 0.004, 0.44);
  const s = raum('schleuse'); for (let i = 0; i < 5; i++) b.box('eisen', s.x0 + 0.9 + i * 0.3, 1.6, s.z1 - 0.02, 0.02, 0.04, 0.05);   // Haken in der Schleuse
}

// Ein Türblatt in eigenen Koordinaten: Band bei x = 0, Blatt nach +x, zugeklappt. s = Seite des Raums (-1 Norden, 1 Süden).
export function baueTuer(b, t) {
  const s = t.seite, z = s * 0.03, w = t.breite - 0.01;
  b.box('stahl', w / 2, 0.975, z, w, 1.93, 0.045); b.box('stahl', w / 2, 0.975, z - s * 0.024, w - 0.16, 1.7, 0.006);
  for (const k of [-1, 1]) { b.rohr('eisen', [w - 0.09, 1.02, z + k * 0.023], [w - 0.09, 1.02, z + k * 0.06], 0.012, 0.012, 8); b.rohr('eisen', [w - 0.09, 1.02, z + k * 0.06], [w - 0.21, 1.02, z + k * 0.06], 0.011, 0.011, 8); b.box('eisen', w - 0.09, 1.0, z + k * 0.024, 0.045, 0.16, 0.004); }
  for (const y of [0.3, 1.65]) b.rohr('eisen', [0.0, y - 0.06, z], [0.0, y + 0.06, z], 0.016, 0.016, 8);
}

export function baueDinge(b) {
  for (const d of DINGE) { const f = ZEICHNER[d.typ]; if (!f) throw new Error('Kein Zeichner für: ' + d.typ); f(b, d); FEIN[d.typ]?.(b, d); }
  wandDinge(b);
  // Hauptgang: Rohre und Lüftungskanal unter der Decke, mit Abhängern
  const g = raum('gang');
  b.rohr('rohrblau', [g.x0, 2.2, -0.62], [g.x1, 2.2, -0.62], 0.04); b.rohr('rohrrot', [g.x0, 2.22, -0.5], [g.x1, 2.22, -0.5], 0.03); b.rohr('eisen', [g.x0, 2.3, -0.36], [g.x1, 2.3, -0.36], 0.02);
  b.box('blech', (g.x0 + g.x1) / 2, 2.24, 0.5, g.x1 - g.x0 - 0.2, 0.26, 0.42);
  for (let x = g.x0 + 1; x < g.x1; x += 2) { b.box('eisen', x, 2.33, -0.56, 0.03, 0.14, 0.2); b.box('eisen', x, 2.385, 0.5, 0.03, 0.03, 0.46); }
  for (let x = g.x0 + 2.5; x < g.x1; x += 5) b.box('eisen', x, 2.1, 0.5, 0.3, 0.02, 0.2);   // Luftauslässe
  // Notausstieg am Gangende: Klappe mit Handrad (nicht begehbar)
  b.box('drucktuer', g.x1 - 0.04, 0.85, 0, 0.08, 0.9, 0.9); b.dazu('eisen', new THREE.TorusGeometry(0.13, 0.016, 8, 20), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(g.x1 - 0.13, 0.85, 0));
  b.rohr('eisen', [g.x1 - 0.08, 0.85, 0], [g.x1 - 0.13, 0.85, 0], 0.02);
  // Zargen der beiden Drucktüren und Dusche im Entgiftungsraum
  for (const x of [-3, 3]) { b.box('eisen', x - 0.02, 0.95, -0.45, 0.06, 1.9, 0.1); b.box('eisen', x - 0.02, 0.95, 0.45, 0.06, 1.9, 0.1); b.box('eisen', x - 0.02, 1.9, 0, 0.06, 0.1, 1.0); }
  b.rohr('blech', [2.6, 0, -2.2], [2.6, 2.1, -2.2], 0.015); b.rohr('blech', [2.6, 2.1, -2.2], [2.3, 2.1, -2.2], 0.015); b.rohr('blech', [2.3, 2.1, -2.2], [2.3, 2.02, -2.2], 0.06, 0.02);
  // Lampen: Sockel an der Decke und leuchtender Glaskörper
  // Lampen: Fassung, flacher Emailleschirm (hält das Licht von der Decke ab), Glaskörper und Drahtkorb
  for (const l of LAMPEN) {
    b.rohr('eisen', [l.x, l.y + 0.17, l.z], [l.x, l.y + 0.11, l.z], 0.05); b.rohr('eisen', [l.x, l.y + 0.155, l.z], [l.x, l.y + 0.169, l.z], 0.2, 0.2, 24); b.rohr('email', [l.x, l.y + 0.08, l.z], [l.x, l.y + 0.12, l.z], 0.13, 0.05, 20);
    b.dazu(l.aus ? 'lampenglas' : l.flackert ? 'flacker' : l.kalt ? 'kalt' : 'warm', new THREE.SphereGeometry(0.055, 14, 10), new THREE.Matrix4().makeScale(1, 1.3, 1).setPosition(l.x, l.y, l.z));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); b.rohr('korb', [l.x + c * 0.1, l.y + 0.08, l.z + s * 0.1], [l.x + c * 0.085, l.y - 0.07, l.z + s * 0.085], 0.004, 0.004, 5); b.rohr('korb', [l.x + c * 0.085, l.y - 0.07, l.z + s * 0.085], [l.x, l.y - 0.11, l.z], 0.004, 0.004, 5); }
    b.dazu('korb', new THREE.TorusGeometry(0.092, 0.004, 5, 18), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(l.x, l.y, l.z));
  }
}
