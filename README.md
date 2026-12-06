# AutoTrace · Character Pack
Gambar → hapus background → trace (Bezier) → tentukan bagian & pivot → unduh **Character Pack** (Node.js + canvas + ffmpeg).
Semua jalan di browser (Web Worker), jadi cocok untuk **GitHub Pages**.

## Deploy
1. Push seluruh isi folder ini ke repo GitHub.
2. Settings → Pages → Source: *Deploy from a branch* → `main` / root.
3. Buka `https://<user>.github.io/<repo>/` (harus http/https, bukan `file://`).

Lokal: `npx serve .` atau `python3 -m http.server`.

## Struktur
`index.html` · `assets/{style.css,app.js,zip.js,worker.js}` · `lib/engine.js` (mesin trace) · `templates/` (draw, anim, render, SPEC, package.json yang masuk ke ZIP).

## Pack hasil unduhan
`npm install` lalu `node render.js --dur=4 --talk=1 --out=out.mp4` (butuh ffmpeg; Termux: `pkg install ffmpeg`). Detail di `SPEC.md` di dalam pack.
