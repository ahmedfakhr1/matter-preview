(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }

  /* ---------- first-visit intro, repeat-visit hold ---------- */
  (function () {
    var v = $('#veil');
    if (!v) return;
    var first = root.classList.contains('veil-first');
    if (!first && !root.classList.contains('veil-hold')) { v.hidden = true; return; }
    var fill = $('.fillw', v), hero = $('.hero__ph img'), done = false, t0 = Date.now();
    var min = first ? 1200 : 0, cap = first ? 2500 : 3000;
    if (fill && first) {
      fill.style.transition = reduce ? 'none' : 'width 1.15s cubic-bezier(.3,.6,.2,1)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = '86%'; }); });
    }
    function lift() {
      if (done) return; done = true;
      if (fill) { fill.style.transition = reduce ? 'none' : 'width .22s ease-out'; fill.style.width = '100%'; }
      setTimeout(function () {
        if (!first) v.classList.add('quick');
        v.classList.add('is-out');
        setTimeout(function () {
          root.classList.remove('veil-first', 'veil-hold');
          v.hidden = true;
          try { localStorage.setItem('matter-seen', '1'); } catch (e) {}
        }, reduce ? 0 : (first ? 820 : 520));
      }, reduce || !first ? 0 : 240);
    }
    var jobs = [d.fonts && d.fonts.ready];
    if (hero) jobs.push(hero.decode ? hero.decode().catch(function () {}) : new Promise(function (r) { hero.complete ? r() : (hero.onload = hero.onerror = r); }));
    $$('img', v).forEach(function (i) { if (i.decode) jobs.push(i.decode().catch(function () {})); });
    Promise.all(jobs).then(function () { setTimeout(lift, Math.max(0, min - (Date.now() - t0))); });
    setTimeout(lift, cap);
  })();

  /* ---------- matcha liquid in the visit slab: runs only while on screen ---------- */
  (function () {
    var hosts = $$('.carve.has-lq:not(.is-live)');
    if (!hosts.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('is-live', e.isIntersecting); });
    }, { rootMargin: '60px 0px' });
    hosts.forEach(function (h) { io.observe(h); });
  })();

  /* ---------- warm every lazy image shortly after load ---------- */
  addEventListener('load', function () {
    setTimeout(function () { $$('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; }); }, 1000);
  });

  /* ---------- header state ---------- */
  var hdr = $('.hdr');
  if (hdr) {
    var th = parseInt(hdr.getAttribute('data-solid-at') || '60', 10), qh = false;
    var setH = function () { qh = false; hdr.classList.toggle('is-solid', scrollY > th); };
    addEventListener('scroll', function () { if (!qh) { qh = true; requestAnimationFrame(setH); } }, { passive: true });
    setH();
  }

  /* ---------- drawer ---------- */
  var drawer = $('#drawer'), burger = $('.burger'), lastFocus = null;
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    if (open) { drawer.removeAttribute('inert'); lastFocus = d.activeElement; setTimeout(function () { var x = $('.drawer__x', drawer); x && x.focus(); }, 30); }
    else { drawer.setAttribute('inert', ''); if (lastFocus) lastFocus.focus({ preventScroll: true }); }
    burger && burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    root.style.overflow = open ? 'hidden' : '';
    updBar();
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () { setDrawer(true); });
    $('.drawer__x', drawer).addEventListener('click', function () { setDrawer(false); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false); });
    matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) setDrawer(false); });
  }

  /* ---------- AR note ---------- */
  var dlg = $('#ar-note');
  if (dlg && dlg.showModal) {
    $$('.ar').forEach(function (b) { b.addEventListener('click', function () { dlg.showModal(); }); });
    $('.btn', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- phone bar: hides on scroll down, over the footer and the enquiry form ---------- */
  var bar = $('.bar'), over = false, down = false, lastY = scrollY, qb = false;
  function updBar() {
    if (!bar) return;
    var open = drawer && drawer.classList.contains('is-open');
    bar.classList.toggle('is-off', over || open || (down && scrollY > 160));
  }
  if (bar) {
    var targets = $$('.foot, #enquire'), inn = new Set();
    if ('IntersectionObserver' in window && targets.length) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.isIntersecting ? inn.add(e.target) : inn.delete(e.target); });
        over = inn.size > 0; updBar();
      }, { rootMargin: '-' + Math.max(0, innerHeight - 52) + 'px 0px 0px 0px' });
      targets.forEach(function (t) { io.observe(t); });
    }
    addEventListener('scroll', function () {
      if (qb) return; qb = true;
      requestAnimationFrame(function () {
        qb = false; var y = scrollY;
        if (y > lastY + 6) down = true; else if (y < lastY - 6) down = false;
        lastY = y; updBar();
      });
    }, { passive: true });
  }

  /* ---------- menu chips ---------- */
  var chips = $$('.chips a');
  if (chips.length) {
    var secs = chips.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); });
    var strip = $('.chips ul'), cq = false, cur = -1;
    var mark = function () {
      cq = false;
      var line = (hdr ? hdr.offsetHeight : 64) + 52 + 28, idx = 0;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) idx = i; });
      if (innerHeight + scrollY >= d.documentElement.scrollHeight - 4) idx = secs.length - 1;
      if (idx === cur) return; cur = idx;
      chips.forEach(function (a, i) { i === idx ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      var a = chips[idx];
      strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    };
    var cio = new IntersectionObserver(function () { if (!cq) { cq = true; requestAnimationFrame(mark); } }, { rootMargin: '0px', threshold: [0, 1] });
    secs.forEach(function (s) { s && cio.observe(s); });
    addEventListener('scroll', function () { if (!cq) { cq = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  /* ---------- event enquiry ---------- */
  var form = $('#enq-form');
  if (form) {
    var out = $('#enq-out'), note = $('#enq-note'), name = $('#f-name'), nameErr = $('#f-name-err');
    var val = function (id) { return ($('#' + id).value || '').trim(); };
    var build = function () {
      var L = ['Hi Matter, I would like to bring Matter to an event.', ''];
      var n = val('f-name'), dt = val('f-date'), pl = val('f-place'), g = val('f-guests'), w = val('f-idea');
      L.push('Name: ' + (n || '...'));
      L.push('Date: ' + (dt || '...'));
      L.push('Place: ' + (pl || '...'));
      L.push('Guests: ' + (g || '...'));
      L.push('What I have in mind: ' + (w || '...'));
      L.push('', 'Thank you!');
      return L.join('\n');
    };
    var upd = function () { out.textContent = build(); };
    form.addEventListener('input', function () { upd(); if (name.value.trim()) { name.removeAttribute('aria-invalid'); nameErr.textContent = ''; } });
    name.addEventListener('blur', function () { if (!name.value.trim()) { name.setAttribute('aria-invalid', 'true'); nameErr.textContent = 'Add your name so we know who to answer.'; } });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    var copy = function (text) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
      return new Promise(function (res, rej) {
        var t = d.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
        d.body.appendChild(t); t.select();
        try { d.execCommand('copy') ? res() : rej(); } catch (x) { rej(x); } d.body.removeChild(t);
      });
    };
    var go = $('#enq-go');
    go.addEventListener('click', function (e) {
      if (!name.value.trim()) {
        e.preventDefault();
        name.setAttribute('aria-invalid', 'true'); nameErr.textContent = 'Add your name so we know who to answer.'; name.focus();
        note.textContent = ''; return;
      }
      var text = build();
      copy(text).then(function () { note.textContent = 'Copied. Paste it into the chat that just opened.'; },
        function () { note.textContent = 'Could not copy. Select the message above and copy it by hand.'; });
    });
    upd();
  }

  /* ---------- signature ---------- */
  (function(){var a=document.querySelector('a.sig');if(!a)return;function play(){a.classList.remove('on');void a.getBoundingClientRect();a.classList.add('on')}a.addEventListener('mouseenter',function(){if(!a.classList.contains('on'))play()});if(!matchMedia('(hover: none)').matches||!('IntersectionObserver' in window))return;var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();setTimeout(play,400)}},{threshold:.9});io.observe(a)})();
})();
