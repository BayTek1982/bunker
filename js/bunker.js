// Rohbau: Böden, Decken und Wände aller Räume samt Türöffnungen, erzeugt aus den Listen in masse.js.
import { M, RAEUME, DURCHGAENGE } from './masse.js';

const EPS = 1e-3;
// Senkrechte Fläche von (ax, az) nach (bx, bz) zwischen y0 und y1, die in Richtung (nx, nz) zeigt.
function flaeche(b, mat, ax, az, bx, bz, y0, y1, nx, nz) {
  if (y1 - y0 < EPS || Math.hypot(bx - ax, bz - az) < EPS) return;
  const n = [-(bz - az), (bx - ax)];           // Normale der Fläche bei der Reihenfolge a → b
  const passt = n[0] * nx + n[1] * nz > 0;     // Reihenfolge so wählen, dass die Vorderseite in den Raum zeigt
  const p = passt ? [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]] : [[bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz]];
  b.viereck(mat, p);
}
function wandstueck(b, r, ax, az, bx, bz, y0, y1, nx, nz) {
  if (r.art === 'beton') return flaeche(b, 'beton', ax, az, bx, bz, y0, y1, nx, nz);
  const s = M.sockel;
  if (y0 < s) flaeche(b, 'sockel', ax, az, bx, bz, y0, Math.min(s, y1), nx, nz);
  if (y1 > s) flaeche(b, 'wand', ax, az, bx, bz, Math.max(s, y0), y1, nx, nz);
}
// Eine Raumseite: fest = Lage der Wand, von..bis = Ausdehnung, Öffnungen werden ausgespart.
function seite(b, r, laengs, fest, von, bis, nx, nz) {
  const off = DURCHGAENGE.filter(p => {
    if (laengs === 'x') return p.achse === 'z' && (Math.abs(p.z0 - fest) < EPS || Math.abs(p.z1 - fest) < EPS) && p.x0 >= von - EPS && p.x1 <= bis + EPS;
    return p.achse === 'x' && (Math.abs(p.x0 - fest) < EPS || Math.abs(p.x1 - fest) < EPS) && p.z0 >= von - EPS && p.z1 <= bis + EPS;
  }).map(p => laengs === 'x' ? [p.x0, p.x1, p.h] : [p.z0, p.z1, p.h]).sort((a, c) => a[0] - c[0]);
  const st = (a, c, y0, y1) => laengs === 'x' ? wandstueck(b, r, a, fest, c, fest, y0, y1, nx, nz) : wandstueck(b, r, fest, a, fest, c, y0, y1, nx, nz);
  let ab = von;
  for (const [o0, o1, oh] of off) { st(ab, o0, 0, r.h); st(o0, o1, oh, r.h); ab = o1; }
  st(ab, bis, 0, r.h);
}
const boden = (b, mat, x0, x1, z0, z1, y) => b.viereck(mat, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
const deckenflaeche = (b, mat, x0, x1, z0, z1, y) => b.viereck(mat, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);

export function baueBunker(b) {
  for (const r of RAEUME) {
    boden(b, 'boden', r.x0, r.x1, r.z0, r.z1, 0); deckenflaeche(b, 'decke', r.x0, r.x1, r.z0, r.z1, r.h);
    seite(b, r, 'x', r.z0, r.x0, r.x1, 0, 1); seite(b, r, 'x', r.z1, r.x0, r.x1, 0, -1);
    seite(b, r, 'z', r.x0, r.z0, r.z1, 1, 0); seite(b, r, 'z', r.x1, r.z0, r.z1, -1, 0);
  }
  for (const p of DURCHGAENGE) {   // Laibung: Boden, Sturz und zwei Wangen aus rohem Beton
    boden(b, 'boden', p.x0, p.x1, p.z0, p.z1, 0); deckenflaeche(b, 'beton', p.x0, p.x1, p.z0, p.z1, p.h);
    if (p.achse === 'x') { flaeche(b, 'beton', p.x0, p.z0, p.x1, p.z0, 0, p.h, 0, 1); flaeche(b, 'beton', p.x0, p.z1, p.x1, p.z1, 0, p.h, 0, -1); }
    else { flaeche(b, 'beton', p.x0, p.z0, p.x0, p.z1, 0, p.h, 1, 0); flaeche(b, 'beton', p.x1, p.z0, p.x1, p.z1, 0, p.h, -1, 0); }
  }
}
