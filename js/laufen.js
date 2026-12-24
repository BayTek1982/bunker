// Zu Fuß durch den Bunker: reine Rechnung ohne Bild, damit das Prüfskript sie direkt testen kann.
import { M, RAEUME, frei, imRaum, anDing } from './masse.js';

export class Laeufer {
  constructor() { Object.assign(this, { x: M.start.x, z: M.start.z, y: 0, vy: 0, vx: 0, vz: 0, gier: M.start.gier, nick: M.start.nick, auge: M.auge, weg: 0, amBoden: true, beruehrt: '' }); }
  // e: { vor, seite (je -1..1), rennen, ducken, springen }
  schritt(dt, e) { while (dt > 1e-6) { const t = Math.min(dt, 1 / 60); this.teil(t, e); dt -= t; } }
  teil(dt, e) {
    const tempo = e.ducken ? 0.9 : e.rennen ? 4.2 : 1.7;
    const n = Math.hypot(e.vor, e.seite) || 1, k = Math.min(1, Math.hypot(e.vor, e.seite)) / n;
    const s = Math.sin(this.gier), c = Math.cos(this.gier);
    const zx = (-s * e.vor + c * e.seite) * k * tempo, zz = (-c * e.vor - s * e.seite) * k * tempo;
    const f = 1 - Math.exp(-dt * (this.amBoden ? 10 : 2));
    this.vx += (zx - this.vx) * f; this.vz += (zz - this.vz) * f;
    const ax = this.x, az = this.z; this.beruehrt = '';
    // Erst längs, dann quer: so gleitet man an Wänden entlang, statt hängen zu bleiben.
    const nx = this.x + this.vx * dt; if (frei(nx, this.z)) this.x = nx; else { this.beruehrt = anDing(nx, this.z, M.radius) || 'Wand'; this.vx = 0; }
    const nz = this.z + this.vz * dt; if (frei(this.x, nz)) this.z = nz; else { this.beruehrt = anDing(this.x, nz, M.radius) || 'Wand'; this.vz = 0; }
    this.weg += Math.hypot(this.x - ax, this.z - az);
    if (this.amBoden && e.springen && !e.ducken && RAEUME.some(r => r.name === imRaum(this.x, this.z, 0)))   // unter dem niedrigen Türsturz wird nicht gesprungen
    { this.vy = 2.6; this.amBoden = false; }
    this.vy -= 9.81 * dt; this.y += this.vy * dt;
    if (this.y <= 0) { this.y = 0; this.vy = 0; this.amBoden = true; }
    this.auge += ((e.ducken ? M.augeGeduckt : M.auge) - this.auge) * (1 - Math.exp(-dt * 9));
  }
  ort() { return imRaum(this.x, this.z, 0); }
}
