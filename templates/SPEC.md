# Character Pack — spesifikasi untuk AI/dev

Paket ini dibuat otomatis oleh AutoTrace Character dari satu gambar. Gunakan sebagai acuan: **jangan menggambar ulang karakter**, cukup impor dan gerakkan.

## File
- `character.json` — manifest (ukuran, palet, daftar bagian: id, role, pivot, bbox).
- `character.js` — memuat manifest + `parts/*.js` menjadi satu objek `{width,height,parts:[{id,role,pivot,bbox,shapes:[{fill,d}]}]}`.
- `parts/<id>.js` — data satu bagian (path SVG `d` + warna). Jangan diedit manual.
- `draw.js` — `draw(ctx, character, pose, {bg})`.
- `anim.js` — `pose(character, t, {talk})`; tempat menambah animasi baru.
- `render.js` — render ke MP4 lewat ffmpeg. `reference.png` — gambar sumber untuk perbandingan.

## Konvensi
- Koordinat piksel, origin kiri-atas, ukuran `width × height`.
- `parts` urut dari bawah ke atas (z-order). Fill-rule `evenodd` (lubang = sub-path).
- Transform bagian: translate(pivot + dx,dy) → rotate(rot) → scale(sx,sy) → translate(-pivot). Rotasi dalam radian.
- `role`: body, head, eye, mouth, hair, arm, static. Tidak ada hierarki parent: tiap bagian bergerak sendiri, jadi gerakan yang menggeser kepala harus diberikan ke bagian wajah juga.

## Pakai
```
npm install        # @napi-rs/canvas
node render.js --dur=4 --talk=1 --out=out.mp4   # perlu ffmpeg
```
Untuk animasi baru: tulis fungsi `pose(character, t)` yang mengembalikan `{partId:{dx,dy,rot,sx,sy}}`, lalu panggil `draw()` tiap frame.
