// Minimal dependency-free PDF writer (text only, Courier, A4).
export function makePDF(lines) {
  const esc = t => t.replace(/[^\x20-\x7E]/g, '?').replace(/([\\()])/g, '\\$1');
  const wrapped = lines.flatMap(l => l.match(/.{1,84}/g) || ['']);
  const per = 52, pages = [];
  for (let i = 0; i < wrapped.length; i += per) pages.push(wrapped.slice(i, i + per));
  const o = [null, '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + 2 * i} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];
  pages.forEach((p, i) => {
    const c = 'BT /F1 10 Tf 12 TL 40 800 Td\n' + p.map(l => `(${esc(l)}) '`).join('\n') + '\nET';
    o.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`);
    o.push(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
  });
  let out = '%PDF-1.4\n'; const off = [];
  for (let i = 1; i < o.length; i++) { off[i] = out.length; out += `${i} 0 obj\n${o[i]}\nendobj\n`; }
  const x = out.length;
  out += `xref\n0 ${o.length}\n0000000000 65535 f \n` + off.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') +
    `trailer\n<< /Size ${o.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' });
}
