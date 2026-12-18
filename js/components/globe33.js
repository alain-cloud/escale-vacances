// Orthographic projection. Reuse the bundled 1080 x 540 equirectangular map.
let texture;
export async function globe(canvas, visited, onPick, signal) {
  const map = await (texture ??= fetch(new URL('../../data/world.json', import.meta.url))
    .then((r) => r.json())
    .catch((err) => {
      texture = null;
      throw err;
    }));
  if (signal.aborted) return;
  const image = document.createElement('canvas');
  image.width = 1080;
  image.height = 540;
  const g = image.getContext('2d');
  g.fillStyle = '#1359a4';
  g.fillRect(0, 0, 1080, 540);
  g.strokeStyle = '#518bad';
  g.lineWidth = 0.55;
  for (const [code, d] of Object.entries(map)) {
    const path = new Path2D(d);
    g.fillStyle = visited.has(code) ? '#ffc757' : '#bde6fa';
    g.fill(path);
    g.stroke(path);
  }
  const pixels = g.getImageData(0, 0, 1080, 540).data,
    ctx = canvas.getContext('2d');
  const rad = Math.PI / 180,
    n = canvas.width,
    half = n / 2,
    frame = ctx.createImageData(n, n);
  let lat = 35,
    lon = 0,
    zoom = 1,
    points = [],
    drag,
    raf;
  function draw() {
    raf = null;
    const r = (half - 6) * zoom,
      a = lat * rad,
      s = Math.sin(a),
      c = Math.cos(a),
      dst = frame.data;
    dst.fill(0);
    for (let j = 0; j < n; j++) {
      const y = (half - j) / r;
      for (let i = 0; i < n; i++) {
        const x = (i - half) / r,
          z2 = 1 - x * x - y * y;
        if (z2 < 0) continue;
        const z = Math.sqrt(z2);
        const u = ((Math.atan2(x, z * c - y * s) / rad + lon + 540) % 360) * 3;
        const v = (90 - Math.asin(Math.max(-1, Math.min(1, z * s + y * c))) / rad) * 3;
        const src = 4 * (Math.floor(u) + 1080 * Math.min(539, Math.floor(v))),
          idx = 4 * (j * n + i);
        const light = 0.64 + 0.36 * z + 0.12 * y - 0.1 * x;
        for (let k = 0; k < 3; k++) dst[idx + k] = pixels[src + k] * light;
        dst[idx + 3] = 255;
      }
    }
    ctx.putImageData(frame, 0, 0);
    for (const p of points) {
      const b = p.lat * rad,
        l = (p.lon - lon) * rad,
        f = Math.cos(b),
        z = f * Math.cos(l);
      if (z * c + Math.sin(b) * s < 0) continue;
      const x = half + r * f * Math.sin(l),
        y = half - r * (Math.sin(b) * c - z * s);
      ctx.beginPath();
      ctx.arc(x, y, p.main ? 7 : 4, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const refresh = () => {
    lat = Math.max(-90, Math.min(90, lat));
    lon = ((lon + 540) % 360) - 180;
    if (!raf) raf = requestAnimationFrame(draw);
  };
  const pan = (x, y) => {
    lon += x;
    lat += y;
    refresh();
  };
  canvas.onpointerdown = (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    drag = { x: ev.clientX, y: ev.clientY, lat, lon };
  };
  canvas.onpointermove = (ev) => {
    if (!drag) return;
    const step = 120 / (canvas.clientWidth * zoom);
    lon = drag.lon + (drag.x - ev.clientX) * step;
    lat = drag.lat + (ev.clientY - drag.y) * step;
    refresh();
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerup = (ev) => {
    if (!drag) return;
    const moved = Math.hypot(drag.x - ev.clientX, drag.y - ev.clientY);
    drag = null;
    if (moved > 5) return;
    const box = canvas.getBoundingClientRect();
    const x = (((ev.clientX - box.left) / box.width) * n - half) / ((half - 6) * zoom),
      y = (half - ((ev.clientY - box.top) / box.height) * n) / ((half - 6) * zoom);
    const z = Math.sqrt(1 - x * x - y * y),
      a = lat * rad;
    if (!Number.isFinite(z)) return;
    onPick(
      Math.asin(z * Math.sin(a) + y * Math.cos(a)) / rad,
      ((Math.atan2(x, z * Math.cos(a) - y * Math.sin(a)) / rad + lon + 540) % 360) - 180,
    );
  };
  const arrows = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 15], ArrowDown: [0, -15] };
  canvas.onkeydown = (ev) => {
    if (arrows[ev.key]) {
      ev.preventDefault();
      pan(...arrows[ev.key]);
    }
  };
  signal.addEventListener('abort', () => cancelAnimationFrame(raf));
  return {
    show(p, list) {
      points = list;
      lat = p.lat;
      lon = p.lon;
      refresh();
    },
    pan,
    zoom(by) {
      zoom = Math.min(12, Math.max(1, zoom * by));
      refresh();
    },
  };
}
