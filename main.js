'use strict';
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, text) => {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (text) node.textContent = text;
  return node;
};
let energy = 0; // how hard the live pen is being shaken

// ------------------------------------------------ seismograph of commits
{
  const box = $('drum');
  const tip = $('tip');
  const DAY = 864e5;
  const years = [...new Set(COMMITS.map((c) => +c[0].slice(0, 4)))];
  const events = COMMITS.map(([date, n, repo]) => {
    const at = Date.parse(date);
    const year = +date.slice(0, 4);
    return { date, n, repo, year, pos: (at - Date.UTC(year, 0, 1)) / (366 * DAY) };
  });
  // Label, and where it starts: the date whose spot on the line is free.
  const NOTES = [
    ['2020-01-18', '2020-01-18', 'First public commit', -8],
    ['2020-06-13', '2020-06-13', 'My old portfolio, 26 commits', 0, 'My old portfolio'],
    ['2026-08-18', '2026-09-24', 'LifePilot, 30 commits in one day', 16, 'LifePilot'],
  ];
  const nice = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  let geo;

  const draw = () => {
    const w = box.clientWidth;
    if (!w) return;
    const phone = w < 600;
    const gap = phone ? 36 : 50;
    const top = phone ? 64 : 72;
    const left = Math.max(w * 0.045, 16);
    const x0 = left + (phone ? 42 : 60);
    const span = w - x0 - left;
    const h = top + gap * (years.length - 1) + 40;
    geo = { gap, top, x0, span };
    const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, height: h, role: 'img', 'aria-label': 'Seismograph of my public commits from 2020 to 2026. The table under it has the numbers.' });
    years.forEach((year, row) => {
      const y = top + gap * row;
      const mine = events.filter((e) => e.year === year).map((e) => ({ x: x0 + e.pos * span, size: Math.sqrt(e.n) * (phone ? 6.5 : 10) }));
      let d = '';
      // The line runs off both edges of the paper, as on a real drum.
      for (let x = x0, i = 0; x <= w; x += phone ? 1 : 1.6, i++) {
        let v = Math.sin(i * 1.7 + row) * Math.sin(i * 0.37 + row * 2) * 0.8;
        for (const q of mine) {
          const t = (x - q.x) * (phone ? 2.2 : 1);
          if (t < -3 || t > 34) continue;
          v += q.size * (t < 0 ? 1 + t / 3 : Math.exp(-t / (3 + q.size / 7))) * (i % 2 ? 1 : -1);
        }
        d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y + v).toFixed(1)}`;
      }
      svg.append(svgEl('path', { d }), svgEl('text', { x: left, y: y + 5 }, String(year)));
    });
    for (const [date, spot, label, drop, short] of NOTES) {
      if (phone && date === '2020-01-18') continue;
      const e = events.find((v) => v.date === date);
      const x = x0 + (Date.parse(spot) - Date.UTC(e.year, 0, 1)) / (366 * DAY) * span + 8;
      const high = date === spot ? Math.sqrt(e.n) * (phone ? 6.5 : 10) : 30;
      svg.append(svgEl('text', { class: 'note', x, y: top + gap * years.indexOf(e.year) - high + 8 + drop }, phone ? short : label));
    }
    const months = phone ? [0, 3, 6, 9] : [...Array(12).keys()];
    for (const m of months) {
      svg.append(svgEl('text', { x: x0 + ((Date.UTC(2020, m, 1) - Date.UTC(2020, 0, 1)) / (366 * DAY)) * span, y: h - 6 }, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m]));
    }
    const cursor = svgEl('path', { class: 'cursor', d: '' });
    svg.append(cursor);
    geo.cursor = cursor;
    box.replaceChildren(svg);
  };
  new ResizeObserver(draw).observe(box);

  const hide = () => { tip.hidden = true; if (geo) geo.cursor.setAttribute('d', ''); };
  box.addEventListener('pointerleave', hide);
  box.addEventListener('pointermove', (ev) => {
    const r = box.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const row = Math.round((ev.clientY - r.top - geo.top) / geo.gap);
    const near = events.filter((e) => e.year === years[row])
      .map((e) => ({ e, far: Math.abs(geo.x0 + e.pos * geo.span - x) })).sort((a, b) => a.far - b.far)[0];
    if (!near || near.far > 14) { hide(); return; }
    const { e } = near;
    const ex = geo.x0 + e.pos * geo.span;
    const ey = geo.top + geo.gap * row;
    geo.cursor.setAttribute('d', `M${ex} ${ey - 24}V${ey + 24}`);
    tip.replaceChildren(el('b', `${e.n} ${e.n === 1 ? 'commit' : 'commits'}`), el('br'), nice(e.date), el('br'), `mostly ${e.repo}`);
    if (e.n === 1) tip.lastChild.data = e.repo;
    tip.hidden = false;
    const home = tip.offsetParent.getBoundingClientRect();
    tip.style.left = `${Math.min(Math.max(ex - 60, 8), r.width - tip.offsetWidth - 8)}px`;
    tip.style.top = `${r.top - home.top + ey + 30}px`;
  });

  const body = $('drum-table').tBodies[0];
  for (const year of years) {
    const mine = events.filter((e) => e.year === year);
    const best = mine.reduce((a, b) => (b.n > a.n ? b : a));
    const tr = body.insertRow();
    for (const v of [year, mine.reduce((s, e) => s + e.n, 0), mine.length, `${nice(best.date)}, ${best.n} commits`]) tr.append(el('td', v));
  }
}

// ------------------------------------------------ the live line
{
  const pen = $('pen');
  const ctx = pen.getContext('2d');
  let on = false;
  let x = 0;
  let last = 0;
  let from = null;
  const size = () => {
    pen.width = pen.clientWidth * devicePixelRatio;
    pen.height = 64 * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    x = 0; last = 32;
  };
  const tick = () => {
    if (!on) return;
    const w = pen.clientWidth;
    const step = 1.6;
    const y = 32 + (Math.random() * 2 - 1) * Math.min(energy, 29) + Math.sin(x) * 0.7;
    ctx.clearRect(x, 0, 26, 64);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, last);
    ctx.lineTo(x + step, y);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.clearRect(x + step, 0, 26, 64);
    ctx.fillRect(x + step + 1, y - 4, 4, 8);
    last = y;
    x += step;
    energy *= 0.94;
    if (x > w) x = 0;
    requestAnimationFrame(tick);
  };
  const start = () => {
    if (calm.matches) {
      pen.hidden = true; pen.style.display = 'none'; $('pen-note').hidden = true;
      return;
    }
    size();
    new ResizeObserver(size).observe(pen);
    addEventListener('pointermove', (e) => {
      if (from) energy = Math.min(energy + Math.hypot(e.clientX - from[0], e.clientY - from[1]) / 14, 30);
      from = [e.clientX, e.clientY];
    }, { passive: true });
    addEventListener('scroll', () => { energy = Math.min(energy + 3, 30); }, { passive: true });
    new IntersectionObserver(([seen]) => {
      const was = on;
      on = seen.isIntersecting;
      if (on && !was) requestAnimationFrame(tick);
    }).observe(pen);
  };
  start();
}

// ------------------------------------------------ 1. shake this page
{
  const target = document.querySelector('.reach [data-testid=email]');
  const button = $('shake');
  const now = $('shake-now');
  const list = $('lanes');
  const CSS_PATH = 'section:nth-child(1) > div:nth-child(2) > div:nth-child(1) > ul > li:nth-child(1) > a';
  // The address a browser's "Copy full XPath" would give you.
  const path = (node) => {
    if (node === document.documentElement) return '/html';
    const same = [...node.parentElement.children].filter((s) => s.localName === node.localName);
    return `${path(node.parentElement)}/${node.localName}${same.length > 1 ? `[${same.indexOf(node) + 1}]` : ''}`;
  };
  const XPATH = path(target);
  // The engine already starts at <html>, so the query leaves that first step out.
  const lanes = [
    { code: `getByTestId('email')`, query: () => ivya.getByTestIdSelector('data-testid', 'email') },
    { code: `getByRole('link', { name: 'Email Shuja' })`, query: () => ivya.getByRoleSelector('link', { name: 'Email Shuja' }) },
    { code: `locator('.way').first()`, query: () => '.way >> nth=0' },
    { code: `locator('${CSS_PATH}')`, query: () => CSS_PATH },
    { code: `locator('xpath=${XPATH}')`, query: () => `xpath=${XPATH.replace('/html', '')}` },
  ];
  const SLOTS = 16;
  const trace = (results) => {
    const svg = svgEl('svg', { viewBox: '0 0 640 40', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const w = 640 / SLOTS;
    for (let s = 0; s < SLOTS; s++) {
      const r = results && results[s];
      const broke = r && r.verdict !== 'ok' && r.verdict !== 'skipped';
      let d = '';
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const v = broke ? Math.sin(t * Math.PI) ** 2 * 18 * (i % 2 ? 1 : -1) : Math.sin(i * 2.1 + s) * 0.9;
        d += `${i ? 'L' : 'M'}${(s * w + t * w).toFixed(1)} ${(20 + v).toFixed(1)}`;
      }
      svg.append(svgEl('path', { d, class: r ? (r.verdict === 'wrong' ? 'wrong' : r.verdict === 'skipped' ? 'idle' : '') : 'idle' }));
    }
    return svg;
  };
  for (const lane of lanes) {
    lane.row = el('li');
    lane.score = el('b', '');
    lane.text = el('p', 'Not shaken yet');
    lane.svg = trace();
    lane.row.append(el('code', lane.code), lane.score, lane.svg, lane.text);
    list.append(lane.row);
  }
  const show = (lane) => {
    const run = lane.results.filter((r) => r.verdict !== 'skipped');
    const bad = run.filter((r) => r.verdict !== 'ok');
    const wrong = bad.filter((r) => r.verdict === 'wrong');
    const fresh = trace(lane.results);
    lane.svg.replaceWith(fresh);
    lane.svg = fresh;
    lane.score.textContent = `${run.length - bad.length}/${run.length}`;
    lane.text.textContent = '';
    if (!bad.length) { lane.text.textContent = 'Still standing'; return; }
    if (wrong.length) {
      const seen = [...new Set(wrong.map((r) => (r.detail.match(/"([^"]+)"/) || [0, 'something else'])[1]))];
      lane.text.append(el('strong', `Found the wrong link: ${seen.join(', ')}. `));
    }
    lane.text.append(`Broke on: ${bad.map((r) => r.title.toLowerCase()).join(', ')}.`);
  };

  const load = (src) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error(src));
    document.head.append(s);
  });
  let kit;
  const jolt = () => {
    energy = 30;
    if (!calm.matches) document.body.animate([0, -9, 8, -6, 5, -2, 0].map((x) => ({ transform: `translate(${x}px,${-x / 3}px)` })), { duration: 340 });
  };
  // These rename every class or address at once. They are tested, but flashing them would only blur the page.
  const QUIET = new Set(['restyle', 'rebuild', 'retag', 'move-urls', 'wrap', 'shell', 'hidden-copy']);

  const shake = async () => {
    if (button.disabled) return;
    button.disabled = true;
    try {
      if (!kit) {
        now.textContent = 'Loading domquake';
        await Promise.all([load('vendor/domquake.js'), load('vendor/ivya.js')]);
        kit = { dq: installDomquake(), engine: ivya.Ivya.create({ browser: 'chromium', testIdAttribute: 'data-testid' }) };
      }
      const { dq, engine } = kit;
      dq.setTarget(target);
      for (const lane of lanes) {
        lane.results = [];
        lane.selector = lane.query();
        // A fair test starts with locators that work.
        const found = engine.queryLocatorSelectorAll(lane.selector);
        if (found.length !== 1 || found[0] !== target) throw new Error(`${lane.code} does not find the link before the shake`);
      }
      const quakes = dq.list().filter((q) => !q.optional);
      let done = 0;
      for (const q of quakes) {
        now.textContent = `${q.title}. ${q.why}`;
        const made = dq.apply(q.id);
        for (const lane of lanes) {
          lane.results.push({ title: q.title, ...(made.applied ? dq.judge(engine.queryLocatorSelectorAll(lane.selector)) : { verdict: 'skipped' }) });
        }
        if (made.applied) done++;
        if (made.applied && !QUIET.has(q.id) && !calm.matches) {
          jolt();
          await wait(640);
        }
        dq.undo();
        lanes.forEach(show);
        if (made.applied && !calm.matches) await wait(QUIET.has(q.id) ? 190 : 90);
      }
      now.textContent = `Done: ${done} changes made and undone. The links above are back to normal.`;
      button.textContent = 'Shake it again';
    } catch (e) {
      if (kit) kit.dq.undo();
      console.error(e);
      now.textContent = kit ? 'Something went wrong and the shake stopped. The page is back to normal.' : 'That did not load. Check your connection and try again.';
    } finally {
      button.disabled = false;
    }
  };
  button.addEventListener('click', shake);
  $('hero-shake').addEventListener('click', () => {
    jolt();
    $('break').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    setTimeout(shake, calm.matches ? 0 : 900);
  });
}

// ------------------------------------------------ 2. ten withdrawals
{
  const START = 5000; // money is counted in whole cents, never in fractions
  const ASK = 1000;
  const money = (cents) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
  const between = (a, b) => a + Math.random() * (b - a);

  /** No lock: everyone reads whenever they like, then saves what they worked out. */
  const loose = (arrivals) => {
    let balance = START;
    const jobs = arrivals.map((at) => ({ at, start: at, end: at + between(70, 190) }));
    const steps = jobs.flatMap((j) => [{ t: j.start, j, read: true }, { t: j.end, j }]).sort((a, b) => a.t - b.t);
    for (const { j, read } of steps) {
      if (read) { j.saw = balance; j.paid = j.saw >= ASK; } else if (j.paid) balance = j.saw - ASK;
    }
    return { jobs, balance };
  };
  /** With a lock: one request at a time may read and save. The rest queue. */
  const locked = (arrivals) => {
    let balance = START;
    let free = 0;
    const jobs = arrivals.map((at) => {
      const j = { at, start: Math.max(at, free) };
      j.saw = balance;
      j.paid = balance >= ASK;
      if (j.paid) balance -= ASK;
      j.end = j.start + (j.paid ? between(45, 75) : 18);
      free = j.end + 3;
      return j;
    });
    return { jobs, balance };
  };

  const show = (box, title, { jobs, balance }, scale, play) => {
    const paid = jobs.filter((j) => j.paid).length;
    const extra = paid * ASK - START;
    const sum = el('div', null, 'sum');
    sum.append(el('span', 'Paid out'), el('span', 'Balance'), el('b', money(paid * ASK)), el('b', money(balance)));
    const rows = el('ol');
    let given = 0;
    for (const j of [...jobs].sort((a, b) => a.end - b.end)) { if (j.paid) j.over = ++given * ASK > START; }
    for (const j of jobs) {
      const li = el('li', null, j.paid ? (j.over ? 'over' : '') : 'no');
      const lane = el('i');
      const queue = el('u');
      queue.style.cssText = `left:${j.at / scale * 100}%;width:${(j.start - j.at) / scale * 100}%`;
      const work = el('s');
      work.style.cssText = `left:${j.start / scale * 100}%;width:${Math.max((j.end - j.start) / scale * 100, 1.5)}%`;
      lane.append(queue, work);
      const word = el('span', j.paid ? 'paid' : 'refused');
      word.style.setProperty('--at', `${j.end / scale * 2}s`);
      li.append(lane, word);
      rows.append(li);
    }
    const end = el('p', extra > 0 ? `${money(extra)} more than the wallet ever held, and the balance still looks fine.` : 'Every request saw the true balance. Nothing was lost.', 'end');
    box.className = '';
    box.replaceChildren(el('h3', title), sum, rows, end);
    if (play) { void box.offsetWidth; box.className = 'play'; }
  };
  const run = (play) => {
    const arrivals = Array.from({ length: 10 }, () => between(0, 170)).sort((a, b) => a - b);
    const a = loose(arrivals);
    const b = locked(arrivals);
    const scale = Math.max(...a.jobs.map((j) => j.end), ...b.jobs.map((j) => j.end));
    show($('loose'), 'Without a lock', a, scale, play);
    show($('locked'), 'With a lock', b, scale, play);
  };
  run(false);
  $('race').addEventListener('click', () => run(true));
}

// ------------------------------------------------ 3. job ad against CV
{
  const ad = $('ad');
  const mark = (dd, text, find) => {
    const m = text.match(find);
    dd.append(text.slice(0, m.index), el('b', m[0]), text.slice(m.index + m[0].length));
  };
  const check = () => {
    // Blank out each hit, so "React Native" does not also count as "React".
    let text = ad.value;
    const asked = [];
    for (const s of SKILLS) {
      const hit = new RegExp(s.find, s.find.flags + 'g');
      if (!s.find.test(text)) continue;
      asked.push(s);
      text = text.replace(hit, (m) => (/ |\//.test(m) ? ' ; ' : m));
    }
    const rows = asked.map((s) => ({ s, line: CV.find((c) => s.find.test(c[1])) }));
    const have = rows.filter((r) => r.line);
    const miss = rows.filter((r) => !r.line).map((r) => r.s.name);
    $('fit-sum').textContent = asked.length
      ? `Your ad names ${asked.length} ${asked.length === 1 ? 'skill' : 'skills'}. ${have.length === asked.length ? (have.length === 1 ? 'It is' : 'All') : have.length} ${have.length === asked.length && have.length === 1 ? '' : have.length === 1 ? 'is ' : 'are '}on my CV.`.replace('  ', ' ')
      : 'No skills found yet. Paste a job ad above.';
    $('fit-list').replaceChildren(...have.map(({ s, line }) => {
      const div = el('div');
      const dd = el('dd');
      dd.append(`${line[0]}: `);
      mark(dd, line[1], s.find);
      div.append(el('dt', s.name), dd);
      return div;
    }));
    const out = $('fit-miss');
    out.hidden = !miss.length;
    out.replaceChildren(el('b', 'Not on my CV: '), `${miss.join(', ')}.`);
  };
  ad.addEventListener('input', check);
  check();
}
