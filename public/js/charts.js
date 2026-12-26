// The two charts.
let charts = [];

function drawCharts(yearRows, shownRows) {
  charts.forEach(c => c.destroy());

  const months = {};
  yearRows.filter(r => r.d).forEach(r => {
    const m = (months[r.d.slice(0, 7)] ||= { cr: 0, db: 0 });
    m.cr += r.cr;
    m.db += r.db;
  });
  const keys = Object.keys(months).sort();

  const spent = {};
  shownRows.filter(r => r.db).forEach(r => {
    const a = (spent[r.act.toLowerCase()] ||= { name: r.act, sum: 0 });
    a.sum += r.db;
  });
  const top = Object.values(spent).sort((a, b) => b.sum - a.sum).slice(0, 10);

  charts = [
    new Chart(document.getElementById('trend'), {
      type: 'bar',
      data: {
        labels: keys.map(k => MONTHS[k.slice(5) - 1].slice(0, 3) + ' ' + k.slice(0, 4)),
        datasets: [
          { label: 'Earned', data: keys.map(k => months[k].cr), backgroundColor: '#1f9e7a' },
          { label: 'Spent', data: keys.map(k => months[k].db), backgroundColor: '#d1495b' }
        ]
      },
      options: { maintainAspectRatio: false }
    }),
    new Chart(document.getElementById('activities'), {
      type: 'bar',
      data: { labels: top.map(a => a.name), datasets: [{ label: 'Spent', data: top.map(a => a.sum), backgroundColor: '#d1495b' }] },
      options: { indexAxis: 'y', maintainAspectRatio: false }
    })
  ];
}
