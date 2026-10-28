function setup(c) {
  const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  c.width = w * d; c.height = h * d;
  const x = c.getContext('2d'); x.scale(d, d); x.clearRect(0, 0, w, h); x.font = '12px monospace';
  return { x, w, h };
}
export function bars(c, labels, vals, colors) {
  const { x, w, h } = setup(c), m = Math.max(1, ...vals), bw = w / Math.max(1, labels.length);
  vals.forEach((v, i) => {
    const bh = (h - 50) * v / m, cx = i * bw + bw / 2;
    x.fillStyle = colors[i % colors.length]; x.shadowColor = x.fillStyle; x.shadowBlur = 12;
    x.fillRect(i * bw + bw * .2, h - 24 - bh, bw * .6, bh); x.shadowBlur = 0;
    x.textAlign = 'center'; x.fillStyle = '#9ca3af'; x.fillText(labels[i].slice(0, 14), cx, h - 8);
    x.fillStyle = '#fff'; x.fillText(v, cx, h - 30 - bh);
  });
}
export function line(c, labels, vals) {
  const { x, w, h } = setup(c), m = Math.max(1, ...vals), p = 28, step = (w - 2 * p) / Math.max(1, vals.length - 1);
  const pt = i => [p + i * step, h - 30 - (h - 60) * vals[i] / m];
  x.strokeStyle = '#39ff14'; x.shadowColor = '#39ff14'; x.shadowBlur = 10; x.lineWidth = 2; x.beginPath();
  vals.forEach((_, i) => x[i ? 'lineTo' : 'moveTo'](...pt(i))); x.stroke(); x.shadowBlur = 0;
  vals.forEach((v, i) => {
    const [px, py] = pt(i); x.fillStyle = '#39ff14'; x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill();
    x.textAlign = 'center'; x.fillStyle = '#9ca3af'; x.fillText(labels[i], px, h - 8); x.fillStyle = '#fff'; x.fillText(v, px, py - 8);
  });
}
