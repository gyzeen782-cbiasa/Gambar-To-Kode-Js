#!/usr/bin/env node
/* node render.js [--dur=4] [--fps=30] [--talk=1] [--bg=#ffffff] [--out=out.mp4]   (butuh ffmpeg di PATH) */
const { createCanvas } = require('@napi-rs/canvas'), { spawn } = require('child_process');
const { draw } = require('./draw.js'), { pose } = require('./anim.js'), ch = require('./character.js');
const a = Object.fromEntries(process.argv.slice(2).map(x => x.replace(/^--/, '').split('=')));
const fps = +a.fps || ch.fps || 30, dur = +a.dur || ch.duration || 4, out = a.out || 'out.mp4', talk = a.talk === '1', bg = a.bg || '#ffffff';
(async () => {
  const cv = createCanvas(ch.width, ch.height), ctx = cv.getContext('2d');
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise(res => ff.on('close', res));
  for (let i = 0, n = Math.round(fps * dur); i < n; i++) {
    draw(ctx, ch, pose(ch, i / fps, { talk }), { bg });
    if (!ff.stdin.write(cv.toBuffer('image/png'))) await new Promise(res => ff.stdin.once('drain', res));
  }
  ff.stdin.end(); await closed; console.log('selesai →', out);
})();
