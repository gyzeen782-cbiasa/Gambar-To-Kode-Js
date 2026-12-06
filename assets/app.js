(() => {
  'use strict';
  const $ = i => document.getElementById(i), MAXD = 900;
  const S = { parts: [], assign: [], paths: [], sel: null, mode: 'assign', view: 'trace', play: false, ch: null };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cv = $('cv'), cx = cv.getContext('2d'), pv = $('pv'); let worker, t0 = 0;
  const toast = m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(() => t.hidden = true, 2400); };
  const status = m => $('status').textContent = m;
  ['tol', 'colors', 'minArea'].forEach(k => $(k).oninput = () => $('o-' + k).textContent = $(k).value);

  /* ---------- 1 · gambar ---------- */
  $('pick').onclick = () => $('f').click();
  $('f').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onerror = () => toast('Gambar tidak bisa dibuka.');
    im.onload = () => {
      const k = Math.min(1, MAXD / Math.max(im.width, im.height)), W = Math.round(im.width * k), H = Math.round(im.height * k);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
      S.src = x.getImageData(0, 0, W, H); S.W = W; S.H = H;
      S.name = f.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-') || 'karakter'; $('cname').value = S.name;
      pv.width = W; pv.height = H; pv.getContext('2d').putImageData(S.src, 0, 0);
      URL.revokeObjectURL(url); $('fname').textContent = f.name + ' · ' + W + '×' + H;
      $('go').disabled = false; status('Siap di-trace.');
    };
    im.src = url;
  };

  function removeBg(id, tol) {   // flood-fill dari tepi, warna sudut sebagai acuan
    const d = id.data, W = id.width, H = id.height, N = W * H, t2 = tol * tol;
    const seeds = [0, W - 1, (H - 1) * W, N - 1].map(i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    const ok = i => { if (d[i * 4 + 3] < 8) return true; for (const s of seeds) { const a = d[i * 4] - s[0], b = d[i * 4 + 1] - s[1], c = d[i * 4 + 2] - s[2]; if (a * a + b * b + c * c <= t2) return true; } return false; };
    const seen = new Uint8Array(N), st = new Int32Array(N); let n = 0;
    const push = i => { if (!seen[i] && ok(i)) { seen[i] = 1; st[n++] = i; } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (n) { const i = st[--n], x = i % W; d[i * 4 + 3] = 0; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < N - W) push(i + W); }
  }

  $('go').onclick = () => {
    const id = new ImageData(new Uint8ClampedArray(S.src.data), S.W, S.H);
    if ($('bgOn').checked) removeBg(id, +$('tol').value);
    S.work = id; const wc = document.createElement('canvas'); wc.width = S.W; wc.height = S.H; wc.getContext('2d').putImageData(id, 0, 0); S.wc = wc;
    if (worker) worker.terminate(); worker = new Worker('assets/worker.js');
    $('go').disabled = true; $('progress').hidden = false; $('bar').style.width = '0';
    const fail = m => { status('Gagal: ' + m); $('go').disabled = false; $('progress').hidden = true; };
    worker.onmessage = e => { const m = e.data; if (m.type === 'progress') { $('bar').style.width = Math.round(m.frac * 100) + '%'; status('Memproses: ' + m.name); } else if (m.type === 'done') done(m.result); else fail(m.message); };
    worker.onerror = () => fail('worker tidak termuat — buka lewat http(s), bukan file://');
    const buf = id.data.buffer.slice(0);
    worker.postMessage({ width: S.W, height: S.H, buffer: buf, opts: { mode: 'color', colors: +$('colors').value, minArea: +$('minArea').value, holes: true, maxShapes: 200 } }, [buf]);
  };

  function done(res) {
    S.res = res; S.paths = res.shapes.map(s => new Path2D(s.d)); S.assign = res.shapes.map(() => null); S.parts = []; S.sel = null; S.ch = null; S.play = false;
    cv.width = S.W; cv.height = S.H; $('progress').hidden = true; $('go').disabled = false; $('ed').hidden = false;
    status(res.shapes.length + ' shape' + (res.stats ? ' · ' + res.stats.ms + ' ms' : ''));
    score(); renderParts(); frame(); $('ed').scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------- karakter dari shape + bagian ---------- */
  function bbox(sh) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    sh.forEach(s => { const n = s.d.match(/-?\d*\.?\d+/g) || []; for (let i = 0; i + 1 < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } });
    return [a, b, c, d].map(v => Math.round(v * 10) / 10);
  }
  function piv(role, b) {
    const cx_ = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, R = Math.round;
    if (role === 'eye' || role === 'mouth') return [R(cx_), R(cy)];
    if (role === 'hair' || role === 'arm') return [R(cx_), R(b[1])];
    return [R(cx_), R(b[3])];
  }
  function char() {
    if (S.ch) return S.ch;
    const by = {}; S.assign.forEach((a, i) => (by[a || 'base'] = by[a || 'base'] || []).push(i));
    const parts = [];
    [{ id: 'base', role: 'body' }, ...S.parts].forEach(d => {
      const ix = by[d.id]; if (!ix) return;
      const shapes = ix.map(i => ({ fill: S.res.shapes[i].fill, d: S.res.shapes[i].d })), bb = bbox(shapes);
      parts.push({ id: d.id, role: d.role, pivot: d.pivot || piv(d.role, bb), bbox: bb, shapes, z: ix[0] });
    });
    parts.sort((a, b) => a.z - b.z); parts.forEach(p => delete p.z);
    return S.ch = { width: S.W, height: S.H, parts };
  }

  function score() {
    const c = document.createElement('canvas'); c.width = S.W; c.height = S.H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, S.W, S.H);
    CharDraw.draw(x, char(), null, { clear: false });
    const a = x.getImageData(0, 0, S.W, S.H).data, b = S.work.data; let e = 0;
    for (let i = 0; i < a.length; i += 4) { const al = b[i + 3] / 255; for (let k = 0; k < 3; k++) e += Math.abs(a[i + k] - (b[i + k] * al + 255 * (1 - al))); }
    $('score').textContent = (100 * (1 - e / (S.W * S.H * 3 * 255))).toFixed(1) + '%';
  }

  /* ---------- kanvas ---------- */
  function frame(t) {
    if (S.view === 'photo' && !S.play) { cx.clearRect(0, 0, S.W, S.H); cx.drawImage(S.wc, 0, 0); return; }
    const ch = char();
    if (S.play) { CharDraw.draw(cx, ch, AnimPose.pose(ch, t || 0, { talk: $('talk').checked })); return; }
    CharDraw.draw(cx, ch);
    cx.lineWidth = S.W / 220; cx.strokeStyle = '#b23a82'; cx.fillStyle = '#b23a82';
    S.assign.forEach((a, i) => { if (a && a === S.sel) cx.stroke(S.paths[i]); });
    const p = ch.parts.find(q => q.id === S.sel);
    if (p) { cx.beginPath(); cx.arc(p.pivot[0], p.pivot[1], S.W / 70, 0, 7); cx.fill(); }
  }
  function loop(ts) { if (!S.play) return; frame((ts - t0) / 1000); requestAnimationFrame(loop); }
  const invalidate = () => { S.ch = null; frame(); };

  cv.onpointerdown = e => {
    if (S.play || S.view === 'photo') return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * S.W / r.width, y = (e.clientY - r.top) * S.H / r.height;
    const part = S.parts.find(p => p.id === S.sel); if (!part) return toast('Buat dan pilih bagian dulu.');
    if (S.mode === 'pivot') { part.pivot = [Math.round(x), Math.round(y)]; return invalidate(); }
    let hit = -1; for (let i = S.paths.length - 1; i >= 0; i--) if (cx.isPointInPath(S.paths[i], x, y, 'evenodd')) { hit = i; break; }
    if (hit < 0) return;
    const fill = S.res.shapes[hit].fill, set = $('same').checked ? S.res.shapes.map((s, i) => s.fill === fill ? i : -1).filter(i => i >= 0) : [hit];
    const off = S.assign[hit] === S.sel;
    set.forEach(i => S.assign[i] = off ? null : S.sel);
    renderParts(); invalidate(); score();
  };

  /* ---------- bagian ---------- */
  function renderParts() {
    const n = {}; S.assign.forEach(a => { if (a) n[a] = (n[a] || 0) + 1; });
    $('plist').innerHTML = S.parts.length ? S.parts.map(p => `<li class="part"><button class="btn sel" data-a="sel" data-id="${p.id}" aria-pressed="${p.id === S.sel}">${esc(p.name)}<small>${p.role} · ${n[p.id] || 0}</small></button><button class="btn sm" data-a="del" data-id="${p.id}" aria-label="Hapus ${esc(p.name)}">✕</button></li>`).join('') : '<li class="mu">Belum ada bagian. Semua shape masuk "base" (badan).</li>';
  }
  $('plist').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id;
    if (b.dataset.a === 'sel') S.sel = id;
    else { S.parts = S.parts.filter(p => p.id !== id); S.assign = S.assign.map(a => a === id ? null : a); if (S.sel === id) S.sel = null; }
    renderParts(); invalidate(); score();
  };
  $('addPart').onclick = () => {
    const name = $('pname').value.trim(); if (!name) return toast('Isi nama bagian dulu.');
    const b = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part'; let id = b, k = 2;
    while (id === 'base' || S.parts.some(p => p.id === id)) id = b + '-' + k++;
    S.parts.push({ id, name, role: $('prole').value, pivot: null }); S.sel = id; $('pname').value = ''; renderParts(); invalidate();
  };
  const setPressed = (ids, on) => ids.forEach(i => $(i).setAttribute('aria-pressed', i === on));
  $('mAssign').onclick = () => { S.mode = 'assign'; setPressed(['mAssign', 'mPivot'], 'mAssign'); };
  $('mPivot').onclick = () => { S.mode = 'pivot'; setPressed(['mAssign', 'mPivot'], 'mPivot'); toast('Ketuk kanvas untuk menaruh pivot.'); };
  $('vTrace').onclick = () => { S.view = 'trace'; setPressed(['vTrace', 'vPhoto'], 'vTrace'); frame(); };
  $('vPhoto').onclick = () => { S.view = 'photo'; setPressed(['vTrace', 'vPhoto'], 'vPhoto'); frame(); };
  $('play').onclick = () => {
    S.play = !S.play; $('play').setAttribute('aria-pressed', S.play); $('play').textContent = S.play ? 'Stop' : 'Putar animasi';
    if (S.play) { t0 = performance.now(); requestAnimationFrame(loop); } else frame();
  };

  /* ---------- ekspor ---------- */
  $('dl').onclick = async () => {
    try {
      const ch = char(), name = ($('cname').value.trim() || 'karakter').replace(/[^\w-]+/g, '-');
      const T = await Promise.all(['draw.js', 'anim.js', 'render.js', 'package.json', 'SPEC.md'].map(f => fetch('templates/' + f).then(r => { if (!r.ok) throw new Error(f); return r.text(); })));
      const meta = { name, width: ch.width, height: ch.height, fps: 30, duration: 4, palette: [...new Set(ch.parts.flatMap(p => p.shapes.map(s => s.fill)))], parts: ch.parts.map(p => ({ id: p.id, role: p.role, pivot: p.pivot, bbox: p.bbox, shapes: p.shapes.length })) };
      const table = '\n## Bagian karakter ini\n| id | role | pivot | bbox | shape |\n|---|---|---|---|---|\n' + meta.parts.map(p => `| ${p.id} | ${p.role} | ${p.pivot} | ${p.bbox} | ${p.shapes} |`).join('\n') + '\n';
      const png = new Uint8Array(await (await new Promise(r => S.wc.toBlob(r))).arrayBuffer());
      const files = [
        { name: 'character.json', data: JSON.stringify(meta, null, 1) },
        { name: 'character.js', data: "const m = require('./character.json');\nmodule.exports = { ...m, parts: m.parts.map(p => require('./parts/' + p.id + '.js')) };\n" },
        ...ch.parts.map(p => ({ name: 'parts/' + p.id + '.js', data: 'module.exports = ' + JSON.stringify(p) + ';\n' })),
        { name: 'draw.js', data: T[0] }, { name: 'anim.js', data: T[1] }, { name: 'render.js', data: T[2] }, { name: 'package.json', data: T[3] },
        { name: 'SPEC.md', data: T[4] + table }, { name: 'reference.png', data: png }
      ].map(f => ({ ...f, name: name + '/' + f.name }));
      const a = document.createElement('a'); a.href = URL.createObjectURL(Zip.make(files)); a.download = name + '-pack.zip'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('ZIP diunduh.');
    } catch (err) { toast('Gagal ekspor: ' + err.message); }
  };
})();
