/*! KRAG Translate 2.0.0 | MIT | https://translate.krag.lk */
(() => {
  'use strict';
  if (!('customElements' in window) || customElements.get('krag-translate')) return;

  const here = document.currentScript?.src;
  const pageLang = () => (document.querySelector('krag-translate[page]')?.getAttribute('page') || PAGE).toLowerCase();
  // Google changes <html lang> while it translates, so the first value is kept.
  const PAGE = (document.documentElement.lang || 'en').split('-')[0];

  /* ---------- names, flags ---------- */
  // Browsers don't know these, or give a long form.
  const NAMES = { si: 'සිංහල', 'zh-cn': '简体中文', 'zh-tw': '繁體中文' };
  const name = (code) => {
    if (NAMES[code.toLowerCase()]) return NAMES[code.toLowerCase()];
    try {
      const n = new Intl.DisplayNames([code], { type: 'language', fallback: 'none' }).of(code);
      if (n) return n[0].toLocaleUpperCase(code) + n.slice(1);
    } catch { /* not a code this browser knows */ }
    return code;
  };
  // A flag is a country, not a language. These are the usual picks, and flags="ta:in" changes one.
  const FLAGS = { en: 'gb', si: 'lk', ta: 'lk', hi: 'in', ar: 'sa', fr: 'fr', de: 'de', es: 'es', it: 'it', pt: 'pt', ru: 'ru', nl: 'nl', ja: 'jp', ko: 'kr', 'zh-cn': 'cn' };

  /* ---------- Google ---------- */
  // Google remembers the choice in a cookie called googtrans, such as "/en/si".
  const chosen = () => decodeURIComponent(document.cookie.match(/(?:^|; )googtrans=([^;]*)/)?.[1] || '').split('/')[2] || '';
  const forget = () => {
    // It writes the cookie for the site and for its parent domains.
    const parts = location.hostname.split('.');
    const domains = ['', ...parts.map((_, i) => parts.slice(i).join('.'))];
    for (const d of domains) document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
  };
  const wait = (find, ms = 15000) => new Promise((done, fail) => {
    const end = Date.now() + ms;
    (function look() {
      const found = find();
      if (found) done(found); else if (Date.now() > end) fail(new Error('Google Translate did not load')); else setTimeout(look, 60);
    })();
  });
  let loading;
  const google = () => loading ??= new Promise((done, fail) => {
    const box = document.createElement('div');
    box.id = 'krag-translate-google';
    const style = document.createElement('style');
    // Hides Google's own bar and pop-up, and stops the bar from pushing the page down.
    style.textContent = '#krag-translate-google,iframe.skiptranslate,#goog-gt-tt,.goog-te-balloon-frame{display:none!important}html.translated-ltr body,html.translated-rtl body{top:0!important}';
    document.head.append(style);
    document.body.append(box);
    window.kragTranslateReady = () => {
      new window.google.translate.TranslateElement({ pageLanguage: pageLang(), autoDisplay: false }, box.id);
      wait(() => { const s = box.querySelector('select'); return s?.options.length > 1 && s; }).then(done, fail);
    };
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=kragTranslateReady';
    script.onerror = () => { loading = undefined; box.remove(); style.remove(); fail(new Error('Google Translate did not load')); };
    document.head.append(script);
  });

  /* ---------- what the page can use ---------- */
  let current = chosen() || PAGE;
  const tell = (lang) => { current = lang; document.dispatchEvent(new CustomEvent('krag-translate', { detail: { lang } })); };
  const api = {
    get lang() { return current; },
    async set(lang) {
      if (lang === current) return;
      if (lang === pageLang()) {
        // Reloading is the only sure way back to the writer's own words.
        forget();
        location.reload();
        return;
      }
      const select = await google();
      const option = [...select.options].find((o) => o.value.toLowerCase() === lang.toLowerCase());
      if (!option) throw new Error(`Google Translate has no language "${lang}"`);
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(() => /\btranslated-(ltr|rtl)\b/.test(document.documentElement.className));
      tell(lang);
    },
  };
  window.KragTranslate = api;

  /* ---------- the switcher ---------- */
  const css = `
    :host{display:inline-block;font:inherit;color:inherit;position:relative;--_line:var(--kt-line,color-mix(in srgb,currentColor 35%,transparent));--_bg:var(--kt-background,Canvas);--_fg:var(--kt-color,CanvasText);--_on:var(--kt-accent,color-mix(in srgb,currentColor 12%,transparent))}
    :host([hidden]){display:none}
    button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;display:inline-flex;align-items:center;gap:.55em;min-height:44px;text-align:start}
    button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
    img{width:1.45em;height:1.09em;object-fit:cover;border-radius:2px;flex:none}
    .open{padding:0 .9em;border:1px solid var(--_line);border-radius:var(--kt-radius,8px);background:var(--_bg);color:var(--_fg)}
    .open::after{content:"";width:.45em;height:.45em;border:solid;border-width:0 .13em .13em 0;transform:translateY(-.12em) rotate(45deg);margin-inline-start:.25em}
    .open[aria-expanded=true]::after{transform:translateY(.1em) rotate(225deg)}
    ul{list-style:none;margin:0;padding:0}
    .menu ul{position:absolute;z-index:var(--kt-layer,1000);inset-inline-start:0;top:calc(100% + 6px);min-width:100%;max-height:min(60vh,420px);overflow:auto;padding:6px;background:var(--_bg);color:var(--_fg);border:1px solid var(--_line);border-radius:var(--kt-radius,8px);box-shadow:0 8px 24px rgb(0 0 0/.16)}
    .menu ul[hidden]{display:none}
    .menu ul.up{top:auto;bottom:calc(100% + 6px)}.menu ul.end{inset-inline-start:auto;inset-inline-end:0}
    .menu li button,.list li button{width:100%;padding:0 .75em;border-radius:calc(var(--kt-radius,8px) - 3px);white-space:nowrap}
    li button:hover,li button[aria-current=true]{background:var(--_on)}
    li button[aria-current=true]{font-weight:700}
    .text ul{display:flex;flex-wrap:wrap;gap:0 1.1em}
    .text li button:hover{background:none;text-decoration:underline;text-underline-offset:.25em}
    .text li button[aria-current=true]{background:none;text-decoration:underline;text-decoration-thickness:.13em;text-underline-offset:.25em}
    .busy{opacity:.6;cursor:progress}
    p{margin:.4em 0 0;font-size:.85em}p:empty{display:none}`;

  customElements.define('krag-translate', class extends HTMLElement {
    static observedAttributes = ['languages', 'look', 'flags', 'page'];
    #root = this.attachShadow({ mode: 'open' });
    #heard = () => this.#mark();
    #outside = (e) => { if (!e.composedPath().includes(this)) this.#open(false); };

    connectedCallback() {
      // Google must not translate the names of the languages.
      this.translate = false;
      this.classList.add('notranslate');
      document.addEventListener('krag-translate', this.#heard);
      document.addEventListener('pointerdown', this.#outside);
      this.#draw();
      // Somebody chose a language on an earlier page.
      if (chosen() && chosen() !== pageLang()) google().catch(() => this.#say());
    }
    disconnectedCallback() {
      document.removeEventListener('krag-translate', this.#heard);
      document.removeEventListener('pointerdown', this.#outside);
    }
    attributeChangedCallback() { if (this.isConnected) this.#draw(); }

    get #codes() {
      const codes = (this.getAttribute('languages') || '').split(/[\s,]+/).filter((c) => /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(c));
      // The page's own language is always there, or nobody could get back.
      return [...new Set(codes.some((c) => c.toLowerCase() === pageLang()) ? codes : [pageLang(), ...codes])];
    }
    #flag(code) {
      if (!this.hasAttribute('flags')) return null;
      const own = Object.fromEntries((this.getAttribute('flags') || '').split(/[\s,]+/).filter(Boolean).map((p) => p.split(':')));
      const country = (own[code] || FLAGS[code.toLowerCase()] || '').toLowerCase();
      if (!/^[a-z]{2}$/.test(country)) return null;
      const img = document.createElement('img');
      img.alt = '';
      img.src = new URL(`flags/${country}.svg`, here || document.baseURI);
      img.onerror = () => img.remove();
      return img;
    }
    #button(code) {
      const b = document.createElement('button');
      b.type = 'button';
      const text = document.createElement('span');
      text.lang = code;
      text.textContent = name(code);
      b.append(...[this.#flag(code), text].filter(Boolean));
      return b;
    }
    #draw() {
      const look = ['menu', 'list', 'text'].includes(this.getAttribute('look')) ? this.getAttribute('look') : 'menu';
      const nav = document.createElement('div');
      nav.className = look;
      nav.setAttribute('role', 'group');
      nav.setAttribute('aria-label', this.getAttribute('label') || 'Language');
      const list = document.createElement('ul');
      for (const code of this.#codes) {
        const li = document.createElement('li'), b = this.#button(code);
        b.dataset.code = code;
        b.addEventListener('click', () => this.#choose(code));
        li.append(b);
        list.append(li);
      }
      if (look === 'menu') {
        list.hidden = true;
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'open';
        open.setAttribute('aria-expanded', 'false');
        open.addEventListener('click', () => this.#open(list.hidden));
        nav.append(open);
        nav.addEventListener('keydown', (e) => this.#keys(e));
      }
      const problem = document.createElement('p');
      problem.setAttribute('role', 'status');
      nav.append(list, problem);
      const style = document.createElement('style');
      style.textContent = css;
      this.#root.replaceChildren(style, nav);
      this.#mark();
    }
    #mark() {
      for (const b of this.#root.querySelectorAll('li button')) b.setAttribute('aria-current', String(b.dataset.code.toLowerCase() === current.toLowerCase()));
      const open = this.#root.querySelector('.open');
      if (open) open.replaceChildren(...this.#button(current).childNodes);
    }
    #open(yes) {
      const open = this.#root.querySelector('.open'), list = this.#root.querySelector('ul');
      if (!open || list.hidden === !yes) return;
      list.hidden = !yes;
      open.setAttribute('aria-expanded', String(yes));
      if (!yes) return;
      list.classList.remove('up', 'end');
      const box = list.getBoundingClientRect(), top = open.getBoundingClientRect().top;
      list.classList.toggle('up', box.bottom > innerHeight && top > box.height);
      list.classList.toggle('end', box.right > document.documentElement.clientWidth);
    }
    #keys(e) {
      const all = [...this.#root.querySelectorAll('li button')], at = all.indexOf(this.#root.activeElement);
      const list = this.#root.querySelector('ul');
      if (e.key === 'Escape' && !list.hidden) { this.#open(false); this.#root.querySelector('.open').focus(); return; }
      const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.#open(true);
      all[(to + all.length) % all.length].focus();
    }
    async #choose(code) {
      const nav = this.#root.querySelector('div');
      this.#say('');
      this.#open(false);
      this.#root.querySelector('.open')?.focus();
      nav.classList.add('busy');
      try { await api.set(code); } catch { this.#say(); }
      nav.classList.remove('busy');
    }
    #say(text = this.getAttribute('problem') || 'Translation is not available right now.') { this.#root.querySelector('p').textContent = text; }
  });
})();
