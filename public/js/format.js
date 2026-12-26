// Small helpers for showing values.
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const pad = n => String(n).padStart(2, '0');
const rupiah = n => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
const escapeHtml = v => String(v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const total = (rows, key) => rows.reduce((sum, r) => sum + r[key], 0);
const balanceOf = data => data.opening + total(data.entries, 'cr') - total(data.entries, 'db');
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
