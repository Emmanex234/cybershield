const COMMON = ['password','qwerty','letmein','admin','welcome','iloveyou','monkey','dragon','football','login'];
const LABELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];
/** Runs entirely in memory; the password is never stored or sent anywhere. */
export function rate(p) {
  if (!p) return { idx: -1, bits: 0, label: '', tips: [] };
  const pool = (/[a-z]/.test(p) ? 26 : 0) + (/[A-Z]/.test(p) ? 26 : 0) + (/\d/.test(p) ? 10 : 0) + (/[^A-Za-z0-9]/.test(p) ? 33 : 0);
  let bits = p.length * Math.log2(pool), tips = [];
  if (COMMON.some(c => p.toLowerCase().includes(c))) { bits -= 25; tips.push('Contains a very common password/word'); }
  if (/(.)\1{2,}/.test(p)) { bits -= 10; tips.push('Avoid repeated characters'); }
  if (/(abc|123|qwe|asd|789)/i.test(p)) { bits -= 10; tips.push('Avoid sequences and keyboard patterns'); }
  if (p.length < 12) tips.push('Use at least 12 characters (a passphrase of 4+ random words is ideal)');
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p)) tips.push('Mix upper and lower case');
  if (!/\d/.test(p)) tips.push('Add digits');
  if (!/[^A-Za-z0-9]/.test(p)) tips.push('Add symbols');
  bits = Math.max(0, Math.round(bits));
  const idx = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  return { idx, bits, label: LABELS[idx], tips: tips.length ? tips : ['Looks good. Use a unique password per site and enable MFA.'] };
}
