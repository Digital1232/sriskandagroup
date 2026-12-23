(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;

  /* Preloader */
  const done = () => document.body.classList.add('loaded');
  window.addEventListener('load', () => setTimeout(done, 350));
  setTimeout(done, 2500); // safety net

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* Theme switch (dark / light), remembered across visits */
  const sw = $('#themeSwitch'), meta = $('meta[name=theme-color]');
  const syncSwitch = t => {
    const light = t === 'light';
    sw.setAttribute('aria-checked', String(light));
    sw.title = light ? 'Switch to dark mode' : 'Switch to light mode';
    $('.theme-switch__label', sw).textContent = light ? 'Dark mode' : 'Light mode';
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

  /* Mobile menu */
  $('#navToggle').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('nav-open')));

  /* Reveal on scroll (staggered within a parent) */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const sibs = $$('.reveal', e.target.parentElement);
      e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 6) * 80 + 'ms';
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* Counters */
  const co = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || '';
      const t0 = performance.now(), dur = 1600;
      const tick = t => {
        const p = Math.min((t - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v + (p === 1 ? suf : '');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      co.unobserve(el);
    });
  }, { threshold: .6 });
  $$('[data-count]').forEach(el => co.observe(el));

  /* Hero & CTA parallax */
  const heroBg = $('.hero__bg, .page-hero__bg'), ctaBg = $('.cta__bg'), cta = $('.cta');
  const parallax = () => {
    const y = scrollY;
    if (heroBg && y < innerHeight * 1.2) heroBg.style.translate = `0 ${y * .25}px`;
    if (!cta || !ctaBg) return;
    const r = cta.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) ctaBg.style.translate = `0 ${(r.top - innerHeight / 2) * -.15}px`;
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('scroll', () => requestAnimationFrame(parallax), { passive: true });

  /* Magnetic buttons */
  if (matchMedia('(hover:hover)').matches) {
    $$('.magnetic').forEach(b => {
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener('mouseleave', () => (b.style.transform = ''));
    });
  }

  /* Process tabs */
  const tabs = $$('.tab'), ink = $('.tabs__ink'), phases = $$('.phase');
  if (tabs.length && ink) {
  const moveInk = t => { ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft - 6}px)`; };
  const setPhase = i => {
    tabs.forEach((t, k) => t.classList.toggle('is-active', k === i));
    phases.forEach((p, k) => {
      p.classList.toggle('is-active', k === i);
      if (k === i) $$('li', p).forEach((li, n) => { li.style.animation = 'none'; li.offsetHeight; li.style.animation = ''; li.style.animationDelay = n * 60 + 'ms'; });
    });
    moveInk(tabs[i]);
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => setPhase(i)));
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
  };
  const chips = $$('#filters .chip');
  const applyFilter = (f, animate = true) => {
    const c = chips.find(x => x.dataset.filter === f);
    if (!c) return false;
    chips.forEach(x => x.classList.toggle('is-active', x === c));
    filter = f; limit = STEP;
    items.forEach(i => i.classList.add('is-clipped'));
    renderGallery(animate);
    return true;
  };
  chips.forEach(c => c.addEventListener('click', () => applyFilter(c.dataset.filter)));
  more.addEventListener('click', () => { limit += STEP; renderGallery(true); });
  renderGallery();

  /* Deep links: projects.html#escrow and the "View photos" buttons open a filtered gallery */
  const gallerySec = $('#gallery-section');
  const goTo = f => { if (applyFilter(f) && gallerySec) gallerySec.scrollIntoView({ behavior: 'smooth' }); };
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => { goTo(b.dataset.goto); history.replaceState(null, '', '#' + b.dataset.goto); }));
  const fromHash = () => { const f = location.hash.slice(1); if (f) setTimeout(() => goTo(f), 400); };
  fromHash();
  addEventListener('hashchange', fromHash);

  /* Lightbox */
  const lb = $('#lightbox');
  if (lb) {
  const lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let idx = 0;
  const visible = () => items.filter(i => !i.classList.contains('is-hidden'));
  const show = i => {
    const list = visible(); idx = (i + list.length) % list.length;
    const it = list[idx];
    lbImg.src = $('img', it).src;
    lbCap.innerHTML = `${$('b', it).textContent}<small>${$('figcaption span', it).textContent}</small>`;
  };
  items.forEach(it => it.addEventListener('click', () => {
    show(visible().indexOf(it));
    lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
  }));
  const close = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); };
  $('.lightbox__close').addEventListener('click', close);
  $('.lightbox__prev').addEventListener('click', e => { e.stopPropagation(); show(idx - 1); });
  $('.lightbox__next').addEventListener('click', e => { e.stopPropagation(); show(idx + 1); });
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  }
  }

  /* Enquiry form → email or WhatsApp */
  const form = $('#enquiry');
  if (form) {
  const compose = () => {
    const d = Object.fromEntries(new FormData(form));
    return `New enquiry from website\n\nName: ${d.name}\nPhone: ${d.phone}\nEmail: ${d.email || '-'}\nProject type: ${d.type}\nLocation: ${d.location || '-'}\n\n${d.message || ''}`;
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    location.href = `mailto:sriskandaenterprises2026@outlook.com?subject=${encodeURIComponent('Project enquiry — ' + new FormData(form).get('name'))}&body=${encodeURIComponent(compose())}`;
  });
  $('#sendWa').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    window.open(`https://wa.me/919187304360?text=${encodeURIComponent(compose())}`, '_blank', 'noopener');
  });
  }
})();
