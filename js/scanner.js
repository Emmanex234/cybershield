const KW = ['login','signin','verify','secure','account','update','bank','confirm','password','wallet','billing','suspend','invoice','recover'];
const SHORT = ['bit.ly','tinyurl.com','t.co','goo.gl','is.gd','ow.ly','cutt.ly','rb.gy'];
const BAD_TLD = ['zip','xyz','top','tk','ml','ga','cf','gq','click','work','country','support'];
const BRANDS = ['paypal','google','microsoft','apple','amazon','facebook','netflix','instagram','binance','dhl','whatsapp'];

/** Static analysis only: the URL string is parsed, never fetched or visited. */
export function analyze(raw) {
  let s = String(raw ?? '').trim();
  if (!s || s.length > 2048 || /[\s<>"']/.test(s)) throw new Error('Enter one URL (max 2048 chars, no spaces or quotes).');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { throw new Error('Invalid URL format.'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Only http/https URLs are supported.');
  const h = u.hostname.toLowerCase(), f = [], add = (id, pts, msg) => f.push({ id, pts, msg });
  const parts = h.split('.'), reg = parts.slice(-2).join('.');
  if (u.protocol === 'http:') add('http', 15, 'Connection is not encrypted (no HTTPS)');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.startsWith('[')) add('ip', 25, 'Host is a raw IP address instead of a domain');
  if (h.includes('xn--')) add('puny', 20, 'Punycode domain (possible look-alike characters)');
  if (u.username || u.password) add('at', 20, 'Embedded credentials/@ can disguise the real host');
  if (parts.length > 4) add('sub', 10, `Excessive subdomains (${parts.length - 2})`);
  if (BAD_TLD.includes(parts.at(-1))) add('tld', 10, `.${parts.at(-1)} is a TLD frequently abused for phishing`);
  if (SHORT.includes(h)) add('short', 15, 'URL shortener hides the final destination');
  const hits = KW.filter(k => (h + u.pathname).includes(k));
  if (hits.length) add('kw', Math.min(5 * hits.length, 20), 'Suspicious keywords: ' + hits.join(', '));
  const brand = BRANDS.find(b => h.includes(b) && !reg.startsWith(b + '.'));
  if (brand) add('brand', 25, `Mentions "${brand}" but the registered domain is ${reg}`);
  if ((h.match(/-/g) || []).length >= 3) add('hyph', 8, 'Many hyphens in the domain name');
  if (s.length > 100) add('len', 8, `Unusually long URL (${s.length} chars)`);
  if (u.port && !['80', '443'].includes(u.port)) add('port', 10, `Non-standard port ${u.port}`);
  if ((s.match(/%[0-9a-f]{2}/gi) || []).length > 5) add('enc', 8, 'Heavy percent-encoding may hide content');
  if (/[?&](redirect|url|next|goto|return)=https?/i.test(u.search)) add('redir', 12, 'Contains an embedded redirect to another URL');
  const score = Math.min(100, f.reduce((a, x) => a + x.pts, 0));
  return { url: u.href, host: h, score, level: score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low', findings: f, time: Date.now() };
}
