'use strict';
// A small LifePilot: look things up in parallel, plan, check, then stop and ask.
{
  const byId = (id) => document.getElementById(id);
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const get = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(res.status === 429 ? 'the service is busy' : `the service answered ${res.status}`);
    return res.json();
  };

  // Country to currency. A country that is not here gets no conversion, never a guessed one.
  const COINS = {};
  for (const [coin, lands] of Object.entries({
    EUR: 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK', USD: 'US EC SV PR', GBP: 'GB', JPY: 'JP', PKR: 'PK', INR: 'IN', TRY: 'TR',
    KES: 'KE', AED: 'AE', SAR: 'SA', QAR: 'QA', EGP: 'EG', MAD: 'MA', ZAR: 'ZA', NGN: 'NG', GHS: 'GH', CAD: 'CA', AUD: 'AU', NZD: 'NZ', CHF: 'CH LI',
    SEK: 'SE', NOK: 'NO', DKK: 'DK', PLN: 'PL', CZK: 'CZ', HUF: 'HU', RON: 'RO', ISK: 'IS', UAH: 'UA', CNY: 'CN', HKD: 'HK', KRW: 'KR', THB: 'TH',
    VND: 'VN', IDR: 'ID', MYR: 'MY', SGD: 'SG', PHP: 'PH', LKR: 'LK', BDT: 'BD', NPR: 'NP', MXN: 'MX', BRL: 'BR', ARS: 'AR', CLP: 'CL', COP: 'CO', PEN: 'PE', JMD: 'JM',
  })) for (const land of lands.split(' ')) COINS[land] = coin;

  // ---------------------------------------------- the three lookups
  const weather = async (spot) => {
    const { daily } = await get(`https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude}&longitude=${spot.longitude}&daily=temperature_2m_max,precipitation_probability_max&timezone=auto&forecast_days=8`);
    // Today is left out: it is too late to plan it. A missing number stays missing.
    const days = daily.time.map((date, i) => ({ date, max: daily.temperature_2m_max[i], rain: daily.precipitation_probability_max[i] })).slice(1);
    return { days, said: `Forecast for the next ${days.length} days` };
  };
  const GOOD = /\b(museum|park|temple|shrine|palace|castle|gardens?|cathedral|mosque|square|market|bazaar|bridge|monument|gallery|fort|fortress|zoo|aquarium|beach|landmark|basilica|mausoleum)\b/i;
  const BAD = /\b(former|demolished|station|ship|battle|attack|company|proposed|defunct|destroyed|district|office|car park|event|constantinople|ancient|medieval|ruined|closed|lost)\b/i;
  const places = async (spot) => {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, origin: '*', generator: 'geosearch', ggscoord: `${spot.latitude}|${spot.longitude}`, ggsradius: 8000, ggslimit: 200, prop: 'description|coordinates|info', colimit: 'max' });
    const found = ((await get(`https://en.wikipedia.org/w/api.php?${q}`)).query || { pages: [] }).pages;
    const list = found.filter((p) => p.coordinates && GOOD.test(p.description || '') && !BAD.test(p.description))
      .sort((a, b) => b.length - a.length).slice(0, 4)
      .map((p) => ({ name: p.title, what: p.description, lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, id: p.pageid }));
    return { list, said: list.length ? `Kept ${list.length} of ${found.length} nearby` : 'Nothing worth a visit in the list' };
  };
  const money = async (spot, budget, coin) => {
    const local = COINS[spot.country_code];
    if (!local) return { said: `No currency on file for ${spot.country}, so I won't guess` };
    if (local === coin) return { local, rate: 1, said: `${spot.country} uses ${coin}, nothing to convert` };
    const { rates } = await get(`https://open.er-api.com/v6/latest/${coin}`);
    if (typeof (rates && rates[local]) !== 'number') return { said: `No rate for ${local}, so I won't guess` };
    return { local, rate: rates[local], said: `1 ${coin} is ${rates[local].toLocaleString('en-GB', { maximumSignificantDigits: 4 })} ${local}` };
  };

  // ---------------------------------------------- plan and check
  const km = (a, b) => {
    const r = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  /** Two days in a row with the least rain. Without a forecast there is nothing to choose by. */
  const pickDays = (days) => {
    let best = null;
    for (let i = 0; i + 1 < days.length; i++) {
      if (days[i].rain == null || days[i + 1].rain == null) continue;
      const worst = Math.max(days[i].rain, days[i + 1].rain);
      if (!best || worst < best.worst) best = { pair: [days[i], days[i + 1]], worst };
    }
    return best && best.pair;
  };
  /** Near things go on the same day: of the three ways to split four places, take the least walking. */
  const split = (list) => {
    if (list.length < 4) return [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))];
    const [a, b, c, d] = list;
    return [[[a, b], [c, d]], [[a, c], [b, d]], [[a, d], [b, c]]]
      .sort((x, y) => km(...x[0]) + km(...x[1]) - km(...y[0]) - km(...y[1]))[0];
  };
  const plan = (budget, found) => {
    const spare = Math.round(budget * 0.2);
    const first = Math.ceil((budget - spare) / 2);
    const days = found.weather ? pickDays(found.weather.days) : null;
    const sights = split(found.places ? found.places.list : []);
    return { spare, days: [0, 1].map((i) => ({ day: days ? days[i] : null, spend: i ? budget - spare - first : first, sights: sights[i] })) };
  };
  const check = (budget, draft, found) => {
    const notes = [];
    const total = draft.spare + draft.days[0].spend + draft.days[1].spend;
    notes.push([total === budget, total === budget ? 'The money adds up' : 'The money does not add up']);
    const dates = draft.days.map((d) => d.day && Date.parse(d.day.date));
    if (!dates[0]) notes.push([false, 'No forecast, so no dates were chosen']);
    else {
      notes.push([dates[1] - dates[0] === 864e5, 'The two days are next to each other']);
      const rain = Math.max(...draft.days.map((d) => d.day.rain));
      notes.push([rain <= 50, rain <= 50 ? `Rain chance is ${rain}% at most` : `Rain chance reaches ${rain}%, and no other two days are drier`]);
    }
    const seen = draft.days.flatMap((d) => d.sights.map((s) => s.name));
    notes.push([seen.length === 4 && new Set(seen).size === 4, seen.length === 4 ? 'Four different places, two each day' : seen.length ? `Fewer than four places to visit: ${seen.length}` : 'No places to visit, so the days are empty']);
    if (!found.money || !found.money.rate) notes.push([false, 'No local prices, the rate is missing']);
    return notes;
  };

  // ---------------------------------------------- the calendar file
  const calendar = (city, coin, draft) => {
    const safe = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const compact = (date) => date.replace(/-/g, '');
    const after = (date) => new Date(Date.parse(date) + 864e5).toISOString().slice(0, 10);
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const events = draft.days.flatMap((d, i) => ['BEGIN:VEVENT', `UID:${crypto.randomUUID()}@shuja990.github.io`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.day.date)}`, `DTEND;VALUE=DATE:${compact(after(d.day.date))}`,
      `SUMMARY:${safe(`${city}, day ${i + 1}`)}`, `DESCRIPTION:${safe(`${d.sights.map((s) => s.name).join('\n')}\nSpend up to ${d.spend} ${coin}`)}`, 'END:VEVENT']);
    // The format allows 75 bytes a line. Longer ones carry on after a space.
    const fold = (line) => {
      const out = [''];
      let size = 0;
      for (const ch of line) {
        const n = new TextEncoder().encode(ch).length;
        if (size + n > 73) { out.push(' '); size = 1; }
        out[out.length - 1] += ch; size += n;
      }
      return out.join('\r\n');
    };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//shuja990//planner demo//EN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  };

  // ---------------------------------------------- on the page
  const form = byId('trip');
  const go = byId('trip-go');
  const out = byId('trip-out');
  const status = byId('trip-status');
  const lanes = Object.fromEntries([...document.querySelectorAll('#crew li')].map((li) => [li.dataset.step, li]));
  const idle = Object.fromEntries(Object.entries(lanes).map(([k, li]) => [k, li.querySelector('span').textContent]));
  const say = (step, state, text) => {
    lanes[step].className = state;
    lanes[step].querySelector('span').textContent = text;
  };
  const timed = async (step, zero, scale, work) => {
    const bar = lanes[step].querySelector('i');
    const begin = performance.now() - zero;
    say(step, 'busy', 'Looking it up');
    let frame;
    const grow = () => {
      const now = performance.now() - zero;
      scale.max = Math.max(scale.max, now);
      scale.bars[step] = [begin, now];
      for (const k in scale.bars) {
        const [a, b] = scale.bars[k];
        lanes[k].querySelector('i').style.cssText = `margin-left:${a / scale.max * 100}%;width:${Math.max((b - a) / scale.max * 100, 1)}%`;
      }
    };
    const loop = () => { grow(); frame = requestAnimationFrame(loop); };
    loop();
    try {
      const result = await work();
      say(step, 'done', result.said);
      return result;
    } catch (e) {
      say(step, 'lost', `No answer: ${e.name === 'TimeoutError' ? 'it took too long' : e.message.startsWith('the service') ? e.message : 'the network refused'}`);
      return null;
    } finally {
      cancelAnimationFrame(frame);
      grow();
      bar.title = `${Math.round(scale.bars[step][1] - scale.bars[step][0])} ms`;
    }
  };
  const pretty = (date) => new Date(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  const show = (spot, budget, coin, draft, notes, found) => {
    const inLocal = (n) => (found.money && found.money.rate && found.money.local !== coin
      ? `, about ${Math.round(n * found.money.rate).toLocaleString('en-GB')} ${found.money.local}` : '');
    const box = make('div', null, 'plan');
    draft.days.forEach((d, i) => {
      const day = make('div');
      day.append(make('h3', d.day ? pretty(d.day.date) : `Day ${i + 1}`));
      if (d.day) day.append(make('p', `${d.day.max == null ? 'Temperature unknown' : `${Math.round(d.day.max)}°C`}, ${d.day.rain}% chance of rain`));
      const list = make('ul');
      for (const s of d.sights) {
        const li = make('li');
        const a = make('a', s.name);
        a.href = `https://en.wikipedia.org/?curid=${s.id}`;
        li.append(a, ` ${s.what}`);
        list.append(li);
      }
      day.append(list, make('p', `Spend up to ${d.spend} ${coin}${inLocal(d.spend)}`));
      box.append(day);
    });
    const checks = make('ul', null, 'checks');
    for (const [ok, text] of notes) checks.append(make('li', `${ok ? 'OK' : 'Note'}: ${text}`, ok ? '' : 'flag'));
    const gate = make('div', null, 'gate');
    const dated = draft.days.every((d) => d.day);
    if (dated) {
      const yes = make('button', 'Yes, make the calendar file');
      const no = make('button', 'No, stop here', 'quiet');
      yes.type = no.type = 'button';
      const row = make('p');
      row.append(yes, no);
      gate.append(make('h3', 'Nothing has been created yet. Go ahead?'), row);
      const answer = (text) => { say('gate', 'done', text); gate.replaceChildren(make('h3', text)); gate.tabIndex = -1; gate.focus(); };
      yes.onclick = () => {
        const a = make('a');
        a.href = URL.createObjectURL(new Blob([calendar(spot.name, coin, draft)], { type: 'text/calendar' }));
        a.download = `${spot.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trip'}.ics`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        answer('You said yes. The calendar file is in your downloads.');
      };
      no.onclick = () => answer('You said no. Nothing was created.');
      say('gate', 'busy', 'Waiting for you');
    } else {
      say('gate', 'lost', 'Nothing to approve without dates');
      gate.append(make('h3', 'Without a forecast there are no dates to put in a calendar. Try again in a minute.'));
    }
    out.replaceChildren(box, checks, make('p', `${draft.spare} ${coin} is kept aside for surprises.${draft.days.some((d) => d.sights.length) ? ' The places come from Wikipedia, so check opening times.' : ''}`), gate);
  };

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (go.disabled) return;
    const city = byId('trip-city').value.trim();
    const budget = Math.floor(Number(byId('trip-money').value));
    const coin = byId('trip-coin').value;
    if (!city || !(budget >= 10)) { status.textContent = 'I need a city and a budget of at least 10.'; return; }
    go.disabled = true;
    out.replaceChildren();
    for (const k in lanes) { say(k, '', idle[k]); lanes[k].querySelector('i').style.cssText = ''; }
    status.textContent = `Finding ${city}`;
    try {
      const { results } = await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(city)}`);
      if (!results || !results.length) { status.textContent = `I can't find a place called ${city}. Check the spelling?`; return; }
      const spot = results[0];
      status.textContent = `${[spot.name, spot.country].filter(Boolean).join(', ')}. Three lookups are running at the same time.`;
      const zero = performance.now();
      const scale = { max: 1, bars: {} };
      const found = {};
      [found.weather, found.places, found.money] = await Promise.all([
        timed('weather', zero, scale, () => weather(spot)),
        timed('places', zero, scale, () => places(spot)),
        timed('money', zero, scale, () => money(spot, budget, coin)),
      ]);
      const draft = plan(budget, found);
      say('plan', 'done', draft.days[0].day ? `Driest two days in a row${found.places && found.places.list.length === 4 ? ', nearby places together' : ''}` : 'A plan without dates');
      const notes = check(budget, draft, found);
      const flags = notes.filter((n) => !n[0]).length;
      say('check', flags ? 'lost' : 'done', flags ? `${flags} ${flags === 1 ? 'thing' : 'things'} you should know` : `${notes.length} checks passed`);
      show(spot, budget, coin, draft, notes, found);
      status.textContent = `Your plan for ${spot.name} is ready below.`;
    } catch (e) {
      status.textContent = 'The place lookup did not answer. Try again in a minute.';
    } finally {
      go.disabled = false;
    }
  });
}
