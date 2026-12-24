// Farben und Eigenschaften je Material: [Farbe, Rauheit, Metall]. Bild und spätere Lichtrechnung benutzen dieselben Farben.
export const STOFFE = {
  beton: [0x8b877e, 0.92, 0], boden: [0x5f625e, 0.55, 0], decke: [0x7d776b, 0.95, 0], wand: [0xc9c3b0, 0.8, 0], sockel: [0x77806c, 0.6, 0],
  stahl: [0x6f777a, 0.55, 0.3], drucktuer: [0x7c8486, 0.5, 0.4], eisen: [0x33322d, 0.5, 0.6], gestell: [0xa9aca6, 0.5, 0.3], blech: [0x8f9594, 0.4, 0.55],
  wolle: [0x5a564e, 1, 0], matratze: [0xb9b6ab, 0.95, 0], kissen: [0xc2c3bf, 0.95, 0], holz: [0x7a5a3a, 0.75, 0], karton: [0x857052, 0.9, 0],
  gruen: [0x5f7a4d, 0.5, 0.2], rohrgelb: [0xa8923c, 0.5, 0.2], rohrrot: [0x8a4038, 0.5, 0.2], rohrblau: [0x7f95a3, 0.5, 0.2],
  rot: [0x8a2a22, 0.45, 0.2], schwarz: [0x141414, 0.35, 0], papier: [0xd8d2bc, 0.9, 0], leinen: [0x8c8468, 0.95, 0],
  stoffblau: [0x2f3d52, 0.95, 0], handtuch: [0xb4bab8, 0.95, 0], koffer: [0x5c3723, 0.55, 0],
  zarge: [0x5d6059, 0.4, 0.3], messing: [0x9a7434, 0.35, 0.9], splitter: [0x8a8068, 0.9, 0],
  email: [0xe6e3d8, 0.25, 0], korb: [0x3a3b36, 0.6, 0.5], lampenglas: [0x8a8676, 0.3, 0], sand: [0xb9a67c, 1, 0], rost: [0x6e4a32, 0.85, 0.2], gummi: [0x18181a, 0.8, 0],
};
// Leuchtende Flächen (kein Schatten, immer hell)
export const LEUCHTEN = { warm: 0xffd9a0, kalt: 0xe8f0ff, tag: 0xf4f6ff };
export const LICHT = { warm: 0xffc47e, kalt: 0xdfe8ff, staerke: 7, grund: 0.05 };
// Große Flächen bekommen später eine eigene Lichtkarte (Schritt 3), alles andere fragt das Lichtgitter ab.
export const LICHTKARTE = ['beton', 'boden', 'decke', 'wand', 'sockel'];
// Lichtgitter: an jedem Punkt Licht aus sechs Richtungen. Waagrecht alle 15 cm und so versetzt, dass in jeder 30-cm-Wand zwei Punkte liegen:
// jeder nimmt das Licht seiner Seite, darum schlägt kein Licht aus dem Nachbarraum durch.
export const GITTER = { von: [-5.175, 0.15, -9.225], bis: [29.475, 2.3, 6.225], zahl: [232, 6, 104] };
// Diese Teile werfen in der Lichtrechnung keinen Schatten (dünne Drähte würden nur Flecken machen)
export const OHNE_SCHATTEN = ['korb', 'splitter'];
// Tageslicht durch den Spalt am Tunneltor: leuchtende Fläche, Mitte, Breite, Höhe, scheint nach +z
export const TAGESLICHT = [{ x: -3.14, y: 1.25, z: -8.95, breite: 0.26, hoehe: 2.4, watt: 210, farbe: [0.82, 0.9, 1] }];
// Lampen für die Lichtrechnung in Blender (Watt nach Blender-Art, Radius der leuchtenden Kugel in m)
export const LAMPENLICHT = { warm: { watt: 60, farbe: [1, 0.72, 0.42] }, kalt: { watt: 80, farbe: [0.85, 0.92, 1] }, radius: 0.11,
  roehre: { watt: 30, farbe: [0.85, 0.94, 1], laenge: 1.2, breite: 0.09 } };   // Leuchtstoffröhren: leuchtende Streifen nach unten
