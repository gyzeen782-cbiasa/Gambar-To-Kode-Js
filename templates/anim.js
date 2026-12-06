/* anim.js — template animasi berbasis role. pose(character, t detik, {talk}) -> {partId:{dx,dy,rot,sx,sy}}.
   Tambah gerakan baru dengan menambah `case` role di sini; jangan ubah parts/*.js. */
(function (r) {
  'use strict';
  const s = Math.sin;
  function pose(ch, t, o) {
    o = o || {}; const out = {}, bob = s(t * 2.2 + 0.3);
    ch.parts.forEach((p, i) => {
      const q = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 }, ph = i * 0.7;
      switch (p.role) {
        case 'body': q.dy = 1.2 * bob; break;                       // napas
        case 'head': q.dy = 2 * bob; break;                         // kepala + wajah naik-turun serempak
        case 'eye': { q.dy = 2 * bob; const k = t % 3.4; q.sy = k > 3.2 ? Math.max(0.08, Math.abs(k - 3.3) / 0.1) : 1; break; } // kedip tiap 3,4 dtk
        case 'mouth': q.dy = 2 * bob; if (o.talk) q.sy = 0.35 + 0.65 * Math.abs(s(t * 11 + ph)); break;
        case 'hair': q.dy = 2 * bob; q.rot = 0.045 * s(t * 2.1 + ph); break;
        case 'arm': q.dy = 1.2 * bob; q.rot = 0.09 * s(t * 2.4 + ph); break;
      }
      out[p.id] = q;
    });
    return out;
  }
  const api = { pose };
  if (typeof module === 'object' && module.exports) module.exports = api; else r.AnimPose = api;
})(typeof window !== 'undefined' ? window : this);
