{
  const root = document.documentElement;
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  /* colour theme: night = H · Pont levé, day = F · Nuit blanche */
  const modeBtns = document.querySelectorAll('[data-set-mode]');
  const themeMeta = document.querySelector('meta[name=theme-color]');
  const showMode = m => {
    root.setAttribute('data-mode', m);
    modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setMode === m)));
    if (themeMeta) themeMeta.setAttribute('content', m === 'day' ? '#FBF8FC' : '#0D1430');
  };
  modeBtns.forEach(b => b.addEventListener('click', () => { showMode(b.dataset.setMode); store('da-mode', b.dataset.setMode); }));
  showMode(root.getAttribute('data-mode') === 'day' ? 'day' : 'night');

  /* remember the chosen language */
  document.querySelectorAll('[data-lang-link]').forEach(a =>
    a.addEventListener('click', () => store('da-lang', a.dataset.langLink)));

  /* the ensemble: seating plan + chips + panels */
  const ens = document.getElementById('ensemble');
  if (ens) {
    const items = ens.querySelectorAll('[data-k]');
    const panels = ens.querySelectorAll('[data-panel]');
    const select = k => {
      items.forEach(el => {
        const on = el.dataset.k === k;
        el.classList.toggle('on', on);
        el.setAttribute('aria-pressed', String(on));
      });
      panels.forEach(p => { p.hidden = p.dataset.panel !== k; });
    };
    items.forEach(el => {
      el.addEventListener('click', () => select(el.dataset.k));
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(el.dataset.k); }
      });
    });
    select('podium');

    const svg = ens.querySelector('.seat-svg');
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (svg && 'IntersectionObserver' in window && !calm) {
      svg.classList.add('pre');
      const seatObserver = new IntersectionObserver(entries => {
        if (entries.some(en => en.isIntersecting)) { svg.classList.add('play'); seatObserver.disconnect(); }
      }, { threshold: 0.3 });
      seatObserver.observe(svg);
    }
  }

  /* the 60-second film: chapters seek, language buttons swap the version */
  const film = document.getElementById('film');
  if (film) {
    const v = film.querySelector('video');
    const src = v.querySelector('source');
    const pre = v.dataset.pre || '';
    const chapterBtns = Array.from(film.querySelectorAll('[data-t]'));
    const times = chapterBtns.map(b => Number(b.dataset.t));
    const playSafe = () => { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (x) {} };
    const whenReady = fn => { if (v.readyState >= 1) fn(); else v.addEventListener('loadedmetadata', fn, { once: true }); };
    const markChapter = () => {
      const now = v.currentTime;
      let k = -1;
      times.forEach((x, i) => { if (now >= x - 0.05) k = i; });
      const started = now > 0.05 || !v.paused;
      chapterBtns.forEach((b, i) => {
        const on = started && i === k;
        b.classList.toggle('on', on);
        if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    };
    v.addEventListener('timeupdate', markChapter);
    v.addEventListener('seeked', markChapter);
    v.addEventListener('play', markChapter);
    chapterBtns.forEach(b => b.addEventListener('click', () => {
      whenReady(() => { v.currentTime = Number(b.dataset.t); });
      if (v.readyState < 1) v.load();
      playSafe();
    }));
    const langBtns = film.querySelectorAll('[data-film-lang]');
    langBtns.forEach(b => b.addEventListener('click', () => {
      const l = b.dataset.filmLang;
      if (b.getAttribute('aria-pressed') === 'true') return;
      const wasPlaying = !v.paused;
      const at = v.currentTime;
      langBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      v.setAttribute('poster', pre + 'img/film/poster-' + l + '.jpg');
      src.setAttribute('src', pre + 'video/dmitriev-academy-60s-' + l + '.mp4');
      v.load();
      if (at > 0.05) whenReady(() => { v.currentTime = at; });
      if (wasPlaying) playSafe();
    }));
  }

  /* join form: prepares an e-mail (static site, no server) */
  const form = document.getElementById('join-form');
  if (form) {
    const L = JSON.parse(form.dataset.labels || '{}');
    const out = document.getElementById('join-out');
    const pre = out.querySelector('pre');
    const err = document.getElementById('join-err');
    const copyBtn = out.querySelector('[data-copy]');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(form);
      const name = String(d.get('name') || '').trim();
      const email = String(d.get('email') || '').trim();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.hidden = false; return; }
      err.hidden = true;
      const lines = [
        L.role + ': ' + (d.get('role') || ''),
        L.name + ': ' + name,
        L.email + ': ' + email,
        L.lang + ': ' + (d.get('lang') || ''),
        L.int + ': ' + d.getAll('int').join(', ')
      ];
      const msg = String(d.get('msg') || '').trim();
      if (msg) lines.push('', msg);
      const body = lines.join('\n');
      pre.textContent = body;
      out.hidden = false;
      copyBtn.textContent = L.copy;
      const href = 'mailto:contact@aleksandrdmitriev.com?subject=' + encodeURIComponent(L.subject) + '&body=' + encodeURIComponent(body);
      try { window.location.href = href; } catch (x) {}
    });
    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(pre.textContent); copyBtn.textContent = L.copied; } catch (x) {}
    });
  }
}
