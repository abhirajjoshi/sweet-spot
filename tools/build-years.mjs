// Builds one "when to go" year page and two pictures per place, from the ratings in index.html and the dates and reasons below.
// Run from the repository root, with Playwright installed: node tools/build-years.mjs
// It also fills in the "See the year" buttons and links in index.html, and sitemap.xml.
//
// A block's colour has to follow from the planner's own ratings (see expected), so a page cannot quietly disagree with the planner.
// Where research says otherwise for some dates, the block carries a "because" note, which is printed on the page.
import {createRequire} from 'node:module';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
import {writeSitemap} from './sitemap.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');

const YEAR = 2027;
const SITE = 'https://kabaurkahan.com';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);

const KINDS = {go: 'Go', packed: 'Packed', rainy: 'Rainy', skip: 'Skip'};
const RAINY_DAYS = 12; // a month with at least this many rainy days counts as rainy

const NEW_YEAR = 'New Year stays fill up early. The exact end date is our estimate.';
const YEAR_END = 'Stays fill up early for Christmas and New Year. The exact start date is our estimate.';
const SCHOOL = 'Karnataka’s school summer holidays start on 11 April 2027, so we count the first ten days as calmer.';
const LONG = 'Good weather, but the long weekend brings crowds.';

// Blocks are [first day, last day, colour, short reason, because]. rain is the average number of rainy days in each month.
const PLACES = [
  {
    name: 'Coorg', slug: 'coorg', rain: [2, 2, 6, 16, 17, 21, 22, 21, 18, 16, 9, 3],
    best: 'February, most of March and the first ten days of April',
    why: 'It is dry, the winter crowds have thinned, and the coffee flowers usually open in March.',
    blocks: [
      [[1, 3, 'skip', 'new year', NEW_YEAR], [4, 31, 'packed', 'cool + dry, but busy']],
      [[1, 28, 'go', 'cool + dry, calmer']],
      [[1, 25, 'go', 'dry + warm, coffee flowers'], [26, 28, 'packed', 'busy', LONG], [29, 31, 'go', '']],
      [[1, 10, 'go', 'before school hols', SCHOOL], [11, 30, 'packed', 'school holidays, some showers']],
      [[1, 31, 'skip', 'showers + holiday crowds']],
      [[1, 30, 'rainy', 'monsoon arrives']],
      [[1, 31, 'rainy', 'wettest month']],
      [[1, 31, 'rainy', 'heavy rain, landslide risk']],
      [[1, 30, 'rainy', 'green + quieter, still rainy']],
      [[1, 10, 'packed', 'Dasara crowds'], [11, 31, 'packed', 'green, but busy']],
      [[1, 30, 'packed', 'cooler + drier, but busy']],
      [[1, 23, 'packed', 'cool + dry, but busy'], [24, 31, 'skip', 'year-end rush', YEAR_END]],
    ],
    know: ['In July and August, check road and landslide advisories before you leave.'],
    sources: [
      ['Rainfall for Madikeri', 'https://en.climate-data.org/asia/india/karnataka/madikeri-37280/'],
      ['Year-end crowds', 'https://starofmysore.com/thousands-of-tourists-flock-mysuru-kodagu-for-holidays/amp'],
      ['Coffee flowers', 'https://www.deccanherald.com/state/mangaluru/coffee-flowers-blossom-in-kodagu-809917.html'],
      ['Karnataka school calendar', 'https://www.daijiworld.com/news/newsDisplay?newsID=1311889'],
    ],
  },
  {
    name: 'Chikmagalur', slug: 'chikmagalur', rain: [2, 2, 3, 8, 14, 20, 21, 21, 16, 14, 7, 2],
    best: 'February, March and April, outside the Good Friday weekend',
    why: 'It is mostly dry, with fewer people than in winter. Showers start to build up in late April.',
    blocks: [
      [[1, 3, 'skip', 'new year', NEW_YEAR], [4, 31, 'packed', 'cool + dry, but busy']],
      [[1, 28, 'go', 'cool + dry, calmer']],
      [[1, 25, 'go', 'dry + warm, coffee flowers'], [26, 28, 'packed', 'busy', LONG], [29, 31, 'go', '']],
      [[1, 10, 'go', 'before school hols'], [11, 30, 'go', 'school holidays, some showers']],
      [[1, 31, 'rainy', 'showers every other day']],
      [[1, 30, 'rainy', 'monsoon arrives']],
      [[1, 31, 'rainy', 'wettest month']],
      [[1, 31, 'rainy', 'heavy rain, landslide risk']],
      [[1, 30, 'rainy', 'green, rain easing']],
      [[1, 10, 'packed', 'Dasara crowds'], [11, 31, 'packed', 'green, but busy']],
      [[1, 30, 'packed', 'cooler + drier, but busy']],
      [[1, 10, 'packed', 'cool + dry, busy'], [11, 14, 'skip', 'hills shut?', 'Datta Jayanti is on 13 December 2027. The hill road to Mullayyanagiri and Bababudangiri was closed to tourists around it in 2023 and 2026. The 2027 dates are our estimate, so check before you book.'], [15, 23, 'packed', 'busy'], [24, 31, 'skip', 'year-end rush', YEAR_END]],
    ],
    know: [
      'Mullayyanagiri and Bababudangiri need an online booking, with a limit of 1,200 vehicles a day when we checked in December 2026. Book on the <a href="https://chikkamagaluru.nic.in/en/tourism/" rel="noopener" target="_blank">district website</a>.',
      'In July and August, check road and landslide advisories before you leave.',
    ],
    sources: [
      ['Rainfall for Chikmagalur', 'https://es.climate-data.org/asia/india/karnataka/chikkamagaluru-24105/'],
      ['Year-end crowds', 'https://newsable.asianetnews.com/amp/karnataka-news/chikkamagaluru-sees-surge-in-tourists-as-homestays-resorts-go-full-for-new-year-celebrations-vkp-spaqox'],
      ['Hill closure in 2023', 'https://udayavani.com/english-news/chikkamagaluru-entry-to-tourist-spots-banned-from-dec-22-27'],
      ['Hill closure in 2026', 'https://www.nationpress.com/national/datta-jayanti-6000-cops-guard-chikkamagaluru'],
      ['Datta Jayanti 2027 date', 'https://www.drikpanchang.com/festivals/dattatreya/dattatreya-jayanti-date-time.html?year=2027'],
      ['Vehicle limit', 'https://www.deccanherald.com/india/karnataka/tourists-flock-to-soak-in-cozy-weather-at-chikkamagaluru-4055398'],
      ['Karnataka school calendar', 'https://www.daijiworld.com/news/newsDisplay?newsID=1311889'],
    ],
  },
  {
    name: 'Ooty', slug: 'ooty', rain: [4, 4, 6, 11, 18, 17, 19, 17, 15, 16, 12, 7],
    best: 'February, most of March and the first ten days of April',
    why: 'It is mostly dry, and the summer crowds have not arrived. January is good too outside its long weekends, if you don’t mind cold nights.',
    blocks: [
      [[1, 3, 'skip', 'new year', NEW_YEAR], [4, 14, 'go', 'dry, cold nights'], [15, 17, 'packed', 'busy', 'The Pongal holidays bring crowds.'], [18, 22, 'go', 'dry'], [23, 26, 'packed', 'busy', LONG], [27, 31, 'go', 'dry']],
      [[1, 28, 'go', 'dry + sunny, cold nights']],
      [[1, 25, 'go', 'mild + dry'], [26, 28, 'packed', 'busy', LONG], [29, 31, 'go', '']],
      [[1, 10, 'go', 'before school hols', SCHOOL], [11, 30, 'packed', 'school holidays, vehicle cap']],
      [[1, 31, 'packed', 'flower show + peak crowds']],
      [[1, 30, 'rainy', 'monsoon arrives, misty']],
      [[1, 31, 'rainy', 'cool + wet, fewer people']],
      [[1, 31, 'rainy', 'cool + wet, fewer people']],
      [[1, 30, 'rainy', 'showers, autumn season starts']],
      [[1, 10, 'packed', 'Dasara crowds'], [11, 31, 'packed', 'wet + busy']],
      [[1, 30, 'rainy', 'showers, getting colder']],
      [[1, 23, 'packed', 'drier + cold, but busy'], [24, 31, 'skip', 'year-end rush', YEAR_END]],
    ],
    know: [
      'Cars from outside the Nilgiris need a free <a href="https://epass.tnega.org/" rel="noopener" target="_blank">e-pass</a>. From April to June only about 6,000 vehicles are let in on weekdays and 8,000 on weekends. Check the current rules before you go.',
      'The flower show is usually in May. The 2027 dates were not out when we checked in December 2026.',
    ],
    sources: [
      ['Rainfall for Ooty', 'https://fr.climate-data.org/asie/inde/tamil-nadu/ooty-24046/'],
      ['Temperatures and dry months', 'https://climatestotravel.com/climate/india/udhagamandalam'],
      ['Year-end crowds', 'https://www.inkl.com/news/tourist-footfall-to-the-nilgiris-increases-by-4-lakh-in-2023'],
      ['Autumn season', 'https://www.deccanchronicle.com/amp/southern-states/tamil-nadu/showers-cool-hills-as-tourists-flock-for-autumn-season-1987371'],
      ['E-pass and vehicle cap', 'https://localtaxi.in/permits/nilgiris-vehicle-e-pass/'],
      ['Karnataka school calendar', 'https://www.daijiworld.com/news/newsDisplay?newsID=1311889'],
    ],
  },
].map(p => ({...p, slug: `${p.slug}-${YEAR}`, url: `${SITE}/${p.slug}-${YEAR}`}));

