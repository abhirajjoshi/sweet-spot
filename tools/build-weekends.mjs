// Builds one page and one share picture per long weekend, from the data and rules in index.html.
// Run from the repository root, with Playwright installed: node tools/build-weekends.mjs
// To add a weekend, add a line to WEEKENDS. The id is the w= part of a planner link.
// It also refreshes the guide links in index.html and sitemap.xml. Pages for past weekends are left as they are.
import {createRequire} from 'node:module';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');

const WEEKENDS = [
  {id: 'lw20270115-20270117', holiday: 'Sankranti', slug: 'sankranti-2027-bangalore'},
  {id: 'lw20270123-20270126', holiday: 'Republic Day', slug: 'republic-day-2027-bangalore'},
  {id: 'lw20270326-20270328', holiday: 'Good Friday', slug: 'good-friday-2027-bangalore'},
];
const SITE = 'https://kabaurkahan.com';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);

const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TYPES = [['Hills', 'Hills'], ['Beach', 'Beaches'], ['Heritage', 'Heritage'], ['Waterfalls', 'Waterfalls'], ['Pilgrimage', 'Pilgrimage']];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dm = d => d.getDate() + ' ' + MONTHS[d.getMonth()];
const wdm = d => WD[d.getDay()] + ' ' + dm(d);

// Everything about the weekend comes from the planner's own functions, so a page cannot disagree with the planner.
const readWeekend = (page, id) => page.evaluate(id => {
  st.city = 'blr'; Object.assign(st.plan, {types: [], quiet: true});
  const l = lwList().find(x => x.id === id);
  if (!l) return null;
  pickWhen(id);
  const {ok} = planResults(), D = CITIES.blr.data, m = l.m;
  const inMonth = it => !it.e && it.s.some(s => m + 1 >= s[0] && m + 1 <= s[2]);
  const holidays = [];
  D.fest.forEach(it => {
    if (it.nh) return;
    it.s.forEach(([y, m1, d1, m2, d2]) => { if (m1 === m2 && d1 === d2) holidays.push([+new Date(y, m1 - 1, d1), it.n]) });
    (it.off || []).forEach(([y, mm, d]) => holidays.push([+new Date(y, mm - 1, d), it.n]));
  });
  return {
    days: l.days, leave: l.leave, holidays, total: D.trip.length,
    places: ok.map(r => ({
      name: r.it.n, quiet: r.state === 'quiet', best: r.wv === 3, tags: r.it.tg,
      note: r.it.cau && ((!r.it.cm && !r.it.ko) || (r.it.cm && r.it.cm.includes(m)) || (r.it.ko && r.it.ko[l.y + '-' + m])) ? r.it.cau : '',
    })),
    skip: D.trip.filter(it => it.c[m] < 2).map(it => it.n),
    events: D.event.filter(inMonth).map(it => ({name: it.n, note: it.note || ''})),
    fruit: D.fruit.filter(inMonth).map(it => ({name: it.n, note: it.note || ''})),
  };
}, id);

function describe(w, data) {
  const [, y, m, d] = /^lw(\d{4})(\d\d)(\d\d)/.exec(w.id).map(Number);
  const start = new Date(y, m - 1, d), end = plus(start, data.days - 1);
  const hol = new Map(data.holidays);
  const days = Array.from({length: data.days}, (_, i) => {
    const date = plus(start, i), name = hol.get(+date);
    const kind = name ? 'hol' : date.getDay() % 6 === 0 ? 'we' : 'leave';
    return {date, kind, text: name || (kind === 'we' ? 'Weekend' : 'Take leave')};
  });
  const same = start.getMonth() === end.getMonth();
  return {
    ...w, ...data, start, end, days, n: data.days, year: y, month: MONTHS[m - 1],
    range: same ? `${start.getDate()}–${dm(end)}` : `${dm(start)} – ${dm(end)}`,
    leaveDays: days.filter(x => x.kind === 'leave').map(x => x.date),
    url: `${SITE}/${w.slug}`,
    planner: `/#c=blr&tab=plan&w=${w.id}`,
  };
}

