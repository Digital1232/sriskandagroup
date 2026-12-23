 for (() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;

  document.body.classList.add('loaded');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* Theme switch (dark / light), remembered across visits */
  const sw = $('#themeSwitch'), meta = $('meta[name=theme-color]');
  const syncSwitch = t => {
    const light = t === 'light';
    sw.setAttribute('aria-checked', String(light));
    sw.title = light ? 'Switch to dark mode' : 'Switch to light mode';
    sw.setAttribute('aria-label', 'Light appearance');
    $('.theme-switch__label', sw).textContent = 'Light appearance';
    if (meta) meta.content = light ? '#FBF9F5' : '#18233F';
  };
  const setTheme = t => {
    root.classList.add('theme-anim');
    root.setAttribute('data-theme', t);
    syncSwitch(t);
    try { localStorage.setItem('ss-theme', t); } catch (e) {}
    clearTimeout(setTheme.t);
    setTheme.t = setTimeout(() => root.classList.remove('theme-anim'), 650);
  };
  syncSwitch(root.getAttribute('data-theme'));
  sw.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'));
  // follow the OS setting until the visitor picks one themselves
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', e => {
    try { if (localStorage.getItem('ss-theme')) return; } catch (_) {}
    root.setAttribute('data-theme', e.matches ? 'light' : 'dark'); syncSwitch(root.getAttribute('data-theme'));
  });

  /* Nav: scrolled state, progress bar, active link */
  const nav = $('#nav'), bar = $('#progress');
  const links = $$('.nav__links a[href^="#"]:not(.btn)');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const onScroll = () => {
    const y = scrollY, h = root.scrollHeight - innerHeight;
    nav.classList.toggle('is-scrolled', y > 40);
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    let cur = null;
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .35) cur = s; });
    links.forEach(a => a.classList.toggle('is-current', cur && a.getAttribute('href') === '#' + cur.id));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu: semantics, scroll lock and keyboard access. */
  const menu = $('#navLinks'), toggle = $('#navToggle');
  const mobile = matchMedia('(max-width: 860px)');
  const setBackground = on => {
    $('main').inert = on;
    $('.footer').inert = on;
    $('.wa-float').inert = on;
  };
  const focusables = el => $$('a[href],button:not([disabled]),[tabindex="0"]', el).filter(x => x.getClientRects().length && !x.inert);
  const trapFocus = (e, el) => {
    if (e.key !== 'Tab') return;
    const list = focusables(el), first = list[0], last = list[list.length - 1];
    if (!first) return;
    if (!list.includes(document.activeElement)) { e.preventDefault(); first.focus(); return; }
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const setMenu = (open, returnFocus = false) => {
    open = open && mobile.matches;
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.inert = mobile.matches && !open;
    setBackground(open);
    if (open) requestAnimationFrame(() => $('a', menu).focus());
    else if (returnFocus) toggle.focus();
  };
  toggle.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open'), true));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  menu.addEventListener('click', e => { if (e.target === menu) setMenu(false, true); });
  menu.addEventListener('transitionend', e => {
    if (e.target === menu && e.propertyName === 'opacity' && document.body.classList.contains('nav-open')) $('a', menu).focus();
  });
  mobile.addEventListener('change', () => setMenu(false));
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('nav-open')) return;
    if (e.key === 'Escape') setMenu(false, true);
    else trapFocus(e, nav);
  });
  setMenu(false);

  /* Process tabs */
  const tabs = $$('.tab'), ink = $('.tabs__ink'), phases = $$('.phase');
  if (tabs.length && ink) {
  const moveInk = t => { ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft - 6}px)`; };
  const setPhase = i => {
    tabs.forEach((t, k) => {
      t.classList.toggle('is-active', k === i);
      t.id = 'phase-tab-' + k;
      t.setAttribute('aria-controls', 'phase-panel-' + k);
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    phases.forEach((p, k) => {
      p.classList.toggle('is-active', k === i);
      p.id = 'phase-panel-' + k;
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', 'phase-tab-' + k);
      p.tabIndex = 0;
      p.hidden = k !== i;
      if (k === i) $$('li', p).forEach((li, n) => { li.style.animation = 'none'; li.offsetHeight; li.style.animation = ''; li.style.animationDelay = n * 60 + 'ms'; });
    });
    moveInk(tabs[i]);
  };
  $('.tabs').setAttribute('aria-label', 'Project delivery phases');
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setPhase(i));
    t.addEventListener('keydown', e => {
      let next;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { e.preventDefault(); setPhase(next); tabs[next].focus(); }
    });
  });
  addEventListener('resize', () => moveInk($('.tab.is-active')));
  addEventListener('load', () => moveInk($('.tab.is-active')));
  document.fonts && document.fonts.ready.then(() => moveInk($('.tab.is-active')));
  setPhase(0);
  }

  /* Gallery filter + load more */
  const items = $$('.g'), more = $('#loadMore'), STEP = 16;
  if (items.length && more) {
  let filter = 'all', limit = STEP;
  const grid = $('#gallery');
  const count = document.createElement('p');
  count.className = 'gallery__count';
  count.setAttribute('role', 'status');
  grid.before(count);
  const paint = animate => {
    let n = 0;
    items.forEach(it => {
      const match = filter === 'all' || it.dataset.cat === filter;
      const wasOff = it.classList.contains('is-clipped') || it.classList.contains('is-hidden');
      it.classList.toggle('is-hidden', !match);
      if (match) n++;
      const clipped = match && n > limit;
      it.classList.toggle('is-clipped', clipped);
      it.classList.toggle('is-new', animate && match && !clipped && wasOff);
    });
    return n;
  };
  // true when the visible tiles leave empty cells in the grid
  const hasHoles = () => {
    const vis = items.filter(i => !i.classList.contains('is-hidden') && !i.classList.contains('is-clipped'));
    if (!vis.length || !grid) return false;
    const cs = getComputedStyle(grid), cols = cs.gridTemplateColumns.split(' ').length;
    const rowH = parseFloat(cs.gridAutoRows), gap = parseFloat(cs.rowGap) || 0;
    const top = grid.getBoundingClientRect().top;
    const bottom = Math.max(...vis.map(i => i.getBoundingClientRect().bottom));
    const rows = Math.round((bottom - top + gap) / (rowH + gap));
    const colW = (grid.clientWidth + gap) / cols;
    const cells = vis.reduce((s, i) => { const r = i.getBoundingClientRect(); return s + Math.round((r.width + gap) / colW) * Math.round((r.height + gap) / (rowH + gap)); }, 0);
    return cells !== rows * cols;
  };
  const renderGallery = (animate = false) => {
    items.forEach(i => (i.style.gridColumn = ''));
    const base = limit;
    let n = paint(animate);
    // pick the nearest page size that fills complete rows
    if (n > limit && hasHoles()) {
      const tries = [];
      for (let d = 1; d <= 12; d++) { tries.push(base + d); if (base - d >= 8) tries.push(base - d); }
      let found = false;
      for (const l of tries) { limit = l; n = paint(animate); if (n <= limit || !hasHoles()) { found = true; break; } }
      if (!found) { limit = base; n = paint(animate); }
    }
    // still a ragged last row: stretch the last tile across the empty cells
    if (hasHoles()) {
      const vis = items.filter(i => !i.classList.contains('is-hidden') && !i.classList.contains('is-clipped'));
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      for (const last of vis.slice(-2).reverse()) {
        let span = last.classList.contains('g--wide') ? 2 : 1;
        while (hasHoles() && span < cols) last.style.gridColumn = 'span ' + ++span;
        if (!hasHoles()) break;
        last.style.gridColumn = '';
      }
    }
    more.parentElement.hidden = n <= limit;
    count.textContent = `Showing ${Math.min(n, limit)} of ${n} photos`;
  };
  const chips = $$('#filters .chip');
  const applyFilter = (f, animate = true) => {
    const c = chips.find(x => x.dataset.filter === f);
    if (!c) return false;
    chips.forEach(x => {
      x.classList.toggle('is-active', x === c);
      x.setAttribute('aria-pressed', String(x === c));
    });
    filter = f; limit = STEP;
    items.forEach(i => i.classList.add('is-clipped'));
    renderGallery(animate);
    return true;
  };
  chips.forEach(c => {
    c.setAttribute('aria-pressed', String(c.classList.contains('is-active')));
    c.addEventListener('click', () => {
      applyFilter(c.dataset.filter);
      history.replaceState(null, '', c.dataset.filter === 'all' ? location.pathname : '#' + c.dataset.filter);
    });
  });
  more.addEventListener('click', () => {
    const next = items.find(i => !i.classList.contains('is-hidden') && i.classList.contains('is-clipped'));
    limit += STEP; renderGallery(true);
    if (more.parentElement.hidden && next) next.focus({ preventScroll: true });
  });
  renderGallery();

  /* Deep links: projects.html#escrow and the "View photos" buttons open a filtered gallery */
  const gallerySec = $('#gallery-section');
  const goTo = (f, behavior = reduced.matches ? 'instant' : 'smooth') => { if (applyFilter(f) && gallerySec) gallerySec.scrollIntoView({ behavior }); };
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => { goTo(b.dataset.goto); history.replaceState(null, '', '#' + b.dataset.goto); }));
  const fromHash = () => { const f = location.hash.slice(1); if (f) goTo(f, 'instant'); };
  fromHash();
  addEventListener('hashchange', fromHash);

  /* Photo viewer: keyboard activation, focus trap and return focus. */
  const lb = $('#lightbox');
  if (lb) {
    const lbImg = $('img', lb), lbCap = $('figcaption', lb), closeButton = $('.lightbox__close', lb);
    const counter = document.createElement('span');
    counter.className = 'lightbox__counter'; lb.append(counter);
    lb.addEventListener('transitionend', e => {
      if (e.target === lb && e.propertyName === 'opacity' && lb.classList.contains('is-open')) closeButton.focus({ preventScroll: true });
    });
    let idx = 0, opener = null;
    const visible = () => items.filter(i => !i.classList.contains('is-hidden'));
    const show = i => {
      const list = visible(); idx = (i + list.length) % list.length;
      const it = list[idx], img = $('img', it);
      lbImg.src = img.src; lbImg.alt = img.alt;
      lbCap.replaceChildren(document.createTextNode($('b', it).textContent));
      const detail = document.createElement('small');
      detail.textContent = $('figcaption span', it).textContent;
      lbCap.append(detail);
      counter.textContent = `${idx + 1} / ${list.length}`;
    };
    const setViewerBackground = open => {
      [...$('main').children].forEach(el => { if (el !== lb) el.inert = open; });
      nav.inert = open; $('.footer').inert = open; $('.wa-float').inert = open;
    };
    items.forEach(it => {
      it.tabIndex = 0;
      it.setAttribute('role', 'button');
      it.setAttribute('aria-label', 'View photo: ' + $('img', it).alt);
      it.setAttribute('aria-haspopup', 'dialog');
      const open = () => {
        opener = it; show(visible().indexOf(it));
        lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open'); setViewerBackground(true);
        requestAnimationFrame(() => closeButton.focus({ preventScroll: true }));
      };
      it.addEventListener('click', open);
      it.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
    const close = () => {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open'); setViewerBackground(false);
      if (opener) opener.focus({ preventScroll: true });
    };
    closeButton.addEventListener('click', close);
    $('.lightbox__prev', lb).addEventListener('click', () => show(idx - 1));
    $('.lightbox__next', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
      trapFocus(e, lb);
    });
  }
  }

  /* Enquiry form → email or WhatsApp */
  const form = $('#enquiry');
  if (form) {
  const status = $('#formStatus');
  const name = form.elements.name, phone = form.elements.phone;
  const validate = () => {
    name.setCustomValidity(name.value.trim() ? '' : 'Please enter your name.');
    const digits = phone.value.replace(/\D/g, '');
    phone.setCustomValidity(digits.length >= 7 && digits.length <= 15 ? '' : 'Please enter a valid phone number with 7 to 15 digits.');
    return form.reportValidity();
  };
  [name, phone].forEach(input => input.addEventListener('input', () => input.setCustomValidity('')));
  const compose = () => {
    const d = Object.fromEntries(new FormData(form));
    return `New enquiry from website\n\nName: ${d.name}\nPhone: ${d.phone}\nEmail: ${d.email || '-'}\nProject type: ${d.type}\nLocation: ${d.location || '-'}\n\n${d.message || ''}`;
  };
  form.elements.started && (form.elements.started.value = Date.now());
  const sendBtn = $('#sendForm'), sendLabel = sendBtn ? sendBtn.innerHTML : '';
  const setStatus = (msg, kind) => { status.textContent = msg; status.dataset.kind = kind || ''; };
  const sentFlag = new URLSearchParams(location.search).get('sent');
  if (sentFlag === '1') setStatus('Thank you! Your enquiry has been sent. Our team will get back to you shortly.', 'ok');
  if (sentFlag === '0') setStatus('Sorry, your enquiry could not be sent. Please call or WhatsApp us on +91 89807 24568.', 'error');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate()) return;
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; setStatus('', '');
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({ ok: false, message: 'Sorry, something went wrong. Please call or WhatsApp us on +91 89807 24568.' }));
      setStatus(data.message, data.ok ? 'ok' : 'error');
      if (data.ok) { form.reset(); form.elements.started.value = Date.now(); }
    } catch {
      setStatus('Could not reach the server. Please check your connection, or WhatsApp us on +91 89807 24568.', 'error');
    } finally {
      sendBtn.disabled = false; sendBtn.innerHTML = sendLabel;
    }
  });
  $('#sendWa').addEventListener('click', () => {
    if (!validate()) return;
    status.textContent = 'Continue in WhatsApp to review and send your enquiry. Your message has not been sent from this page.';
    window.open(`https://wa.me/918980724568?text=${encodeURIComponent(compose())}`, '_blank', 'noopener');
  });
  }
})();

