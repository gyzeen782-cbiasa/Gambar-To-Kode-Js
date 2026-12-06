/* draw.js — menggambar karakter ke canvas 2D. Dipakai browser (preview) dan Node (@napi-rs/canvas). */
(function (r) {
  'use strict';
  const cache = new WeakMap();
  const PD = () => typeof Path2D !== 'undefined' ? Path2D : require('@napi-rs/canvas').Path2D;
  /* draw(ctx, character, pose?, {bg?, clear?}) — pose: {partId:{dx,dy,rot,sx,sy}} (rot dalam radian, skala & rotasi di sekitar pivot) */
  function draw(ctx, ch, pose, o) {
    o = o || {}; const P = PD();
    if (o.clear !== false) ctx.clearRect(0, 0, ch.width, ch.height);
    if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, ch.width, ch.height); }
    for (const p of ch.parts) {
      const q = (pose && pose[p.id]) || {};
      ctx.save();
      ctx.translate(p.pivot[0] + (q.dx || 0), p.pivot[1] + (q.dy || 0));
      ctx.rotate(q.rot || 0);
      ctx.scale(q.sx == null ? 1 : q.sx, q.sy == null ? 1 : q.sy);
      ctx.translate(-p.pivot[0], -p.pivot[1]);
      for (const s of p.shapes) {
        let path = cache.get(s); if (!path) cache.set(s, path = new P(s.d));
        ctx.fillStyle = s.fill; ctx.fill(path, 'evenodd');
      }
      ctx.restore();
    }
  }
  const api = { draw };
  if (typeof module === 'object' && module.exports) module.exports = api; else r.CharDraw = api;
})(typeof window !== 'undefined' ? window : this);