const CSS = `
:root{--bg:#faf7f2;--card:#fff;--ink:#1f1d1a;--mute:#6b655c;--line:#e8e2d8;--teal:#1a7575;--hol:#b8324a}
@media (prefers-color-scheme:dark){:root{--bg:#171513;--card:#211e1b;--ink:#f1ece4;--mute:#a09889;--line:#34302b;--teal:#5fbcbc}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:680px;margin:0 auto;padding:16px 16px 48px}
a{color:var(--teal)}
a:focus-visible{outline:2px solid var(--teal);outline-offset:3px;border-radius:4px}
.home{display:inline-block;padding:8px 0;font:600 17px/1.2 Georgia,serif;color:var(--ink);text-decoration:none}
h1{font:600 32px/1.15 Georgia,serif;margin:20px 0 8px;text-wrap:balance}
h2{font:600 21px/1.25 Georgia,serif;margin:36px 0 6px}
h3{font-size:15px;margin:20px 0 2px}
p{margin:8px 0}
.when{font-size:18px;margin:0 0 16px}
.days{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px;list-style:none;margin:0 0 16px;padding:0}
.days li{border-radius:10px;padding:10px 4px;text-align:center;border:1.5px solid var(--line);background:var(--card);font-size:13px;line-height:1.35}
.days b{display:block;font:600 24px/1.2 Georgia,serif}
.days .hol{background:var(--hol);border-color:var(--hol);color:#fff}
.days .leave{border:1.5px dashed var(--ink)}
.mute,.days+p,.fine{color:var(--mute)}
.pl{list-style:none;margin:0;padding:0}
.pl li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px;padding:9px 0;border-bottom:1px solid var(--line)}
.pl span{color:var(--mute);font-size:14px}
.pl .best{color:var(--teal);font-weight:600}
.pl small{flex-basis:100%;color:var(--mute);font-size:14px}
.act{display:flex;flex-wrap:wrap;gap:10px;margin:28px 0 0}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:8px 20px;border-radius:99px;background:var(--ink);color:var(--bg);font-weight:600;font-size:15px;text-decoration:none}
.btn.wa{background:#1b7f4f;color:#fff}
.gone{border:1px solid var(--hol);border-radius:10px;padding:10px 14px}
.next{padding-left:20px;margin:8px 0}.next li{margin:6px 0}
.fine{font-size:13px;margin-top:36px;padding-top:14px;border-top:1px solid var(--line)}
`.trim();

const placeRow = p => `<li>${esc(p.name)}<span${p.best ? ' class="best"' : ''}>${p.best ? 'At its best' : 'Pleasant'}</span>${p.note ? `<small>${esc(p.note)}</small>` : ''}</li>`;
const seasonal = a => list(a.map(x => esc(x.name) + (x.note ? ` (${esc(x.note)})` : '')));

function leaveText(w) {
  if (w.leaveDays.length) {
    const alone = w.days.filter(x => x.kind === 'hol').map(x => WD[x.date.getDay()]);
    return `Take ${list(w.leaveDays.map(wdm))} off and you get ${w.n} days in a row. Without it, you have the weekend and then ${list(alone)} on its own.`;
  }
  return `You don’t need any leave for these ${w.n} days. To make it ${w.n + 1}, take ${wdm(plus(w.start, -1))} or ${wdm(plus(w.end, 1))} off.`;
}

