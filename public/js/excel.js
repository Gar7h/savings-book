// Reading and writing Excel files. Check here if an import looks wrong.
function parseMoney(value) {
  if (typeof value === 'number') return value;
  let s = String(value ?? '').replace(/[^\d.,-]/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');   // 1.500.000,50
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');                 // 1,500,000.50
  else s = s.replace(',', '.');
  return parseFloat(s) || 0;
}

// Returns "YYYY-MM-DD", or null if the date cannot be read. Text dates are day first.
function parseDate(value) {
  if (typeof value === 'number' && value > 20000 && value < 80000) {
    const d = XLSX.SSF.parse_date_code(value);
    return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
  }
  const s = String(value ?? '').trim().toLowerCase();
  let m, year, month, day;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) [, year, month, day] = m;
  else if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/))) [, day, month, year] = m;
  else if ((m = s.match(/^(\d{1,2})[\s-]+([a-z]+)[\s-]+(\d{2,4})$/))) {
    const names = { jan:1, feb:2, mar:3, apr:4, may:5, mei:5, jun:6, jul:7, aug:8, agu:8, sep:9, oct:10, okt:10, nov:11, dec:12, des:12 };
    [, day, , year] = m;
    month = names[m[2].slice(0, 3)];
  } else return null;
  year = Number(year) < 100 ? Number(year) + 2000 : Number(year);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? `${year}-${pad(month)}-${pad(day)}` : null;
}

// Turns one sheet into { opening, entries }, or null if it has no CR, DB and Date headers.
function readSheet(sheet) {
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
  const names = { act:['activity'], cr:['cr','credit'], db:['db','debit'], date:['date','tanggal'], now:['now'] };
  let start = -1;
  const col = {};
  for (let r = 0; r < Math.min(30, rows.length) && start < 0; r++) {
    const head = (rows[r] || []).map(x => String(x ?? '').trim().toLowerCase());
    for (const key in names) col[key] = head.findIndex(h => names[key].includes(h));
    if (col.cr >= 0 && col.db >= 0 && col.date >= 0) start = r + 1;
  }
  if (start < 0) return null;

  const data = { opening: 0, entries: [] };
  let lastDate = null;
  for (const row of rows.slice(start)) {
    const cr = parseMoney(row[col.cr]), db = parseMoney(row[col.db]);
    const act = String(row[col.act] ?? '').trim() || '(no activity)';
    if ((!cr && !db) || /^(grand )?total\b/i.test(act)) continue;
    if (!data.entries.length && col.now >= 0 && row[col.now] != null) data.opening = parseMoney(row[col.now]) - cr + db;
    lastDate = parseDate(row[col.date]) || lastDate;   // blank date: same as the entry above
    data.entries.push({ id: newId(), d: lastDate, act, cr, db });
  }
  return data;
}

// Uses the last sheet that has entries.
async function importFile(file) {
  const book = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const found = book.SheetNames.map(name => ({ name, data: readSheet(book.Sheets[name]) }))
    .filter(s => s.data && s.data.entries.length);
  return found.pop() || null;
}

function exportFile(data) {
  let now = data.opening;
  const rows = [['Date','Activity','CR','DB','NOW']];
  [...data.entries].sort((a, b) => (a.d || '').localeCompare(b.d || '')).forEach(e => {
    now += e.cr - e.db;
    rows.push([e.d || '', e.act, e.cr, e.db, now]);
  });
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), 'Saving book');
  XLSX.writeFile(book, 'saving-book-backup.xlsx');
}
