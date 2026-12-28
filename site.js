// ValPulse site motion: smooth scroll, reveals, scroll-linked parallax and the "unboxing" story.
// Every section reads fine without this file: the HTML holds the final text, numbers and images.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const fmt = (n) => n.toLocaleString('en-US');

  // The ValPulse mark, stamped from one template.
  const tpl = $('#markTpl');
  if (tpl) $$('[data-mark]').forEach((m) => m.append(tpl.content.cloneNode(true)));

  // Headline words rise one by one (closing headline only; the hero headline is visible on first paint).
  if (!reduce) {
    $$('[data-words]').forEach((h) => {
      const walk = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.append(part); return; }
              const w = document.createElement('span'); w.className = 'w';
              const s = document.createElement('span'); s.textContent = part;
              w.append(s); frag.append(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName !== 'BR') {
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span');
            n.replaceWith(w); s.append(n); w.append(s);
          }
        });
      };
      walk(h);
      $$('.w > span', h).forEach((s, i) => s.style.setProperty('--d', `${0.08 + i * 0.07}s`));
    });
  }

  // Reveal on enter. Content is visible by default; only the .js class hides it until it scrolls in.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.rv, [data-words]').forEach((el) => io.observe(el));

  // The pulse line draws itself in the hero mark, and again in the final one.
  requestAnimationFrame(() => setTimeout(() => $('#heroMark')?.classList.add('drawn'), 120));
  const finalMark = $('#finalMark');
  if (finalMark) {
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { e.target.classList.add('drawn'); o.disconnect(); } }, { threshold: .6 })
      .observe(finalMark);
  }

  // Count-ups: the HTML holds the final number; motion only replays it from zero.
  if (!reduce) {
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1600;
        const tick = (t) => {
          const k = ease(clamp((t - t0) / dur));
          el.textContent = fmt(Math.round(to * k));
          if (k < 1) requestAnimationFrame(tick);
        };
        el.textContent = '0';
        requestAnimationFrame(tick);
      });
    }, { threshold: .5 });
    $$('[data-count]').forEach((el) => countIO.observe(el));
  }

  // "A closer look" rail: previous / next buttons for people without a trackpad or touch screen.
  const rail = $('#rail');
  const railBtns = $$('.rail-btn');
  if (rail && railBtns.length) {
    const step = () => { const f = rail.querySelector('figure'); return f ? f.getBoundingClientRect().width + 26 : 300; };
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      railBtns[0].disabled = rail.scrollLeft <= 2;
      railBtns[1].disabled = rail.scrollLeft >= max;
    };
    railBtns.forEach((b) => b.addEventListener('click', () => {
      rail.scrollBy({ left: +b.dataset.dir * step(), behavior: reduce ? 'auto' : 'smooth' });
    }));
    rail.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
  }

  // Mobile menu: a button that opens the section links.
  const nav = $('#nav'), menuBtn = $('#menuBtn'), navLinks = $('#navLinks');
  if (nav && menuBtn && navLinks) {
    const isOpen = () => menuBtn.getAttribute('aria-expanded') === 'true';
    const setMenu = (open, focusBack) => {
      nav.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) navLinks.querySelector('a')?.focus();
      else if (focusBack) menuBtn.focus();
    };
    menuBtn.addEventListener('click', () => setMenu(!isOpen()));
    navLinks.addEventListener('click', (e) => { if (e.target.closest('a') && isOpen()) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) setMenu(false, true); });
    document.addEventListener('click', (e) => { if (isOpen() && !nav.contains(e.target)) setMenu(false); });
    matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches && isOpen()) setMenu(false); });
  }

  // Mystery box you can open yourself.
  const fd = $('#flipDemo');
  if (fd) {
    const flip = () => {
      const open = fd.classList.toggle('open');
      fd.setAttribute('aria-pressed', String(open));
      fd.setAttribute('aria-label', open ? 'Mystery box revealed: Prosperity. Press to close it.' : 'Reveal the mystery box');
    };
    fd.addEventListener('click', flip);
    fd.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
  }

  // Smooth FAQ open/close (details/summary works on its own without this).
  $$('.faq details').forEach((d) => {
    const s = $('summary', d), a = $('.ans', d);
    s.addEventListener('click', (e) => {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        a.animate([{ height: a.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.7,0,.84,0)' })
          .onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = a.offsetHeight;
        a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  // Film: plays only while on screen (under reduced motion only after the sound button), sound on request.
  const film = $('#film-frame'), video = $('#filmVideo'), snd = $('#soundBtn');
  if (video) {
    let inView = false;
    const sync = () => { inView && (!reduce || !video.muted) ? video.play().catch(() => {}) : video.pause(); };
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: .35 }).observe(video);
    snd?.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted) video.currentTime = 0;
      $('#sndOff').hidden = !video.muted; $('#sndOn').hidden = video.muted;
      snd.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
      snd.setAttribute('aria-pressed', String(!video.muted));
      sync();
    });
  }

  // A live reset countdown, like the app's.
  const cReset = $('#cReset'), hReset = $('#hReset');
  if (cReset && hReset) {
    let left = 21 * 3600 + 58 * 60 + 27;
    const clock = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((v) => String(v).padStart(2, '0')).join(':');
    setInterval(() => { left = Math.max(0, left - 1); cReset.textContent = hReset.textContent = clock(left); }, 1000);
  }

  // Story: the boxes open one by one as you scroll, or when you press them.
  // The HTML shows every box open with the final totals; motion starts them face down.
  const story = $('#how'), boxes = $$('#boxes .box'), burst = $('#burst');
  const cOpen = $('#cOpen'), cValue = $('#cValue'), live = $('#shopLive'), revealAll = $('#revealAll');
  const hasStory = !!(story && boxes.length && cOpen && cValue);
  let shownValue = 0, targetValue = 0, progress = 0;
  const pinned = () => innerWidth > 900 && !reduce;
  const name = (b) => $('.back b', b)?.textContent || 'Offer';
  const setStory = (p) => {
    progress = p;
    let open = 0, value = 0;
    boxes.forEach((b) => {
      const on = p >= +b.dataset.at || b.dataset.user === '1';
      b.classList.toggle('open', on);
      const front = $('.front', b), back = $('.back', b);
      front.inert = on; front.setAttribute('aria-hidden', String(on));
      back.inert = !on; back.setAttribute('aria-hidden', String(!on));
      if (on) { open++; value += +b.dataset.vp; }
    });
    if (burst) {
      burst.style.opacity = p > .1 && p < .9 ? 1 : 0;
      burst.style.setProperty('--by', `${15 + p * 75}%`);
    }
    cOpen.textContent = `${open} / ${boxes.length}`;
    targetValue = value;
    if (reduce) { shownValue = value; cValue.textContent = fmt(value); }
  };
  if (hasStory) {
    // Each face-down offer gets a real button.
    boxes.forEach((b) => {
      const small = $('.front small', b);
      if (!small) return;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'reveal-one'; btn.textContent = small.textContent;
      btn.setAttribute('aria-label', `Reveal the ${$('.front b', b)?.textContent || ''} offer`);
      small.replaceWith(btn);
      btn.addEventListener('click', () => {
        b.dataset.user = '1';
        setStory(progress);
        b.tabIndex = -1; b.focus({ preventScroll: true });
        if (live) live.textContent = `Revealed: ${name(b)}, ${$('.back small', b)?.textContent.trim()}.`;
      });
    });
    revealAll?.addEventListener('click', () => {
      boxes.forEach((b) => { b.dataset.user = '1'; });
      setStory(progress);
      if (live) live.textContent = `All offers revealed: ${boxes.map(name).join(', ')}. Shop value ${fmt(targetValue)} VP.`;
    });
    if (reduce) {
      setStory(1);
    } else {
      setStory(0);
      cValue.textContent = '0';
      if (!pinned()) {
        // On small screens the story isn't pinned: open the boxes as they come into view.
        new IntersectionObserver(([e], o) => {
          if (!e.isIntersecting) return; o.disconnect();
          boxes.forEach((b, i) => setTimeout(() => setStory(Math.max(progress, +b.dataset.at)), 500 + i * 450));
        }, { threshold: .4 }).observe($('#boxes'));
      }
    }
  }

  // Scroll-linked frame.
  const stage = $('#stage'), par = $$('[data-par]');
  let lastY = -1;
  const frame = () => {
    const y = scrollY, vh = innerHeight;
    // The shop value glides toward its new total.
    if (hasStory && shownValue !== targetValue) {
      shownValue += (targetValue - shownValue) * .12;
      if (Math.abs(targetValue - shownValue) < 1) shownValue = targetValue;
      cValue.textContent = fmt(Math.round(shownValue));
    }
    if (y === lastY) return;
    lastY = y;
    nav?.classList.toggle('scrolled', y > 10);

    if (!reduce && stage) {
      const r = stage.getBoundingClientRect();
      const k = clamp(1 - r.top / vh);
      par.forEach((el) => {
        const f = +el.dataset.par;
        const tilt = el.classList.contains('p-center') ? (1 - clamp(k * 1.6)) * 14 : 0;
        el.style.transform = `translateY(${(y * f).toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg)`;
      });
    }

    if (hasStory && pinned()) {
      const r = story.getBoundingClientRect();
      setStory(clamp(-r.top / (r.height - vh)));
    }

    if (!reduce && film) {
      const r = film.getBoundingClientRect();
      const k = ease(clamp((vh - r.top) / (vh * .85)));
      film.style.transform = `scale(${(0.84 + k * 0.16).toFixed(4)})`;
      film.style.borderRadius = `${(56 - k * 20).toFixed(1)}px`;
    }
  };

  // Lenis smooth scrolling when available; plain scroll otherwise.
  // In-page links land just below the fixed header (CSS scroll-margin-top does the same without Lenis).
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    $$('a[href^="#"]:not(.skip)').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return;
      e.preventDefault();
      // Land on the section's heading block, not on its top padding (the pinned story is the exception).
      const anchor = id === '#top' || (t.matches('.story') && pinned()) ? t : (t.querySelector('.sec-head') || t);
      lenis.scrollTo(anchor, { offset: id === '#top' ? 0 : -((nav?.offsetHeight || 56) + 24) });
      history.replaceState(null, '', id);
    }));
  }
  const loop = (t) => { lenis?.raf(t); frame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
