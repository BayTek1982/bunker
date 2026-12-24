// Alle Geräusche werden selbst erzeugt (keine Tondateien): Lüfterbrummen, Luftrauschen im Kanal, Tropfen, Knacken der Rohre,
// Schritte mit Hall, Türen, das Summen der flackernden Lampe.
import { LAMPEN, raum } from './masse.js';

const TROPFEN = [[9.4, 3.3], [8.2, 2.6], [18.5, 4.2], [20.5, 2.2], [-4.2, -6.5], [-3.6, -2.0], [1.5, -2.9], [24.0, 0.2]], FL = LAMPEN.find(l => l.flackert);
export class Ton {
  constructor(ctx = null) { this.fertig = false; this.stumm = false; this.vorgabe = ctx; this.weg = 0; this.bein = 1; this.uhr = {}; }
  start() {
    if (this.fertig) { this.ctx.resume?.(); return; } this.fertig = true;
    const c = this.ctx = this.vorgabe ?? new AudioContext(), z = this.z = Math.random; this.haupt = c.createGain(); this.haupt.gain.value = 0.8; const grenze = c.createDynamicsCompressor(); grenze.threshold.value = -9; grenze.ratio.value = 6; this.haupt.connect(grenze).connect(c.destination);
    // Hall eines Betonraums: harte frühe Rückwürfe, 1,7 s Ausklang, hohe Töne verschwinden zuerst
    const n = c.sampleRate * 1.7 | 0, h = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let t = 0; for (let i = 0; i < n; i++) { const s = i / c.sampleRate, a = Math.min(1, 0.12 + s * 0.6); t += ((z() * 2 - 1) - t) * (1 - a * 0.8); d[i] = t * Math.exp(-s * 4.2) * (s < 0.006 ? 0 : 1); } for (const e of [0.009, 0.014, 0.022, 0.031, 0.047]) d[(e + z() * 0.003) * c.sampleRate | 0] += 0.8 * (1 - e * 9); }
    this.hall = c.createConvolver(); this.hall.buffer = h; const hg = c.createGain(); hg.gain.value = 0.6; this.hall.connect(hg).connect(this.haupt);
    const r = this.rausch = c.createBuffer(1, c.sampleRate * 7, c.sampleRate), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = z() * 2 - 1; const naht = c.sampleRate * 0.4 | 0; for (let i = 0; i < naht; i++) { const a = i / naht; d[i] = d[i] * Math.sqrt(a) + d[d.length - naht + i] * Math.sqrt(1 - a); } this.schleife = 7 - 0.4;
    const band = (typ, f, q, laut, pan, tempo = 1) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = r; s.loop = true; s.loopEnd = this.schleife; s.playbackRate.value = tempo; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.value = laut; p.pan.value = pan; s.connect(b).connect(g).connect(p).connect(this.haupt); s.start(0, z() * 5); return { b, g, laut, p }; };
    // Luft im Lüftungskanal: überall leise zu hören
    this.luft = [band('lowpass', 180, 0.5, 0.11, -0.4, 0.6), band('lowpass', 230, 0.5, 0.10, 0.4, 0.75), band('bandpass', 520, 3, 0.012, 0.1)];
    // Lüfter im Technikraum: Netzbrummen mit Obertönen und ein Rauschen, das leicht schwankt. Lautstärke und Richtung je nach Standort.
    this.luefter = c.createGain(); this.luefter.gain.value = 0; this.lpan = c.createStereoPanner(); this.luefter.connect(this.lpan).connect(this.haupt); const lh = c.createGain(); lh.gain.value = 0.35; this.luefter.connect(lh).connect(this.hall);
    for (const [f, l] of [[50, 0.5], [100, 0.34], [150, 0.1], [200, 0.07], [296, 0.03]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = l; o.connect(g).connect(this.luefter); o.start(); }
    { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), og = c.createGain(); s.buffer = r; s.loop = true; s.loopEnd = this.schleife; b.type = 'bandpass'; b.frequency.value = 340; b.Q.value = 0.8; g.gain.value = 0.5; o.frequency.value = 11.5; og.gain.value = 0.12; o.connect(og).connect(g.gain); o.start(); s.connect(b).connect(g).connect(this.luefter); s.start(); }
    this.uhr = { tropfen: 1, rohr: 9 };
  }
  // Ort im Bunker -> Lautstärke, Richtung und Hallanteil
  ziel(x, y, z, laut, hall = 0.6) { const c = this.ctx, l = this.hoerer ?? { x: 0, y: 1.6, z: 0, gier: 0 }, dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, y - l.y, dz), q = Math.cos(l.gier) * dx - Math.sin(l.gier) * dz, g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); g.gain.value = laut / (1 + d * 0.35); w.gain.value = laut * hall / (1 + d * 0.12); p.pan.value = Math.max(-0.9, Math.min(0.9, q / (d + 0.6))); const e = c.createGain(); e.connect(g).connect(p).connect(this.haupt); e.connect(w).connect(this.hall); return e; }
  stoss(zu, t, dauer, typ, f, q, laut, anstieg = 0.002) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0002, t + dauer); s.connect(b).connect(g).connect(zu); s.start(t, this.z() * 6, dauer + 0.05); }
  klang(zu, t, f0, f1, dauer, laut, typ = 'sine', anstieg = 0.003) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0002, t + dauer); o.connect(g).connect(zu); o.start(t); o.stop(t + dauer + 0.02); return o; }
  tropfen() { const z = this.z, [x, zz] = TROPFEN[z() * TROPFEN.length | 0], e = this.ziel(x, 0, zz, 0.4, 1.1), t = this.ctx.currentTime + 0.02, f = 700 + z() * 900; this.stoss(e, t, 0.02, 'highpass', 3000, 0.5, 0.25); this.klang(e, t + 0.012, f, f * 1.9, 0.055 + z() * 0.03, 0.55); if (z() < 0.4) this.klang(e, t + 0.09, f * 1.3, f * 2.1, 0.04, 0.2); }
  rohr() { const z = this.z, e = this.ziel(4 + z() * 24, 2.2, -0.6, 0.9, 1.2), t = this.ctx.currentTime + 0.03, f = 320 + z() * 500; for (let i = 0, n = 1 + z() * 3 | 0; i < n; i++) { const q = t + i * (0.09 + z() * 0.2); for (const [k, l, d] of [[1, 0.4, 0.5], [2.4, 0.2, 0.3], [4.1, 0.1, 0.15]]) this.klang(e, q, f * k, f * k * 0.997, d, l * 0.4); this.stoss(e, q, 0.015, 'bandpass', 2400, 1, 0.3); } }
  // Tür: Knarren beim Bewegen, dumpfer Schlag beim Schließen, kurzes Rütteln, wenn sie klemmt
  tuer(t, art) {
    if (!this.fertig) return; const z = this.z, c = this.ctx, e = this.ziel(t.x + 0.4, 1, t.z, 1.4, 0.9), jetzt = c.currentTime + 0.02;
    if (art === 'schloss') { this.klang(e, jetzt, 95, 48, 0.22, 0.9); this.stoss(e, jetzt, 0.09, 'lowpass', 420, 0.7, 0.9); this.stoss(e, jetzt + 0.03, 0.04, 'bandpass', 2600, 2, 0.35); for (const [k, l] of [[1, 0.25], [2.7, 0.12]]) this.klang(e, jetzt, 210 * k, 208 * k, 0.5, l); return; }
    if (art === 'klemmt') { for (let i = 0; i < 3; i++) this.stoss(e, jetzt + i * 0.07, 0.04, 'bandpass', 700 + z() * 300, 2, 0.5); return; }
    this.stoss(e, jetzt, 0.05, 'bandpass', 1900, 3, 0.4); let q = jetzt + 0.05; const f = 170 + z() * 60;   // Klinke, dann Knarren der Bänder
    for (let i = 0; i < 30; i++) { this.stoss(e, q, 0.04, 'bandpass', f * (art === 'auf' ? 1 + i * 0.02 : 1.6 - i * 0.02) * (1 + z() * 0.06), 16, 3.5 * Math.sin(Math.PI * (i + 1) / 31)); q += 0.026 + z() * 0.018; }
  }
  flackern(dauer) { if (!this.fertig || !FL) return; const c = this.ctx, e = this.ziel(FL.x, FL.y, FL.z, 1.6, 0.3), t = c.currentTime + 0.01, o = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 100; b.type = 'bandpass'; b.frequency.value = 1900; b.Q.value = 1.2; g.gain.setValueAtTime(0, t); for (let s = 0; s < dauer; s += 0.05) g.gain.linearRampToValueAtTime(this.z() < 0.5 ? 1.0 : 0.15, t + s); g.gain.linearRampToValueAtTime(0, t + dauer + 0.05); o.connect(b).connect(g).connect(e); o.start(t); o.stop(t + dauer + 0.1); for (let i = 0; i < dauer * 6; i++) this.stoss(e, t + this.z() * dauer, 0.012, 'highpass', 4000, 0.7, 0.2); }
  schritt(grund, laut) { const z = this.z, e = this.ctx.createGain(), p = this.ctx.createStereoPanner(), w = this.ctx.createGain(), t = this.ctx.currentTime + 0.005; this.bein *= -1; p.pan.value = this.bein * 0.12; w.gain.value = 0.42; e.gain.value = laut; e.connect(p).connect(this.haupt); e.connect(w).connect(this.hall);
    this.klang(e, t, 125 + z() * 16, 64, 0.07, 0.55); this.stoss(e, t, 0.045, 'bandpass', 1000 + z() * 300, 0.9, 0.5); this.stoss(e, t + 0.05 + z() * 0.015, 0.045, 'bandpass', 2300 + z() * 700, 0.8, 0.16);   // Absatz, dann Sohle
    if (grund === 'nass') { this.stoss(e, t, 0.11, 'bandpass', 1300 + z() * 500, 0.8, 0.3, 0.01); const f = 600 + z() * 700; this.klang(e, t + 0.04, f, f * 1.6, 0.04, 0.08); } else if (z() < 0.4) for (let i = 0; i < 2; i++) this.stoss(e, t + z() * 0.1, 0.02, 'highpass', 4200, 0.7, 0.08);
  }
  grund(l) { for (const [x, z] of TROPFEN) if (Math.hypot(l.x - x, l.z - z) < 0.6) return 'nass'; return 'beton'; }
  bild(dt, l, laeuft) {   // jedes Bild
    if (!this.fertig) return; this.hoerer = { x: l.x, y: l.y + 1.6, z: l.z, gier: l.gier }; const jetzt = this.ctx.currentTime; this.haupt.gain.setTargetAtTime(this.stumm || !laeuft ? 0 : 0.8, jetzt, 0.12); if (!laeuft) return;
    const t = raum('technik'), lx = 4.5, lz = -8.6, d = Math.hypot(l.x - lx, l.z - lz), innen = l.x > t.x0 && l.x < t.x1 && l.z > t.z0 && l.z < t.z1, q = Math.cos(l.gier) * (lx - l.x) - Math.sin(l.gier) * (lz - l.z);
    this.luefter.gain.setTargetAtTime((innen ? 0.42 : 0.2) / (1 + d * (innen ? 0.12 : 0.32)), jetzt, 0.25); this.lpan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, q / (d + 1.5))), jetzt, 0.2);
    const takt = { tropfen: () => 0.7 + this.z() * 4.5, rohr: () => 14 + this.z() * 30 }; for (const n in takt) if ((this.uhr[n] -= dt) < 0) { this.uhr[n] = takt[n](); this[n](); }
    const v = Math.hypot(l.vx, l.vz), weite = v > 3 ? 1.15 : 0.75; if (this.inLuft && l.amBoden) { this.schritt(this.grund(l), 0.5); this.weg = l.weg; } this.inLuft = !l.amBoden; if (l.amBoden && l.weg - this.weg > weite) { this.weg = l.weg; this.schritt(this.grund(l), l.auge < 1.3 ? 0.13 : v > 3 ? 0.42 : 0.27); }
  }
}
// Zum Prüfen: jedes Geräusch einzeln rechnen und Lautstärke messen
export async function tonProbe() {
  const aus = {}, tuer = { x: 5.85, z: -1.1 };
  for (const n of ['grund', 'tropfen', 'rohr', 'auf', 'zu', 'schloss', 'klemmt', 'flackern', 'beton', 'nass', 'alles']) {
    const c = new OfflineAudioContext(2, 44100 * 6, 44100), t = new Ton(c); t.start(); t.hoerer = { x: 6, y: 1.6, z: 0, gier: 0 };
    if (n === 'grund' || n === 'alles') t.luefter.gain.value = 0.2; else for (const w of t.luft) w.g.disconnect();
    const mach = k => k === 'tropfen' || k === 'rohr' ? t[k]() : ['auf', 'zu', 'schloss', 'klemmt'].includes(k) ? t.tuer(tuer, k) : k === 'flackern' ? t.flackern(1) : k === 'beton' || k === 'nass' ? t.schritt(k, 0.27) : 0;
    if (n === 'alles') for (const k of ['tropfen', 'rohr', 'auf', 'schloss', 'flackern', 'beton']) mach(k); else mach(n);
    const b = await c.startRendering(); let s = 0, q = 0, kaputt = 0; for (const v of b.getChannelData(0)) { s = Math.max(s, Math.abs(v)); q += v * v; if (!Number.isFinite(v)) kaputt++; } aus[n] = { spitze: +(20 * Math.log10(s + 1e-9)).toFixed(1), mittel: +(10 * Math.log10(q / b.length + 1e-12)).toFixed(1), kaputt };
  } return aus;
}