/* Smooth page-to-page transition for internal links */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    // internal pages: clean addresses (/about), old .html links, or the home page
    if (url.origin !== location.origin || !(/\.html$|\/$/.test(url.pathname) || !/\.[a-z0-9]+$/i.test(url.pathname))) return;
    if (url.pathname === location.pathname) return; // same page (hash links scroll normally)
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => (location.href = url.href), 300);
  });
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('is-leaving'); });
})();

/* Footer: a gold light follows the cursor and lights up the wordmark */
(() => {
  const footer = document.querySelector('.footer');
  const mark = footer && footer.querySelector('.footer__mark');
  if (!footer || !matchMedia('(hover: hover)').matches) return;
  let ev = null, raf = 0;
  const paint = () => {
    raf = 0;
    const f = footer.getBoundingClientRect();
    footer.style.setProperty('--fx', ev.clientX - f.left + 'px');
    footer.style.setProperty('--fy', ev.clientY - f.top + 'px');
    if (mark) {
      const m = mark.getBoundingClientRect();
      mark.style.setProperty('--mx', ev.clientX - m.left + 'px');
      mark.style.setProperty('--my', ev.clientY - m.top + 'px');
    }
  };
  footer.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    ev = e;
    footer.classList.add('is-lit');
    if (!raf) raf = requestAnimationFrame(paint);
  });
  footer.addEventListener('pointerleave', () => footer.classList.remove('is-lit'));
})();