function pageHtml(w, others) {
  const quiet = w.places.filter(p => p.quiet), busy = w.places.filter(p => !p.quiet);
  const title = `${w.holiday} ${w.year} long weekend: trips from Bangalore`;
  const desc = `${w.holiday} long weekend, ${w.range} ${w.year}: ${w.n} days, ${w.leaveDays.length ? `${w.leaveDays.length} day of leave` : 'no leave needed'}. ${w.places.length} places from Bangalore with good weather, and which ones are likely to be quieter.`;
  const share = `https://wa.me/?text=${encodeURIComponent(`${w.holiday} long weekend, ${w.range} ${w.year}: where to go from Bangalore.\n${w.url}`)}`;
  const groups = TYPES.map(([tag, label]) => [label, busy.filter(p => p.tags[0] === tag)]).filter(([, a]) => a.length);
  const inSeason = [
    w.events.length ? `<p>Around this time: ${seasonal(w.events)}. Check exact dates before you go.</p>` : '',
    w.fruit.length ? `<p>Fruit in season: ${seasonal(w.fruit)}.</p>` : '',
  ].filter(Boolean).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Kab Aur Kahan</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${w.url}">
<meta property="og:type" content="article">
<meta property="og:url" content="${w.url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="Kab Aur Kahan">
<meta property="og:image" content="${SITE}/previews/${w.slug}.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${w.holiday} long weekend, ${w.range} ${w.year}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#faf7f2">
<!-- Built by tools/build-weekends.mjs. Change the data in index.html or the script, not this file. -->
<style>
${CSS}
</style>
</head>
<body>
<main>
<a class="home" href="/">Kab Aur Kahan</a>
<h1>${esc(w.holiday)} ${w.year} long weekend from Bangalore</h1>
<p class="when">${wdm(w.start)} to ${wdm(w.end)}</p>
<p class="gone" id="gone" hidden>This long weekend has passed. <a href="/#c=blr&amp;tab=plan">See the next one</a>.</p>
<ul class="days" style="--n:${w.n}">
${w.days.map(x => `<li class="${x.kind}">${WD[x.date.getDay()].slice(0, 3)}<b>${x.date.getDate()}</b>${esc(x.text)}</li>`).join('\n')}
</ul>
<p>${leaveText(w)} These dates follow the Karnataka state holiday list, so check that your office gives the day off.</p>

<h2>Where to go</h2>
<p>${w.places.length === w.total ? `All ${w.total} places` : `${w.places.length} of the ${w.total} places`} we track around Bangalore (Bengaluru) have good weather in ${w.month}. Long weekends make all of them busier than usual.</p>
${quiet.length ? `<h3>Likely to be quieter</h3>
<ul class="pl">
${quiet.map(placeRow).join('\n')}
</ul>` : ''}
${busy.length ? `<h2>Good weather, but expect crowds</h2>
<p>Book your stay early for these.</p>
${groups.map(([label, a]) => `<h3>${label}</h3>
<ul class="pl">
${a.map(placeRow).join('\n')}
</ul>`).join('\n')}` : ''}
${w.skip.length ? `<h2>Better at another time</h2>
<p>${list(w.skip.map(esc))} ${w.skip.length === 1 ? 'is' : 'are'} out of season in ${w.month}.</p>` : ''}
${inSeason ? `<h2>Also in ${w.month}</h2>\n${inSeason}` : ''}

<div class="act">
<a class="btn" href="${esc(w.planner)}">Filter these places in the planner</a>
<a class="btn wa" id="wa" href="${esc(share)}" target="_blank" rel="noopener">Share on WhatsApp</a>
</div>

${others.length ? `<h2>Other long weekends</h2>
<ul class="next">
${others.map(o => `<li><a href="/${o.slug}">${esc(o.holiday)}, ${o.range} ${o.year}</a>: ${o.n} days, ${o.leaveDays.length ? `${o.leaveDays.length} day of leave` : 'no leave'}</li>`).join('\n')}
</ul>` : ''}
<p class="fine">Weather and crowd levels are typical patterns and our own estimates, not live or measured. Festival, event and fruit timings can vary. Sources are on the <a href="/">main page</a>.</p>
</main>
<script src="/config.js"></script>
<script>
if(new Date()>=new Date(${plus(w.end, 1).getFullYear()},${plus(w.end, 1).getMonth()},${plus(w.end, 1).getDate()}))document.getElementById('gone').hidden=false;
if(typeof GC_URL!=='undefined'&&GC_URL){window.goatcounter={endpoint:GC_URL};const g=document.createElement('script');g.async=true;g.dataset.goatcounter=GC_URL;g.src='https://gc.zgo.at/count.js';document.head.appendChild(g)}
document.getElementById('wa').addEventListener('click',()=>{try{window.goatcounter.count({path:'share-whatsapp: ${w.slug}',event:true})}catch(e){}});
</script>
</body>
</html>
`;
}

const SERIF = readFileSync(at('tools/fonts/source-serif-4-latin-600-normal.woff2')).toString('base64');
const pictureHtml = w => `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:"Source Serif 4";font-weight:600;src:url(data:font/woff2;base64,${SERIF})}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#faf7f2;color:#1f1d1a;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:54px 60px 46px;text-align:center}
h1{font:600 92px/1.05 "Source Serif 4",Georgia,serif}
.s{font-size:36px;color:#5f594f;margin-top:14px}
.d{display:flex;gap:14px;width:100%;justify-content:center}
.d div{width:258px;border-radius:16px;padding:22px 8px;font-size:28px;font-weight:500;background:#efe8df}
.d b{display:block;font-size:64px;line-height:1.3;white-space:nowrap;font-weight:600}
.d .hol{background:#b8324a;color:#fff}
.d .leave{background:none;border:4px dashed #1f1d1a;padding:18px 4px}
.f{font-size:32px;font-weight:500}
</style><div><h1>${esc(w.holiday)} ${w.year}</h1><p class="s">${w.n}-day long weekend from Bangalore</p></div>
<div class="d">${w.days.map(x => `<div class="${x.kind}">${WD[x.date.getDay()].slice(0, 3)}<b>${x.date.getDate()} ${MONTHS[x.date.getMonth()].slice(0, 3)}</b>${esc(x.text)}</div>`).join('')}</div>
<p class="f">Where to go, and where to skip the crowds</p>`;

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1200, height: 630}});
await page.route(/^https?:/, r => r.abort());
await page.goto(pathToFileURL(at('index.html')).href);
const built = [];
for (const w of WEEKENDS) {
  const data = await readWeekend(page, w.id);
  if (!data) { console.log('Skipped, not in the planner’s next 12 months:', w.slug); continue; }
  const full = describe(w, data);
  if (!full.days.some(x => x.text === w.holiday)) throw new Error(`${w.slug}: ${w.holiday} is not one of its days`);
  built.push(full);
}
mkdirSync(at('previews'), {recursive: true});
for (const w of built) {
  writeFileSync(at(`${w.slug}.html`), pageHtml(w, built.filter(o => o !== w)));
  await page.setContent(pictureHtml(w));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path: at('previews', `${w.slug}.png`)});
  console.log('Built', w.slug);
}
await browser.close();

const index = readFileSync(at('index.html'), 'utf8');
const marks = /(<!-- guides:start -->)[\s\S]*?(<!-- guides:end -->)/;
if (!marks.test(index)) throw new Error('index.html has no guides:start and guides:end markers');
writeFileSync(at('index.html'), index.replace(marks, (_, a, b) =>
  `${a}<p class="also">Long weekend guides from Bangalore: ${built.map(w => `<a href="/${w.slug}" style="color:inherit">${esc(w.holiday)}, ${w.range}</a>`).join(' · ')}</p>${b}`));
const pages = WEEKENDS.filter(w => existsSync(at(`${w.slug}.html`)));
writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...pages.map(w => '/' + w.slug)].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}
</urlset>
`);
