/**
 * The quakes. Everything in this file runs inside a browser page and has no dependencies,
 * so the Playwright integration, the command line and the web playground all share it.
 *
 * A quake is a small, realistic change to a page that a user would barely notice.
 * The rule for adding one: a person who could find the element before must still
 * be able to find it after. If a person could, a good locator should too.
 */
function installDomquake() {
  // ---------------------------------------------------------------- journal
  // Every change goes through the journal, so the page can be put back exactly.
  let journal = [];
  const state = { target: null };

  const setAttr = (el, name, value) => {
    const old = el.getAttribute(name);
    if (old === value) return;
    journal.push(() => (old === null ? el.removeAttribute(name) : el.setAttribute(name, old)));
    if (value === null) el.removeAttribute(name);
    else el.setAttribute(name, value);
  };
  const setText = (node, value) => {
    const old = node.data;
    journal.push(() => { node.data = old; });
    node.data = value;
  };
  const insert = (parent, node, before) => {
    parent.insertBefore(node, before || null);
    journal.push(() => node.remove());
  };
  const move = (node, parent, before) => {
    const oldParent = node.parentNode;
    const oldNext = node.nextSibling;
    parent.insertBefore(node, before || null);
    journal.push(() => oldParent.insertBefore(node, oldNext));
  };
  const wrap = (node, wrapper) => {
    insert(node.parentNode, wrapper, node);
    move(node, wrapper);
  };
  const retag = (el, tag) => {
    const fresh = el.ownerDocument.createElement(tag);
    for (const a of el.attributes) fresh.setAttribute(a.name, a.value);
    insert(el.parentNode, fresh, el);
    while (el.firstChild) move(el.firstChild, fresh);
    const parent = el.parentNode;
    const next = el.nextSibling;
    el.remove();
    journal.push(() => parent.insertBefore(el, next));
    if (state.target === el) {
      state.target = fresh;
      journal.push(() => { state.target = el; });
    }
    return fresh;
  };
  const undo = () => {
    while (journal.length) journal.pop()();
  };

  // ---------------------------------------------------------------- helpers
  const TEST_ID_ATTRS = ['data-testid', 'data-test-id', 'data-test', 'data-cy', 'data-qa'];
  const REFS = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'list', 'form', 'headers', 'popovertarget', 'commandfor'];

  function* everyElement(root) {
    for (const el of root.querySelectorAll('*')) {
      yield el;
      if (el.shadowRoot) yield* everyElement(el.shadowRoot);
    }
  }
  const all = () => [...everyElement(document.documentElement)].filter((el) => !el.closest('head'));
  // Like parentElement, but climbs out of shadow roots too.
  const up = (el) => el.parentElement || (el.parentNode && el.parentNode.host) || null;
  const ancestors = (el) => {
    const list = [];
    for (let p = up(el); p; p = up(p)) list.push(p);
    return list;
  };
  const closestUp = (el, selector) => [el, ...ancestors(el)].find((e) => e.matches(selector)) || null;
  const isTag = (el, ...tags) => tags.includes(el.localName);
  const squash = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const hash = (s) => {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  };
  const vowel = /[aeiou]/i;

  /** Does this one class or id look like a build tool or a library made it? */
  function looksGenerated(token) {
    if (/^(css|sc|jss|jsx|svelte|emotion|tss|astro|data-v)-[a-z0-9]{4,}/i.test(token)) return true; // css-1q2w3e
    if (/^:r[a-z0-9]*:|^«r[a-z0-9]*»|^_r_[a-z0-9]+_/i.test(token)) return true; // React useId
    if (/^(ember|ext-gen|yui_|gwt-uid-|mat-(input|select|option|mdc)[a-z-]*-)\d+/i.test(token)) return true;
    if (/^(radix|headlessui|mui|react-aria|react-select|reach|downshift|rc|p|input|field|el-id|ng|cdk)[-_:].*\d/i.test(token)) return true;
    if (/[0-9a-f]{8}-[0-9a-f]{4}-/i.test(token)) return true; // uuid
    // CSS Modules: Button_root__x7Yz1 or _root_1x7yz_3
    if (/__[A-Za-z0-9+-]{5,}$/.test(token) && /\d|[a-z][A-Z]/.test(token.split('__').pop())) return true;
    if (/^_[A-Za-z][\w-]*_[a-z0-9]{5,}_\d+$/.test(token)) return true;
    // Hash first, as Turbopack writes it: EPgSia_primary. Hash last, as Docusaurus does: skipLink_fXgn
    const lead = token.match(/^([A-Za-z0-9_-]{6})_[A-Za-z]\w*$/);
    if (lead && (lead[1].match(/[a-z][A-Z]|[A-Z]{2,}|\d[A-Za-z]/g) || []).length >= 2) return true;
    if (/[a-z]_[A-Za-z0-9]{4}$/.test(token) && /[a-z][A-Z]|\d[A-Za-z]/.test(token.slice(-4))) return true;
    // A bare hash: mixed letters and digits, no readable word in it.
    return /^[a-zA-Z0-9]{5,12}$/.test(token) && /\d/.test(token) && /[a-zA-Z]/.test(token) &&
      token.split(/\d+/).every((part) => part.length < 4 || !vowel.test(part));
  }

  const renameClasses = (el, test) => {
    const before = el.getAttribute('class');
    if (!before) return false;
    let hit = false;
    const after = before.replace(/\S+/g, (c) => {
      if (!test(c)) return c;
      hit = true;
      return 'q' + hash('new' + c);
    });
    if (hit) setAttr(el, 'class', after);
    return hit;
  };

  const renameIds = (elements, test) => {
    const map = new Map();
    for (const el of elements) {
      const id = el.getAttribute('id');
      if (id && test(id)) map.set(id, 'q' + hash('new' + id));
    }
    if (!map.size) return map;
    for (const el of elements) {
      const id = el.getAttribute('id');
      if (map.has(id)) setAttr(el, 'id', map.get(id));
      for (const ref of REFS) {
        const v = el.getAttribute(ref);
        if (v) setAttr(el, ref, v.replace(/\S+/g, (t) => map.get(t) || t));
      }
      const href = el.getAttribute('href');
      if (href && href[0] === '#' && map.has(href.slice(1))) setAttr(el, 'href', '#' + map.get(href.slice(1)));
    }
    return map;
  };

  const textNodes = (el) => {
    const out = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const p = walker.currentNode.parentElement;
      if (walker.currentNode.data.trim() && !p.closest('script,style,noscript,template')) out.push(walker.currentNode);
    }
    return out;
  };

  const rootOf = (el) => el.getRootNode();
  const isField = (el) => isTag(el, 'input', 'select', 'textarea') && !/^(submit|button|reset|image)$/.test(el.type || '');

  /** The pieces of page copy a person reads to recognise this element. */
  function copySources(el) {
    const out = [];
    const attr = (e, name) => {
      const v = e.getAttribute(name);
      if (squash(v)) out.push({ get: () => e.getAttribute(name), set: (s) => setAttr(e, name, s) });
    };
    const text = (e) => {
      const nodes = textNodes(e);
      const node = nodes[nodes.length - 1];
      if (nodes.length && squash(e.textContent).length <= 80) out.push({ get: () => node.data, set: (s) => setText(node, s) });
    };
    attr(el, 'aria-label');
    for (const id of (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)) {
      const label = rootOf(el).getElementById && rootOf(el).getElementById(id);
      if (label) text(label);
    }
    for (const label of el.labels || []) text(label);
    if (isTag(el, 'input') && /^(submit|button|reset)$/.test(el.type)) attr(el, 'value');
    if (isTag(el, 'input', 'textarea')) attr(el, 'placeholder');
    if (isTag(el, 'img', 'area') || el.type === 'image') attr(el, 'alt');
    if (!isField(el)) text(el);
    attr(el, 'title');
    return out;
  }

  const rewriteCopy = (el, fn) => {
    let first = null;
    // Read everything first: one label can be reached in two ways, and must change once.
    const seen = new Set();
    for (const source of copySources(el)) {
      const raw = source.get();
      const old = squash(raw);
      if (seen.has(raw + '>')) continue;
      const next = fn(old);
      if (!next || next === old) continue;
      source.set(raw.replace(raw.trim(), next));
      seen.add(squash(source.get()) + '>').add(source.get() + '>');
      first = first || `"${old}" became "${next}"`;
    }
    return first;
  };

  const stripIdentity = (clone) => {
    for (const el of [clone, ...clone.querySelectorAll('*')]) {
      el.removeAttribute('id');
      el.removeAttribute('for');
    }
    return clone;
  };

  const name = (el) => `<${el.localName}>`;

  /** An empty element of the same kind, without anything that identifies the original. */
  const newcomer = (el) => {
    const twin = el.cloneNode(false);
    for (const a of [...twin.attributes]) if (!['class', 'type', 'role', 'href', 'style', 'slot'].includes(a.name)) twin.removeAttribute(a.name);
    if (twin.hasAttribute('href')) twin.setAttribute('href', '/something-new');
    return twin;
  };
  const holderOf = (t) => up(t) && up(t).closest('label, button, a, summary, h1, h2, h3, h4, h5, h6');

  /** The list entry, table row or card that this element belongs to, if any. */
  const itemOf = (t) => closestUp(t, 'li, tr, article, option, [role=row], [role=listitem], [role=option], [role=article]') ||
    [t, ...ancestors(t)].find((el) => {
      // Cards built from plain tags: three or more neighbours with the same tag and class.
      const cls = el.getAttribute('class');
      return cls && el.parentElement && el !== document.body &&
        [...el.parentElement.children].filter((s) => s.localName === el.localName && s.getAttribute('class') === cls).length >= 3;
    });
  const peersOf = (item) => [...item.parentNode.children].filter((s) => s !== item && s.localName === item.localName);

  // ---------------------------------------------------------------- quakes
  // run() returns a short sentence on what changed, or false when it does not apply here.
  const quakes = [
    {
      id: 'restyle',
      group: 'Styling',
      title: 'Design refresh',
      why: 'Every CSS class gets a new name, for example after moving to a new design system.',
      run() {
        let n = 0;
        for (const el of all()) if (renameClasses(el, () => true)) n++;
        return n ? `Classes renamed on ${n} elements` : false;
      },
    },
    {
      id: 'rebuild',
      group: 'Styling',
      title: 'New build',
      why: 'Machine made classes and ids (css-1x9f2k, :r3:, mui-41) change on the next build or render.',
      run() {
        const elements = all();
        let n = 0;
        for (const el of elements) if (renameClasses(el, looksGenerated)) n++;
        n += renameIds(elements, looksGenerated).size;
        return n ? `${n} generated classes or ids changed` : false;
      },
    },
    {
      id: 'wrap',
      group: 'Structure',
      title: 'Extra wrapper',
      why: 'Someone puts a <div> around the element to fix spacing or add a tooltip.',
      run(t) {
        const parent = up(t);
        if (!parent || t === document.body || t === document.documentElement) return false;
        // These parents only allow certain children, so nobody would wrap here.
        if (isTag(parent, 'tr', 'tbody', 'thead', 'tfoot', 'table', 'ul', 'ol', 'select', 'optgroup', 'dl', 'datalist', 'svg', 'colgroup')) return false;
        const box = document.createElement('div');
        // Inside a web component, the slot name has to move to the wrapper or nothing shows.
        if (t.hasAttribute('slot')) box.setAttribute('slot', t.getAttribute('slot'));
        wrap(t, box);
        return `${name(t)} is now inside a new <div>`;
      },
    },
    {
      id: 'shell',
      group: 'Structure',
      title: 'New page layout',
      why: 'The whole page moves inside a new layout container.',
      run() {
        const shell = document.createElement('div');
        const kids = [...document.body.childNodes];
        insert(document.body, shell, document.body.firstChild);
        for (const k of kids) move(k, shell);
        return 'Page content is one level deeper';
      },
    },
    {
      id: 'retag',
      group: 'Structure',
      title: 'Tag cleanup',
      why: 'Plain <div> and <span> tags around the element are swapped for other plain tags.',
      run(t) {
        let n = 0;
        for (const el of [t, ...ancestors(t)]) {
          if (el.shadowRoot || el === document.body || !isTag(el, 'div', 'span')) continue;
          // A named <section> gets a role of its own, which would change what the user hears.
          const named = ['aria-label', 'aria-labelledby', 'title'].some((a) => el.hasAttribute(a));
          if (named && !el.hasAttribute('role')) continue;
          retag(el, isTag(el, 'div') ? 'section' : 'bdi');
          n++;
        }
        return n ? `${n} plain tag${n > 1 ? 's' : ''} swapped (div to section, span to bdi)` : false;
      },
    },
    {
      id: 'banner',
      group: 'Neighbours',
      title: 'Banner on top',
      why: 'A cookie notice or announcement bar appears at the top of the page.',
      run() {
        const bar = document.createElement('div');
        bar.innerHTML = '<p>We have updated our terms.</p><a href="/whats-new">Read the update</a> <button type="button">Dismiss</button>';
        insert(document.body, bar, document.body.firstChild);
        return 'New bar with a link and a button';
      },
    },
    {
      id: 'widget',
      group: 'Neighbours',
      title: 'Chat widget',
      why: 'A help or chat button is added at the very end of the page.',
      run() {
        const box = document.createElement('div');
        box.innerHTML = '<a href="/help">Help centre</a> <button type="button">Chat with us</button>';
        insert(document.body, box, null);
        return 'New link and button at the end of the page';
      },
    },
    {
      id: 'sibling',
      group: 'Neighbours',
      title: 'New neighbour',
      why: 'A new element of the same kind is added just before this one.',
      run(t) {
        if (!up(t) || t === document.body || isTag(t, 'html', 'main', 'body', 'tr', 'thead', 'tbody', 'tfoot')) return false;
        if (isTag(t, 'td', 'th')) return false; // one extra cell in one row is a broken table, not a change
        // Never add things inside a label, button or link: that would change what it is called.
        const holder = holderOf(t);
        const twin = newcomer(holder || t);
        if (holder && isField(t)) {
          twin.append(newcomer(t), ' Something new');
        } else if (isField(t)) {
          twin.setAttribute('aria-label', 'Something new');
          twin.setAttribute('name', 'something_new');
        } else if (isTag(twin, 'input')) twin.setAttribute('value', 'Something new');
        else if (isTag(twin, 'img')) twin.setAttribute('alt', 'Something new');
        else twin.textContent = 'Something new';
        // For a field with its own label, the newcomer goes before the label.
        const label = !holder && t.labels && [...t.labels].find((l) => l.nextElementSibling === t);
        const anchor = holder || label || t;
        insert(anchor.parentNode, twin, anchor);
        return `Another ${name(holder || t)} now comes first`;
      },
    },
    {
      id: 'similar',
      group: 'Neighbours',
      title: 'Similar name',
      why: 'Something with a longer, similar name appears next to it: "Save" gets company from "Save settings".',
      run(t) {
        const holder = holderOf(t);
        const el = holder && !isTag(holder, 'label') ? holder : t;
        if (!el.matches('button, a[href], input, select, textarea, h1, h2, h3, h4, h5, h6, [role=button], [role=link], [role=tab], [role=menuitem]')) return false;
        const own = nameOf(el);
        if (!own || own.length > 60) return false;
        const longer = `${own} settings`;
        let twin = newcomer(el);
        if (isField(el)) {
          const label = document.createElement('label');
          label.append(`${longer} `, twin);
          twin = label;
        } else if (isTag(el, 'input')) twin.setAttribute(el.type === 'image' ? 'alt' : 'value', longer);
        else twin.textContent = longer;
        const anchor = el === t && holder ? holder : el;
        insert(anchor.parentNode, twin, anchor.nextSibling);
        return `A new ${name(el)} called "${longer}" comes after it`;
      },
    },
    {
      id: 'reorder',
      group: 'Neighbours',
      title: 'New order',
      why: 'The same things are shown in a different order.',
      run(t) {
        // Sort order of a list first. Otherwise, the order of the things around the element.
        const item = itemOf(t);
        if (item && !item.closest('thead') && peersOf(item).length) {
          const peers = peersOf(item);
          const last = !peers.some((p) => item.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING);
          if (last) move(item, item.parentNode, peers[0]);
          else move(item, item.parentNode, peers[peers.length - 1].nextSibling);
          return `${name(item)} moved to the ${last ? 'start' : 'end'} of the list`;
        }
        for (let el = t; el && el !== document.body && up(el); el = up(el)) {
          const kids = [...el.parentNode.children].filter((k) => !isTag(k, 'script', 'style', 'template'));
          if (kids.length < 2 || isTag(el, 'thead', 'tbody', 'tfoot', 'caption', 'legend', 'summary', 'td', 'th', 'tr')) continue;
          const last = kids[kids.length - 1] === el;
          move(el, el.parentNode, last ? kids[0] : null);
          return `${name(el)} moved to the ${last ? 'start' : 'end'} of its group`;
        }
        return false;
      },
    },
    {
      id: 'new-item',
      group: 'Neighbours',
      title: 'One more item',
      why: 'The list or table this belongs to gets a new entry at the top, as real data does.',
      run(t) {
        const item = itemOf(t);
        if (!item || !item.parentElement) return false;
        if (item.closest('thead, nav, [role=navigation], [role=menubar], [role=tablist]')) return false; // not data
        const peers = peersOf(item);
        const clone = stripIdentity(item.cloneNode(true));
        // Text shared by all items ("Add to cart") stays. Text unique to this item is new data.
        const controls = 'button, label, [role=button], a.button, a.btn, summary';
        const shared = (s) => peers.length > 0 && peers.every((p) => squash(p.textContent).includes(s));
        let counter = 0;
        for (const node of textNodes(clone)) {
          const inControl = node.parentElement !== clone && node.parentElement.closest(controls);
          if (inControl && !peers.length) continue;
          if (shared(squash(node.data))) continue;
          setTextRaw(node, `Fresh entry ${++counter}`);
        }
        const sharedAttr = (el, a) => peers.length === 0
          ? el.matches(controls)
          : peers.every((p) => [p, ...p.querySelectorAll('*')].some((x) => x.getAttribute(a) === el.getAttribute(a)));
        for (const el of [clone, ...clone.querySelectorAll('*')]) {
          for (const a of [...TEST_ID_ATTRS, 'href', 'src', 'alt', 'title', 'aria-label', 'name', 'value', 'placeholder', 'data-id', 'data-key']) {
            if (!el.hasAttribute(a) || sharedAttr(el, a)) continue;
            if (peers.length === 0 && ['name', 'placeholder'].includes(a)) continue;
            if (a === 'value' && /^(submit|button|reset|checkbox|radio)$/.test(el.type)) continue;
            el.setAttribute(a, a === 'href' ? '/fresh-entry' : `fresh-entry-${a}`);
          }
        }
        const first = item.parentElement.firstElementChild;
        const headerRow = isTag(first, 'tr') && first.querySelector('th') && !first.querySelector('td') ? first.nextElementSibling : first;
        insert(item.parentElement, clone, headerRow);
        return `A new ${name(item)} is now first in the list`;
      },
    },
    {
      id: 'hidden-copy',
      group: 'Neighbours',
      title: 'Hidden mobile copy',
      why: 'The header, menu or sidebar is rendered twice: once for desktop, once hidden for mobile.',
      run(t) {
        const host = [t, ...ancestors(t)].find((el) =>
          el.matches('nav, header, aside, footer, [role=navigation], [role=banner], [role=complementary], [role=contentinfo], [role=menubar]') && el !== t);
        if (!host) return false;
        const box = document.createElement('div');
        box.setAttribute('style', 'display:none');
        box.appendChild(stripIdentity(host.cloneNode(true)));
        insert(host.parentNode, box, host);
        return `A hidden second ${name(host)} sits before the visible one`;
      },
    },
    {
      id: 'icon',
      group: 'Content',
      title: 'Icon added',
      why: 'The text gets an icon next to it, so it moves into its own <span>.',
      run(t) {
        if (!isTag(t, 'button', 'a', 'label', 'li', 'h1', 'h2', 'h3', 'h4', 'summary', 'td', 'th', 'p', 'span', 'div') && !t.matches('[role=button],[role=tab],[role=menuitem],[role=link]')) return false;
        const own = [...t.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
        if (own.length !== 1) return false;
        const span = document.createElement('span');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('width', '12');
        svg.setAttribute('height', '12');
        wrap(own[0], span);
        insert(t, svg, span);
        return `Text of ${name(t)} is now in a <span> beside an <svg>`;
      },
    },
    {
      id: 'recase',
      group: 'Content',
      title: 'Different capitals',
      why: 'Copy style changes from "Sign In" to "Sign in", or the other way round.',
      run(t) {
        const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
        const title = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
        return rewriteCopy(t, (s) => {
          if (!/[a-z]/i.test(s)) return null;
          if (title(s) !== s) return title(s);
          return sentence(s) !== s ? sentence(s) : s.toUpperCase();
        }) || false;
      },
    },
    {
      id: 'reword',
      group: 'Content',
      title: 'Small wording change',
      why: 'A word is added to the label: "Sign in" becomes "Sign in now", "Email" becomes "Email (required)".',
      run(t) {
        const tail = isField(t) ? ' (required)' : closestUp(t, 'button, a, [role=button], [role=link], input') ? ' now' : ' (updated)';
        return rewriteCopy(t, (s) => (/[a-z0-9]/i.test(s) ? s + tail : null)) || false;
      },
    },
    {
      id: 'move-urls',
      group: 'Content',
      title: 'New URL scheme',
      why: 'Links and assets move under a new path, such as /en/login in place of /login.',
      run(t) {
        const chain = [t, ...ancestors(t)].filter((el) => ['href', 'src', 'action'].some((a) => el.hasAttribute(a)));
        if (!chain.length) return false;
        let n = 0;
        for (const el of all()) {
          for (const a of ['href', 'src', 'action']) {
            const v = el.getAttribute(a);
            if (!v || /^(#|data:|mailto:|tel:|javascript:|blob:)/i.test(v)) continue;
            const m = v.match(/^((?:[a-z]+:)?\/\/[^/]+)?(\/)?(.*)$/i);
            setAttr(el, a, `${m[1] || ''}${m[1] || m[2] ? '/' : ''}en/${m[3]}`);
            n++;
          }
        }
        return chain.some((el) => /(^|\/)en\//.test(el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('action') || '')) && n
          ? `${n} links and assets now live under /en/` : false;
      },
    },
    {
      id: 'translate',
      group: 'Content',
      title: 'Other language',
      optional: true,
      why: 'The page is shown in another language. Off by default, since many teams test one language only.',
      run() {
        const swap = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c.toLowerCase().charCodeAt(0) - 97 + 13) % 26 + (c < 'a' ? 65 : 97)));
        let n = 0;
        for (const node of textNodes(document.body)) { setText(node, swap(node.data)); n++; }
        for (const el of all()) for (const a of ['aria-label', 'placeholder', 'title', 'alt']) if (el.getAttribute(a)) { setAttr(el, a, swap(el.getAttribute(a))); n++; }
        return n ? 'All visible text replaced' : false;
      },
    },
  ];

  function setTextRaw(node, value) { node.data = value; } // for clones, which are removed as a whole

  // ---------------------------------------------------------------- judge
  const sameText = (a, b) => squash(a.textContent) === squash(b.textContent);
  const contains = (outer, inner) => ancestors(inner).includes(outer);

  /** Compare what a locator found with the element it was meant to find. */
  function judge(found) {
    const t = state.target;
    if (found.length === 0) return { verdict: 'lost', detail: 'finds nothing' };
    if (found.length > 1) return { verdict: 'ambiguous', detail: `matches ${found.length} elements` };
    const el = found[0];
    if (el === t) return { verdict: 'ok' };
    // Same words, one level further in (the <span> inside the button): a click still lands.
    if (contains(t, el) && squash(t.textContent) && sameText(t, el)) return { verdict: 'ok' };
    if (contains(el, t)) return { verdict: 'lost', detail: `finds the ${name(el)} around it, not the element` };
    const visible = (e) => e.getClientRects().length > 0;
    if (visible(t) && !visible(el)) return { verdict: 'lost', detail: `finds a hidden element: ${describe(el)}` };
    // Two buttons can both say "Remove". Then the row they sit in tells them apart.
    const item = describe(el) === describe(t) && itemOf(el);
    const words = item && item !== el ? textNodes(item).map((n) => squash(n.data)).find((s) => s !== squash(el.textContent)) : '';
    return { verdict: 'wrong', detail: `points at a different element: ${describe(el)}${words ? ` next to "${words.slice(0, 40)}"` : ''}` };
  }

  function describe(el) {
    const text = squash(el.getAttribute('aria-label') || textNodes(el).map((n) => n.data).join(' ') || el.getAttribute('alt') || el.getAttribute('value') || el.getAttribute('placeholder')).slice(0, 40);
    return `<${el.localName}>${text ? ` "${text}"` : ''}`;
  }

  // ---------------------------------------------------------------- suggestions
  const ROLES = {
    a: (e) => (e.hasAttribute('href') ? 'link' : null), button: 'button', textarea: 'textbox', nav: 'navigation', main: 'main', img: 'img',
    h1: 'heading', h2: 'heading', h3: 'heading', h4: 'heading', h5: 'heading', h6: 'heading', li: 'listitem', ul: 'list', ol: 'list',
    table: 'table', tr: 'row', td: 'cell', th: 'columnheader', article: 'article', option: 'option', dialog: 'dialog', progress: 'progressbar',
    select: (e) => (e.multiple || e.size > 1 ? 'listbox' : 'combobox'),
    input: (e) => ({ checkbox: 'checkbox', radio: 'radio', range: 'slider', number: 'spinbutton', search: 'searchbox', submit: 'button', button: 'button', reset: 'button', image: 'button', text: 'textbox', email: 'textbox', tel: 'textbox', url: 'textbox' })[e.type] || null,
  };
  const roleOf = (el) => {
    const explicit = squash(el.getAttribute('role')).split(' ')[0];
    if (explicit) return explicit;
    const r = ROLES[el.localName];
    return typeof r === 'function' ? r(el) : r || null;
  };
  const labelOf = (el) => {
    const byId = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
      .map((id) => rootOf(el).getElementById && rootOf(el).getElementById(id)).filter(Boolean).map((e) => squash(e.textContent)).join(' ');
    return byId || squash(el.getAttribute('aria-label')) || squash([...(el.labels || [])].map((l) => {
      const c = l.cloneNode(true);
      c.querySelectorAll('input,select,textarea').forEach((x) => x.remove());
      return c.textContent;
    }).join(' '));
  };
  const nameOf = (el) => labelOf(el) || (isField(el) ? squash(el.getAttribute('placeholder')) : '') ||
    (isTag(el, 'input') ? squash(el.getAttribute('value') || el.getAttribute('alt')) : '') || squash(el.getAttribute('alt')) ||
    (isField(el) ? '' : squash(textNodes(el).map((n) => n.data).join(' ')));

  /**
   * Good ways to find the target, best habits first. Each is a chain of [method, ...args].
   * These are only guesses: the caller must check that each one really finds the target.
   */
  function candidates(testIdAttribute) {
    const t = state.target;
    const list = [];
    const role = roleOf(t);
    const label = nameOf(t);
    const short = label && label.length <= 60;
    const direct = [];
    const testId = t.getAttribute(testIdAttribute || 'data-testid');
    if (role && short) direct.push([['getByRole', role, { name: label }]]);
    if (isField(t) && labelOf(t)) direct.push([['getByLabel', labelOf(t)]]);
    if (testId) direct.push([['getByTestId', testId]]);
    if (isField(t) && t.getAttribute('placeholder')) direct.push([['getByPlaceholder', t.getAttribute('placeholder')]]);
    if (t.getAttribute('alt')) direct.push([['getByAltText', t.getAttribute('alt')]]);
    if (['listitem', 'row', 'article'].includes(role)) {
      const key = textNodes(t)[0] && squash(textNodes(t)[0].data);
      if (key && key.length <= 60) direct.push([['getByRole', role], ['filter', { hasText: key }]]);
    }
    if (!isField(t) && short && !['button', 'link'].includes(role)) direct.push([['getByText', label]]);
    list.push(...direct);
    // The same, but looked for inside a landmark, a row or a named region.
    for (const a of ancestors(t)) {
      if (a === document.body) break;
      const scopes = [];
      const aTest = a.getAttribute(testIdAttribute || 'data-testid');
      if (aTest) scopes.push(['getByTestId', aTest]);
      const aRole = roleOf(a);
      if (['navigation', 'main', 'dialog', 'banner', 'contentinfo', 'complementary', 'search', 'form'].includes(aRole)) {
        scopes.push(labelOf(a) ? ['getByRole', aRole, { name: labelOf(a) }] : ['getByRole', aRole]);
      }
      if (['listitem', 'row', 'article'].includes(aRole)) {
        const headline = a.querySelector('h1,h2,h3,h4,h5,h6,th,strong,b,a,td');
        const plain = textNodes(a).find((n) => !t.contains(n) && !(n.parentElement !== a && n.parentElement.closest('button')));
        const key = headline && !headline.contains(t) && !t.contains(headline) && squash(headline.textContent) || (plain ? squash(plain.data) : '');
        if (key && key.length <= 60) scopes.push([['getByRole', aRole], ['filter', { hasText: key }]]);
      }
      for (const s of scopes) {
        const scope = Array.isArray(s[0]) ? s : [s];
        for (const d of direct) list.push([...scope, ...d]);
        if (role && !direct.length) list.push([...scope, ['getByRole', role]]);
      }
      if (list.length > 24) break;
    }
    if (role && !short) list.push([['getByRole', role]]);
    const id = t.getAttribute('id');
    if (id && !looksGenerated(id)) list.push([['locator', `#${CSS.escape(id)}`]]);
    const field = t.getAttribute('name');
    if (isField(t) && field) list.push([['locator', `${t.localName}[name=${JSON.stringify(field)}]`]]);
    const seen = new Set();
    return list.filter((c) => { const k = JSON.stringify(c); return seen.has(k) ? false : seen.add(k); });
  }

  const api = {
    list: () => quakes.map(({ id, group, title, why, optional }) => ({ id, group, title, why, optional: !!optional })),
    setTarget(el) { undo(); state.target = el; },
    get target() { return state.target; },
    apply(id) {
      undo();
      const quake = quakes.find((q) => q.id === id);
      let note = false;
      try {
        note = quake.run(state.target);
      } catch (e) {
        undo();
        return { applied: false, error: String(e && e.message || e) };
      }
      if (!note) { undo(); return { applied: false }; }
      return { applied: true, note };
    },
    undo, judge, candidates, describe, looksGenerated,
  };
  return api;
}

if (typeof module !== 'undefined') module.exports = { installDomquake };