/* Scroll reveal: sections, headings and grid items ease in as they enter view */
(() => {
  const all = s => [...document.querySelectorAll(s)];
  const showAll = () => all('.reveal').forEach(e => e.classList.add('is-in'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { showAll(); return; }

  const skip = el => !!el.closest('.hero, .marquee, .nav, .wa-float, .lightbox, .form__hp') || el.matches('script, style, template, [hidden]');
  const tag = (el, kind) => {
    if (!el || skip(el)) return;
    el.classList.add('reveal');
    if (kind) el.dataset.rv = kind;
  };
  const isGrid = el => /grid/.test(getComputedStyle(el).display);

  // 1. Grid items reveal one by one, staggered across the row
  all('main section .container *, footer .container > *').forEach(el => {
    if (skip(el) || el.children.length < 2 || !isGrid(el) || el.closest('[data-rv="item"]')) return;
    el.classList.toggle('reveal', false);
    [...el.children].forEach((c, i) => {
      tag(c, 'item');
      c.style.setProperty('--rv-d', (i % 6) * 90 + 'ms');
    });
  });
  // 2. Each remaining block inside a section's container
  all('main section .container > *').forEach(el => {
    if (el.querySelector('[data-rv="item"]')) return;
    // A heading block cascades its own lines rather than moving as one piece
    if (el.querySelector(':scope > .h2, :scope > .kicker')) {
      el.classList.toggle('reveal', false);
      [...el.children].forEach(c => tag(c));
      return;
    }
    tag(el);
  });
  // 3. Headings get a masked rise
  all('.h2, .page-hero__title').forEach(el => tag(el, 'title'));
  // 4. Siblings cascade: kicker, then heading, then text
  all('.reveal:not([data-rv="item"])').forEach(el => {
    const sibs = [...el.parentElement.children].filter(s => s.classList.contains('reveal'));
    el.style.setProperty('--rv-d', Math.min(sibs.indexOf(el), 4) * 90 + 'ms');
  });

  document.documentElement.classList.add('js-reveal');

  const countUp = b => {
    const end = +b.dataset.count, t0 = performance.now(), dur = 1500;
    const step = t => {
      const p = Math.min((t - t0) / dur, 1);
      b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // Once played, hand the element back to its normal styles so hover effects work
  const settle = el => {
    const delay = parseFloat(el.style.getPropertyValue('--rv-d')) || 0;
    setTimeout(() => {
      el.classList.add('rv-done');
      el.classList.toggle('reveal', false);
      el.classList.toggle('is-in', false);
      el.style.removeProperty('--rv-d');
    }, 1900 + delay);
  };
  const play = el => {
    el.classList.add('is-in');
    el.querySelectorAll('[data-count]').forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
    settle(el);
  };
  // A masked heading has no visible area yet, so watch its parent instead
  const watch = new Map();
  all('.reveal').forEach(el => {
    const t = el.dataset.rv === 'title' ? el.parentElement : el;
    if (!watch.has(t)) watch.set(t, []);
    watch.get(t).push(el);
  });
  const fire = t => {
    (watch.get(t) || []).forEach(play);
    watch.delete(t);
    io.unobserve(t);
  };
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) fire(e.target);
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
  watch.forEach((_, t) => io.observe(t));
  // Safety net for fast flings and anchor jumps: anything already scrolled past shows at once
  let ticking = false;
  const sweep = () => {
    ticking = false;
    const limit = innerHeight * 0.92;
    [...watch.keys()].forEach(t => { if (t.getBoundingClientRect().top < limit) fire(t); });
    if (!watch.size) removeEventListener('scroll', onScroll);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('load', sweep);
  addEventListener('beforeprint', showAll);
})();
