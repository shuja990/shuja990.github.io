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

// ------------------------------------------------ how the agents work
{
  const box = $('flow');
  const yes = $('flow-yes');
  const AGENTS = [['Reads the web', 'Web'], ['Finds real places', 'Places'], ['Gets weather and rates', 'Weather'], ['Looks for products', 'Products']];
  const draw = () => {
    const w = box.clientWidth;
    if (!w) return;
    const phone = w < 760; // On a phone the same picture runs from top to bottom.
    const long = phone ? 470 : w;
    const gap = phone ? (w - 24) / 4 : 66;
    const mid = phone ? w / 2 : 150;
    const across = [0, 1, 2, 3].map((i) => (phone ? 24 + gap * i : mid + (i - 1.5) * gap));
    const [fork, open, close, join, plan, check, gate] = (phone ? [14, 74, 150, 210, 236, 304, 376] : [0.03, 0.13, 0.38, 0.48, 0.54, 0.68, 0.84].map((f) => f * w));
    const at = (along, side) => (phone ? `${side} ${along}` : `${along} ${side}`);
    const bend = (a, sa, z, sz) => `C${at((a + z) / 2, sa)} ${at((a + z) / 2, sz)} ${at(z, sz)}`;
    const height = phone ? long : 300;
    const svg = svgEl('svg', { viewBox: `0 0 ${w} ${height}`, height, 'aria-hidden': 'true' });
    const trunk = `M${at(join, mid)}L${at(gate, mid)}`;
    const roads = across.map((s) => `M${at(-20, mid)}L${at(fork, mid)}${bend(fork, mid, open, s)}L${at(close, s)}${bend(close, s, join, mid)}`);
    for (const d of [...roads, trunk]) svg.append(svgEl('path', { d }));
    roads.forEach((d, i) => svg.append(svgEl('path', { d, class: `run r${i}`, pathLength: 100 })));
    svg.append(svgEl('path', { d: trunk, class: 'run late', pathLength: 100 }));
    const rest = `M${at(gate, mid)}L${at(long + 20, mid)}`;
    svg.append(svgEl('path', { d: rest, class: 'rest' }), svgEl('path', { d: rest, class: 'done', pathLength: 100 }));
    const say = (lines, along, side, anchor) => lines.forEach((line, i) => {
      const [x, y] = phone ? [side, along] : [along, side];
      svg.append(svgEl('text', { x, y: y + i * 20, 'text-anchor': anchor || 'start' }, line));
    });
    AGENTS.forEach((names, i) => (phone ? say([names[1]], (open + close) / 2 + 5, across[i] + 10) : say([names[0]], open + 6, across[i] - 15)));
    for (const [spot, lines] of [[plan, ['One writes', 'the plan']], [check, ['Another', 'checks it']]]) {
      const [cx, cy] = at(spot, mid).split(' ');
      svg.append(svgEl('circle', { cx, cy, r: phone ? 11 : 15 }));
      if (phone) say([lines.join(' ')], spot + 5, mid + 24); else say(lines, spot, mid - 50, 'middle');
    }
    box.querySelector('svg')?.remove();
    box.prepend(svg);
    const [left, top] = at(gate, mid).split(' ');
    yes.style.left = `${left}px`;
    yes.style.top = `${top}px`;
  };
  new ResizeObserver(draw).observe(box);
  yes.addEventListener('click', () => {
    const go = box.classList.toggle('yes');
    yes.textContent = go ? 'Approved' : 'Say yes';
    $('flow-note').textContent = go ? 'Now it may act. Without your yes it would still be waiting.' : 'It has stopped. It needs your yes.';
  });
}

// ------------------------------------------------ shake this page
{
  const target = document.querySelector('.reach [data-testid=email]');
  const button = $('shake');
  const now = $('shake-now');
  const list = $('lanes');
  const CSS_PATH = 'section:nth-child(4) > div:nth-child(2) > div:nth-child(1) > ul > li:nth-child(1) > a';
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
}

// ------------------------------------------------ ten withdrawals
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

// ------------------------------------------------ job ad against CV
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