// Names for the planner's long weekends, by first day. The build stops if the planner has one that is not named here.
const WEEKENDS = {
  '1-15': ['Sankranti', 'sankranti-2027-bangalore'], '1-23': ['Republic Day', 'republic-day-2027-bangalore'], '3-26': ['Good Friday', 'good-friday-2027-bangalore'],
  '5-15': ['Bakrid'], '10-15': ['Valmiki Jayanti'], '10-28': ['Diwali'], '11-13': ['Kanakadasa Jayanti'],
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MN = MONTHS.map(m => m.slice(0, 3));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const span = (a, b) => a === b ? '' + a : a + '–' + b;
const daysIn = m => new Date(YEAR, m + 1, 0).getDate();
const cap = s => s[0].toUpperCase() + s.slice(1);

const readPlanner = page => page.evaluate(({names, year}) => {
  const D = CITIES.blr.data;
  return {
    places: Object.fromEntries(names.map(n => { const it = D.trip.find(x => x.n === n); return [n, {comfort: it.c, crowd: it.k}] })),
    weekends: D.long.flatMap(l => l.s.filter(s => s[0] === year).map(([, m1, d1, m2, d2]) => ({m1, d1, m2, d2, leave: !!l.lv}))),
  };
}, {names: PLACES.map(p => p.name), year: YEAR});

// Keeps the longest version of each long weekend: a no-leave weekend inside a longer one-leave break is dropped.
function longWeekends(all) {
  const from = w => w.m1 * 40 + w.d1, to = w => w.m2 * 40 + w.d2;
  return all.filter(w => !all.some(o => o !== w && from(o) <= from(w) && to(o) >= to(w)))
    .sort((a, b) => from(a) - from(b))
    .map(w => {
      const [name, slug] = WEEKENDS[`${w.m1}-${w.d1}`] || [];
      if (!name) throw new Error(`Name the long weekend that starts on ${w.d1} ${MN[w.m1 - 1]}`);
      const label = w.m1 === w.m2 ? `${span(w.d1, w.d2)} ${MN[w.m1 - 1]}` : `${w.d1} ${MN[w.m1 - 1]}–${w.d2} ${MN[w.m2 - 1]}`;
      const parts = w.m1 === w.m2 ? [[w.m1 - 1, w.d1, w.d2]] : [[w.m1 - 1, w.d1, daysIn(w.m1 - 1)], [w.m2 - 1, 1, w.d2]];
      return {...w, name, slug: slug && existsSync(at(`${slug}.html`)) ? slug : '', label, parts};
    });
}

const expected = (comfort, crowd, rain) => comfort === 1 && crowd === 3 ? 'skip' : crowd === 3 ? 'packed' : comfort === 1 || rain >= RAINY_DAYS ? 'rainy' : 'go';
function check(p, {comfort, crowd}) {
  if (p.blocks.length !== 12) throw new Error(`${p.name}: needs 12 months`);
  p.blocks.forEach((blocks, m) => {
    let next = 1;
    const want = expected(comfort[m], crowd[m], p.rain[m]);
    for (const [a, b, kind, , because] of blocks) {
      if (a !== next || b < a) throw new Error(`${p.name} ${MN[m]}: days do not join up at ${a}`);
      if (kind !== want && !because) throw new Error(`${p.name} ${MN[m]} ${span(a, b)}: marked ${kind}, but the planner’s ratings make it ${want}. Change it or say because.`);
      next = b + 1;
    }
    if (next !== daysIn(m) + 1) throw new Error(`${p.name} ${MN[m]}: ends on day ${next - 1}`);
  });
}

const COLOURS = {go: ['#1d5638', '#fff'], packed: ['#e3a53a', '#2a211a'], rainy: ['#8fb4c9', '#2a211a'], skip: ['#c04f38', '#fff'], lw: ['#2a211a', '#fff']};
const KIND_CSS = Object.entries(COLOURS).map(([k, [bg, ink]]) => `.${k}{background:${bg};color:${ink}}`).join('\n');

const CSS = `
:root{--bg:#faf7f2;--card:#fff;--ink:#1f1d1a;--mute:#6b655c;--line:#e8e2d8;--teal:#1a7575}
@media (prefers-color-scheme:dark){:root{--bg:#171513;--card:#211e1b;--ink:#f1ece4;--mute:#a09889;--line:#34302b;--teal:#5fbcbc}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:680px;margin:0 auto;padding:16px 16px 48px}
a{color:var(--teal)}
a:focus-visible{outline:2px solid var(--teal);outline-offset:3px;border-radius:4px}
.home{display:inline-block;padding:8px 0;font:600 17px/1.2 Georgia,serif;color:var(--ink);text-decoration:none}
h1{font:600 32px/1.15 Georgia,serif;margin:20px 0 8px;text-wrap:balance}
h2{font:600 21px/1.25 Georgia,serif;margin:36px 0 6px}
p{margin:8px 0}
.best{font-size:18px}
${KIND_CSS}
.key{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;margin:20px 0 12px;padding:0;font-size:14px}
.key li{display:flex;align-items:center;gap:6px}
.key i{width:16px;height:16px;border-radius:4px}
.key .lw,.bar .lw{box-shadow:0 0 0 1px var(--bg)}
@media (prefers-color-scheme:dark){.key .lw,.why .lw{box-shadow:0 0 0 1.5px var(--mute)}}
.year{list-style:none;margin:0;padding:0}
.year>li{display:grid;grid-template-columns:44px 1fr;gap:4px 8px;padding:8px 0;border-bottom:1px solid var(--line)}
.year h3{font:600 18px/36px Georgia,serif;margin:0}
.bar{display:grid;grid-template-rows:36px;column-gap:2px}
.bar span{grid-row:1;border-radius:6px;padding-left:8px;font-size:13px;font-weight:600;line-height:36px;white-space:nowrap;overflow:hidden}
.bar .tight{padding-left:0;font-size:0}
.bar .has{line-height:21px}
.bar .lw{align-self:end;height:12px;margin:0 1px 3px;padding:0;border-radius:3px;font-size:0;z-index:1}
.why{grid-column:2;margin:0;padding:0;list-style:none;font-size:14px;line-height:1.45}
.why b{font-weight:600}
.why i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
.why small{display:block;font-size:13px;color:var(--mute);padding-left:15px}
.act{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0 0}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:8px 20px;border-radius:99px;background:var(--ink);color:var(--bg);font-weight:600;font-size:15px;text-decoration:none}
.btn.wa{background:#1b7f4f;color:#fff}
.btn.alt{background:none;color:var(--ink);border:1.5px solid var(--ink)}
.plain{padding-left:20px;margin:8px 0}.plain li{margin:6px 0}
.fine{font-size:13px;color:var(--mute);margin-top:36px;padding-top:14px;border-top:1px solid var(--line)}
`.trim();

function monthRow(blocks, m, weekends) {
  const lw = weekends.flatMap(w => w.parts.filter(x => x[0] === m).map(x => ({...w, a: x[1], b: x[2]})));
  const bars = blocks.map(([a, b, kind]) => {
    const cls = [kind, b - a < 5 ? 'tight' : '', lw.some(w => w.a <= b && w.b >= a) ? 'has' : ''].filter(Boolean).join(' ');
    return `<span class="${cls}" style="grid-column:${a}/${b + 1}">${span(a, b)}</span>`;
  }).join('') + lw.map(w => `<span class="lw" style="grid-column:${w.a}/${w.b + 1}">${span(w.a, w.b)}</span>`).join('');
  // A block that is exactly a long weekend is named after it, instead of being listed twice.
  const same = (a, b) => lw.find(w => w.a === a && w.b === b);
  const say = (a, b, reason) => same(a, b) ? `${same(a, b).name} long weekend` : reason.replace(/ \+ /g, ' and ');
  const why = blocks.map(([a, b, kind, reason, because]) => `<li><i class="${kind}"></i><b>${span(a, b)}</b> ${KINDS[kind]}${reason ? ': ' + esc(say(a, b, reason)) : ''}${because ? `<small>${esc(because)}</small>` : ''}</li>`)
    .concat(lw.filter(w => !blocks.some(([a, b]) => same(a, b) === w)).map(w => `<li><i class="lw"></i><b>${span(w.a, w.b)}</b> Long weekend: ${esc(w.name)}</li>`));
  return `<li><h3>${MN[m]}</h3><div class="bar" aria-hidden="true" style="grid-template-columns:repeat(${daysIn(m)},minmax(0,1fr))">${bars}</div><ul class="why">
${why.join('\n')}
</ul></li>`;
}

function pageHtml(p, weekends) {
  const title = `Best time to visit ${p.name} in ${YEAR}, month by month`;
  const desc = `When to go to ${p.name} in ${YEAR}, and when to skip. Best: ${p.best}. Weather, crowds and long weekends for every month.`;
  const share = `https://wa.me/?text=${encodeURIComponent(`${p.name} ${YEAR}: when to go, and when to skip.\n${p.url}`)}`;
  const others = PLACES.filter(o => o !== p);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Kab Aur Kahan</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${p.url}">
<meta property="og:type" content="article">
<meta property="og:url" content="${p.url}">
<meta property="og:title" content="${esc(`${p.name} ${YEAR}: when to go, and when to skip`)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="Kab Aur Kahan">
<meta property="og:image" content="${SITE}/previews/${p.slug}.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${p.name} ${YEAR} year chart. Best: ${p.best}.`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#faf7f2">
<!-- Built by tools/build-years.mjs. Change the data in index.html or the script, not this file. -->
<style>
${CSS}
</style>
</head>
<body>
<main>
<a class="home" href="/">Kab Aur Kahan</a>
<h1>Best time to visit ${p.name} in ${YEAR}</h1>
<p class="best"><b>${esc(p.best)}.</b></p>
<p>${esc(p.why)}</p>

<ul class="key">
<li><i class="go"></i>Go</li><li><i class="packed"></i>Packed</li><li><i class="rainy"></i>Rainy</li><li><i class="skip"></i>Skip</li><li><i class="lw"></i>Long weekend</li>
</ul>
<ol class="year">
${p.blocks.map((b, m) => monthRow(b, m, weekends)).join('\n')}
</ol>

<div class="act">
<a class="btn wa" id="wa" href="${esc(share)}" target="_blank" rel="noopener">Share on WhatsApp</a>
<a class="btn" href="/#c=blr&amp;tab=plan">Back to the planner</a>
<a class="btn alt" href="/previews/${p.slug}-chart.png">Open as a picture</a>
</div>

<h2>Good to know</h2>
<ul class="plain">
${p.know.map(k => `<li>${k}</li>`).join('\n')}
</ul>

<h2>Long weekends from Bangalore</h2>
<ul class="plain">
${weekends.map(w => `<li><b>${w.label}</b> ${w.slug ? `<a href="/${w.slug}">${esc(w.name)}</a>` : esc(w.name)}${w.leave ? ', with 1 day of leave' : ''}</li>`).join('\n')}
</ul>
<p>These follow the Karnataka state holiday list, so check that your office gives the day off. Bakrid depends on the moon and can shift by a day.</p>

<h2>Other places</h2>
<ul class="plain">
${others.map(o => `<li><a href="/${o.slug}">${o.name} in ${YEAR}</a></li>`).join('\n')}
</ul>

<p class="fine">Weather is what is typical, not a forecast. Rainy means about ${RAINY_DAYS} or more rainy days in a usual month. Crowd levels are our own estimates from school holidays, festivals and long weekends, not measured counts. Sources, checked in December 2026: ${p.sources.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}.</p>
</main>
<script src="/config.js"></script>
<script>
if(typeof GC_URL!=='undefined'&&GC_URL){window.goatcounter={endpoint:GC_URL};const g=document.createElement('script');g.async=true;g.dataset.goatcounter=GC_URL;g.src='https://gc.zgo.at/count.js';document.head.appendChild(g)}
document.getElementById('wa').addEventListener('click',()=>{try{window.goatcounter.count({path:'share-whatsapp: ${p.slug}',event:true})}catch(e){}});
</script>
</body>
</html>
`;
}

const SERIF = readFileSync(at('tools/fonts/source-serif-4-latin-600-normal.woff2')).toString('base64');
const PICTURE_CSS = `
@font-face{font-family:SS;font-weight:600;src:url(data:font/woff2;base64,${SERIF})}
*{box-sizing:border-box;margin:0}
body{background:#f7f1e6;color:#2a211a;font:500 29px/1.2 Inter,system-ui,sans-serif}
${KIND_CSS}`;

// The tall picture, for opening or saving on a phone.
function chartHtml(p, weekends) {
  const rows = p.blocks.map((blocks, m) => {
    const lw = weekends.flatMap(w => w.parts.filter(x => x[0] === m));
    const tall = lw.length || blocks.some(([a, b, , t]) => t && b - a < 4);
    const covered = (a, b) => lw.some(l => l[1] === a && l[2] === b);
    return `<div class="r${tall ? ' t' : ''}"><b class="m">${MN[m]}</b><div class="k" style="grid-template-columns:repeat(${daysIn(m)},1fr)">${
      blocks.map(([a, b, kind, t]) => `<div class="s ${kind}${b - a < 5 ? ' n' : ''}" style="grid-column:${a}/${b + 1}"><div>${covered(a, b) ? '' : `<b>${span(a, b)}</b>`}${t ? `<span>${esc(t)}</span>` : ''}</div></div>`).join('')
    }${lw.map(([, a, b]) => `<i class="lw" style="grid-column:${a}/${b + 1}">${span(a, b)}</i>`).join('')}</div></div>`;
  }).join('');
  return `<!DOCTYPE html><meta charset="utf-8"><style>${PICTURE_CSS}
body{width:1080px;height:1920px;padding:56px 44px 44px;display:flex;flex-direction:column;justify-content:space-between}
h1{font:600 100px/1 SS;letter-spacing:-1px}.sub{font-size:36px;color:#665a4c;margin-top:14px}
.g{display:flex;flex-direction:column;gap:8px}
.r{display:flex;height:86px}.r.t{height:122px}
.m{width:88px;font:600 38px/1 SS;align-self:center}
.k{flex:1;display:grid;grid-template-rows:1fr}
.s{grid-row:1;border-radius:10px;margin-right:4px;padding:9px 14px;overflow:hidden;white-space:nowrap;min-width:0}
.r:not(.t) .s{display:flex;align-items:center;padding-block:0}
.s b,.s span{display:block}.s b{font-weight:700}
.n{padding-inline:6px}.n b{font-size:26px;letter-spacing:-.7px}.n span{white-space:normal}
i{grid-row:1;align-self:end;font-style:normal;font-weight:600;font-size:25px;line-height:34px;height:34px;border-radius:7px;text-align:center;margin:0 6px 5px 2px;white-space:nowrap;letter-spacing:-.5px;z-index:1}
.l{display:flex;justify-content:space-between;font-size:30px}.l span{display:flex;align-items:center;gap:12px}.l u{width:34px;height:34px;border-radius:8px}
.h{border-top:2px solid #ddd0ba;padding-top:22px}.h h2{font:600 36px/1 SS;margin-bottom:14px}
.h ul{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:9px 24px;font-size:28px}.h li b{font-weight:700;margin-right:12px}
.f{display:flex;justify-content:space-between;align-items:baseline;color:#665a4c;font-size:25px}.f b{font:600 34px/1 SS;color:#2a211a}
</style><header><h1>${p.name} ${YEAR}</h1><p class="sub">When to go, and when to skip</p></header>
<div class="g">${rows}</div>
<div class="l">${Object.keys(KINDS).map(k => `<span><u class="${k}"></u>${k}</span>`).join('')}<span><u class="lw"></u>long weekend</span></div>
<div class="h"><h2>Long weekends</h2><ul>${weekends.map(w => `<li><b>${w.label}</b>${esc(w.name.replace('Kanakadasa Jayanti', 'Kanakadasa'))}${w.leave ? '*' : ''}</li>`).join('')}<li style="color:#665a4c">* needs 1 day of leave</li></ul></div>
<div class="f"><b>kabaurkahan.com</b><span>Typical weather, estimated crowds</span></div>`;
}

// The wide picture that WhatsApp shows with the link. It is seen small, so it has colours and months but no reasons.
const previewHtml = p => `<!DOCTYPE html><meta charset="utf-8"><style>${PICTURE_CSS}
body{width:1200px;height:630px;padding:44px 48px;display:flex;gap:44px}
.a{width:430px;display:flex;flex-direction:column;justify-content:space-between}
h1{font:600 ${p.name.length > 8 ? 68 : 104}px/1.02 SS;letter-spacing:-1px}.a p{text-wrap:balance;font-size:36px;color:#665a4c;margin-top:18px}
.l{display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:34px;font-weight:600}.l span{display:flex;align-items:center;gap:14px}.l u{width:40px;height:40px;border-radius:9px}
.b{flex:1;display:flex;flex-direction:column;justify-content:space-between}
.r{display:flex;height:39px;align-items:center}.r b{width:76px;font:600 29px/1 SS}
.k{flex:1;display:grid;height:100%}.k i{border-radius:7px;margin-right:3px}
</style><div class="a"><div><h1>${p.name}<br>${YEAR}</h1><p>When to go, and when to skip</p></div><div class="l">${Object.keys(KINDS).map(k => `<span><u class="${k}"></u>${cap(k)}</span>`).join('')}</div></div>
<div class="b">${p.blocks.map((blocks, m) => `<div class="r"><b>${MN[m]}</b><div class="k" style="grid-template-columns:repeat(${daysIn(m)},1fr)">${blocks.map(([a, b, kind]) => `<i class="${kind}" style="grid-column:${a}/${b + 1}"></i>`).join('')}</div></div>`).join('')}</div>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route(/^https?:/, r => r.abort());
await page.goto(pathToFileURL(at('index.html')).href);
const planner = await readPlanner(page);
const weekends = longWeekends(planner.weekends);
PLACES.forEach(p => check(p, planner.places[p.name]));

async function picture(file, html, width, height) {
  await page.setViewportSize({width, height});
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const cut = await page.evaluate(() => [...document.querySelectorAll('.s,i,li,h1')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 && !e.matches('h1')).map(e => e.textContent)
    .concat(document.documentElement.scrollHeight > innerHeight ? ['the whole picture'] : []));
  if (cut.length) throw new Error(`${file}: text does not fit: ${cut.join(' | ')}`);
  await page.screenshot({path: at('previews', file)});
}
mkdirSync(at('previews'), {recursive: true});
for (const p of PLACES) {
  await picture(`${p.slug}.png`, previewHtml(p), 1200, 630);
  await picture(`${p.slug}-chart.png`, chartHtml(p, weekends), 1080, 1920);
  writeFileSync(at(`${p.slug}.html`), pageHtml(p, weekends));
  console.log('Built', p.slug);
}
await browser.close();

let index = readFileSync(at('index.html'), 'utf8');
const fill = (marks, text) => {
  if (!marks.test(index)) throw new Error(`index.html has no ${marks} markers`);
  index = index.replace(marks, (_, a, b) => a + text + b);
};
fill(/(<!-- years:start -->)[\s\S]*?(<!-- years:end -->)/, `<p class="also">When to go in ${YEAR}: ${PLACES.map(p => `<a href="/${p.slug}" style="color:inherit">${p.name}</a>`).join(' · ')}</p>`);
fill(/(\/\*years:start\*\/)[\s\S]*?(\/\*years:end\*\/)/, `{${PLACES.map(p => `${p.name}:'${p.slug}'`).join(',')}}`);
writeFileSync(at('index.html'), index);
writeSitemap(ROOT, SITE);
