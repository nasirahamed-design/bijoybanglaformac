/* Bijoy Bangla for Mac - admin panel */
(function () {
  'use strict';

  var CSRF = document.querySelector('meta[name="csrf"]').content;
  var S = null;                     // everything from /admin/api/state
  var current = '';                 // current section id
  var dirty = null;                 // { count, save, discard }
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var view = $('#view');

  /* ---------------------------------------------------------------- helpers */

  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/>',
    text: '<path d="M4 6h16M4 12h10M4 18h13"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
    upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>'
  };
  function icon(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plain(h) { var d = document.createElement('div'); d.innerHTML = h || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function num(n) { return n == null ? '-' : Number(n).toLocaleString('en-GB'); }
  function bytes(n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  function norm(h) { return String(h || '').replace(/\s+/g, ' ').trim(); }
  function ago(iso) {
    if (!iso) return 'never';
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' days ago';
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function when(iso) { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }

  function api(action, data, isForm) {
    var opts = { method: data === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': CSRF } };
    if (data !== undefined) {
      if (isForm) { data.append('csrf', CSRF); opts.body = data; }
      else { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(data); }
    }
    return fetch('/admin/api/' + action, opts).then(function (r) {
      return r.json().catch(function () { return { error: 'The server sent an unexpected reply (' + r.status + ').' }; }).then(function (d) {
        if (r.status === 401 && action !== 'password') { dirty = null; location.reload(); }
        if (!r.ok) throw new Error(d.error || 'Something went wrong.');
        return d;
      });
    });
  }

  function toast(msg, err) {
    var t = document.createElement('div');
    t.className = 'toast' + (err ? ' error' : '');
    t.innerHTML = icon(err ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, err ? 7000 : 3500);
  }

  // A small dialog: resolves true / false, or the typed text when `input` is given
  function ask(o) {
    var d = $('#dlg');
    $('#dlg-t').textContent = o.title;
    $('#dlg-b').innerHTML = (o.body ? '<p>' + o.body + '</p>' : '') +
      (o.input ? '<div class="field" style="margin-top:14px"><label for="dlg-in">' + esc(o.input) + '</label><input class="input" id="dlg-in" autocomplete="off"></div>' : '');
    var ok = $('#dlg-ok');
    ok.textContent = o.ok || 'OK';
    ok.className = 'btn ' + (o.danger ? 'danger solid' : 'primary');
    $('#dlg-no').textContent = o.cancel || 'Cancel';
    return new Promise(function (res) {
      d.onclose = function () { res(d.returnValue === 'ok' ? (o.input ? $('#dlg-in').value : true) : false); };
      d.returnValue = '';
      d.showModal();
      (o.input ? $('#dlg-in') : $('#dlg-no')).focus();
    });
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin" aria-hidden="true"></span>' + esc(label || 'Saving'); }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }

  /* ---------------------------------------------------------------- unsaved changes */

  var bar = $('#savebar');
  function setDirty(count, save, discard) {
    if (!count) { dirty = null; bar.classList.remove('on'); setTimeout(function () { if (!dirty) bar.hidden = true; }, 300); return; }
    dirty = { count: count, save: save, discard: discard };
    $('#savemsg').textContent = count === 1 ? '1 unsaved change' : count + ' unsaved changes';
    if (bar.hidden) { bar.hidden = false; requestAnimationFrame(function () { if (dirty) bar.classList.add('on'); }); }
    else bar.classList.add('on');
  }
  $('#save').addEventListener('click', function () { if (dirty) runSave(); });
  $('#discard').addEventListener('click', function () { if (dirty) { var d = dirty.discard; setDirty(0); d(); toast('Changes discarded.'); } });
  function runSave() {
    var btn = $('#save');
    busy(btn, true);
    return Promise.resolve(dirty.save()).then(function (msg) {
      busy(btn, false); setDirty(0); toast(msg || 'Saved. The website shows it now.');
      return reload(true);
    }).catch(function (e) { busy(btn, false); toast(e.message, true); });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty) runSave(); }
  });
  addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------------------------------------------------------- routing */

  var ROUTES = [
    { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'home', sub: 'Visits, downloads and what people ask' },
    { id: 'text', label: 'Page text', short: 'Text', icon: 'text', sub: 'Every sentence on the English and Bangla pages' },
    { id: 'faq', label: 'FAQ and chat', short: 'FAQ', icon: 'chat', sub: 'Extra questions and the chat helper\'s answers' },
    { id: 'images', label: 'Images', short: 'Images', icon: 'image', sub: 'Replace any picture on the website' },
    { id: 'settings', label: 'Settings', short: 'Settings', icon: 'gear', sub: 'Search engines, notice banner and keyboard fonts' },
    { id: 'account', label: 'Account', short: 'Account', icon: 'user', sub: 'Password, backups and activity', side: true }
  ];
  var VIEWS = {};

  function navHtml(tabs) {
    return ROUTES.filter(function (r) { return !tabs || !r.side; }).map(function (r) {
      return '<a href="#/' + r.id + '" data-id="' + r.id + '">' + icon(r.icon) + '<span>' + esc(tabs ? r.short : r.label) + '</span></a>';
    }).join('');
  }
  $$('[data-nav]').forEach(function (n) { n.innerHTML = navHtml(n.dataset.nav === 'tabs'); });

  function routeId() { var h = location.hash.replace(/^#\/?/, '').split('?')[0]; return ROUTES.some(function (r) { return r.id === h; }) ? h : 'dashboard'; }
  function param(name) { var m = location.hash.match(new RegExp('[?&]' + name + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : ''; }

  var lastHash = location.hash;
  window.addEventListener('hashchange', function () {
    var next = routeId();
    if (dirty && next !== current) {
      var back = lastHash;
      ask({ title: 'Leave without saving?', body: 'You have unsaved changes on this page.', ok: 'Leave', cancel: 'Stay', danger: true }).then(function (yes) {
        if (yes) { var d = dirty.discard; setDirty(0); d(); go(); } else { history.replaceState(null, '', back || '#/' + current); }
      });
      return;
    }
    go();
  });

  function go(keepScroll) {
    var id = routeId(), r = ROUTES.filter(function (x) { return x.id === id; })[0];
    var changed = id !== current;
    current = id; lastHash = location.hash;
    $$('[data-nav] a').forEach(function (a) { if (a.dataset.id === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#title').textContent = r.label;
    $('#subtitle').textContent = r.sub;
    $('#actions').innerHTML = '';
    document.title = r.label + ' - Bijoy Bangla admin';
    var y = scrollY;
    view.oninput = view.onchange = view.onclick = null;
    VIEWS[id]();
    if (changed && !keepScroll) { scrollTo(0, 0); $('#title').focus({ preventScroll: true }); }
    else scrollTo(0, y);
  }

  function reload(keep) {
    return api('state').then(function (d) { S = d; badges(); if (keep) go(true); });
  }

  function badges() {
    var unanswered = (S.stats.ask || []).length;
    $$('[data-nav] a[data-id="faq"]').forEach(function (a) {
      var b = a.querySelector('.badge');
      if (!unanswered) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'badge'; a.appendChild(b); }
      b.textContent = unanswered > 99 ? '99+' : unanswered;
      b.setAttribute('aria-label', unanswered + ' unanswered questions');
    });
  }

  addEventListener('scroll', function () { $('#topbar').classList.toggle('scrolled', scrollY > 4); }, { passive: true });

  /* ---------------------------------------------------------------- dashboard */

  VIEWS.dashboard = function () {
    var st = S.stats.stats || {}, gh = st.github || {}, c = S.content;
    var hour = new Date().getHours();
    var hi = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    var last = S.activity.filter(function (a) { return !/^Signed (in|out)$/.test(a.what); })[0];
    var edited = Object.keys(c.text.en).length + Object.keys(c.text.bn).length;
    var series = S.stats.series || [];
    var last30 = series.reduce(function (t, d) { return t + d.visitors; }, 0);

    var html = '<div class="hello"><h2>' + hi + ', ' + esc(S.user) + '</h2><p>' +
      (last ? 'Last change: ' + esc(last.what) + ', ' + ago(last.at) + '.' : 'No changes yet. Everything on the website is the original.') + '</p></div>';

    html += '<div class="stats">' +
      stat('Visitors', num(st.visitors), st.since ? 'since ' + new Date(st.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '', true) +
      stat('Unique visitors', num(st.unique), 'counted once each') +
      stat('Downloads', num(gh.downloads), 'from GitHub') +
      stat('Latest version', gh.latest && gh.latest.tag ? esc(gh.latest.tag) : '-', 'on GitHub') +
      stat('Last 30 days', num(last30), 'visitors') + '</div>';

    if (!S.stats.stats) html += '<div class="note warn" style="margin-bottom:18px">' + icon('alert') + '<div>Visit figures are not available yet. They come from <code>/var/lib/bijoy-stats</code>, which the stats job updates every 10 minutes.</div></div>';

    html += '<div class="grid-2"><section class="card" aria-labelledby="h-chart"><div class="card-head"><div><h2 id="h-chart">Visitors per day</h2><p class="lead">The last ' + (series.length || 30) + ' days, people only (bots left out)</p></div></div>' +
      chart(series) + '</section>';

    var ask = (S.stats.ask || []).slice(0, 6);
    html += '<section class="card" aria-labelledby="h-ask"><div class="card-head"><div><h2 id="h-ask">Questions the chat could not answer</h2><p class="lead">Last 60 days, most asked first</p></div><a class="btn small" href="#/faq?tab=unanswered">See all</a></div>';
    if (!S.stats.chatReadable) html += chatNote();
    else if (!ask.length) html += '<div class="empty"><b>Nothing waiting</b>The chat answered everything people asked.</div>';
    else html += '<div class="list">' + ask.map(function (a) {
      return '<div class="list-item"><span class="num">' + a.count + '</span><div class="grow"><b lang="' + (a.lang === 'bn' ? 'bn' : 'en') + '">' + esc(a.q) + '</b><small>' + (a.lang === 'bn' ? 'Bangla page' : 'English page') + ', last ' + esc(a.last) + '</small></div>' +
        '<a class="btn small" href="#/faq?tab=answers&new=' + encodeURIComponent(a.q) + '">Answer</a></div>';
    }).join('') + '</div>';
    html += '</section></div>';

    html += '<section class="card" aria-labelledby="h-changes" style="margin-top:18px"><div class="card-head"><div><h2 id="h-changes">Your changes on the website</h2><p class="lead">What differs from the original pages</p></div></div><div class="grid-3">' +
      summary('Page text', edited ? edited + ' sentence' + (edited === 1 ? '' : 's') + ' changed' : 'All original', '#/text') +
      summary('Extra questions', c.faq.length ? c.faq.length + ' added' : 'None added', '#/faq?tab=questions') +
      summary('Chat answers', c.answers ? c.answers.length + ' answers, managed here' : 'Using my-answers.js', '#/faq?tab=answers') +
      summary('Images', Object.keys(c.images).length ? Object.keys(c.images).length + ' replaced' : 'All original', '#/images') +
      summary('Notice banner', c.notice.on ? 'Showing' : 'Off', '#/settings') +
      summary('Keyboard fonts', c.fontsHidden.length ? c.fontsHidden.length + ' hidden' : 'All shown', '#/settings') +
      '</div></section>';
    view.innerHTML = html;
    $('#actions').innerHTML = '<a class="btn small" href="/" target="_blank" rel="noopener">' + icon('ext') + '<span>English page</span><b class="m-only" aria-hidden="true">EN</b></a><a class="btn small" href="/bn/" target="_blank" rel="noopener">' + icon('ext') + '<span>Bangla page</span><b class="m-only" aria-hidden="true" lang="bn">বাং</b></a>';
  };

  function stat(k, v, s, accent) { return '<div class="stat' + (accent ? ' accent' : '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + v + '</div><div class="s">' + esc(s) + '</div></div>'; }
  function summary(t, v, href) { return '<a class="stat" href="' + href + '" style="text-decoration:none;color:inherit"><div class="k">' + esc(t) + '</div><div style="font-weight:600;margin-top:4px">' + esc(v) + '</div></a>'; }
  function chatNote() {
    return '<div class="note warn">' + icon('alert') + '<div>The chat report file cannot be read by the website yet. Run this once on the server:<br><code>sudo chgrp www-data /var/lib/bijoy-stats/chat.json &amp;&amp; sudo chmod 640 /var/lib/bijoy-stats/chat.json</code></div></div>';
  }

  function chart(series) {
    if (!series.length) return '<div class="empty"><b>No data yet</b>The chart fills in as visits are counted.</div>';
    var W = 640, H = 220, pad = { l: 34, r: 6, t: 10, b: 26 };
    var max = Math.max.apply(null, series.map(function (d) { return d.visitors; })) || 1;
    var step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step;
    var bw = (W - pad.l - pad.r) / series.length;
    var y = function (v) { return pad.t + (H - pad.t - pad.b) * (1 - v / top); };
    var out = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Visitors per day for the last ' + series.length + ' days, highest ' + max + '">';
    [0, .5, 1].forEach(function (f) { var v = Math.round(top * f); out += '<line class="axis" x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke-dasharray="' + (f ? '3 4' : '0') + '"/><text x="' + (pad.l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>'; });
    series.forEach(function (d, i) {
      var x = pad.l + i * bw + bw * .18, h = Math.max(1, y(0) - y(d.visitors));
      out += '<rect class="bar" rx="2" x="' + x.toFixed(1) + '" y="' + (y(0) - h).toFixed(1) + '" width="' + (bw * .64).toFixed(1) + '" height="' + h.toFixed(1) + '"><title>' + d.day + ': ' + d.visitors + ' visitors</title></rect>';
      if (i % Math.ceil(series.length / 6) === 0) out += '<text x="' + (x + bw * .32).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + d.day.slice(5) + '</text>';
    });
    out += '</svg><details style="margin-top:10px"><summary class="hint" style="cursor:pointer">Show as a table</summary><table class="data"><thead><tr><th scope="col">Day</th><th scope="col">Visitors</th><th scope="col">Bots</th></tr></thead><tbody>' +
      series.slice().reverse().map(function (d) { return '<tr><td>' + d.day + '</td><td class="n">' + d.visitors + '</td><td class="n">' + d.bots + '</td></tr>'; }).join('') + '</tbody></table></details>';
    return out;
  }

  /* ---------------------------------------------------------------- page text */

  var SECTIONS = { header: 'Top of the page', menu: 'Floating menu', hero: 'Headline and download', layout: 'Keyboard layout', see: 'Word demo',
    install: 'Install steps', typing: 'Typing rules', modes: 'Unicode and Classic', about: 'About', news: 'What\'s new', faq: 'Questions', footer: 'Footer', page: 'Other' };
  var LABELS = { heroTitle: 'Headline (one line)', trustSr: 'Trust line under the shield', download: 'Download button', meta: 'Version and requirements', skip: 'Skip link (for keyboard and screen reader users)' };
  var textEdits = {};   // 'lang|key' -> value typed

  VIEWS.text = function () {
    var en = S.texts.en, bn = S.texts.bn, saved = S.content.text;
    var groups = {};
    Object.keys(en).forEach(function (k) { var s = en[k].section; (groups[s] = groups[s] || []).push(k); });
    var q = param('q');
    var html = '<div class="toolbar"><label class="search"><span class="vh">Search the page text</span>' + icon('search') +
      '<input class="input" type="search" id="tq" placeholder="Search in English or Bangla" value="' + esc(q) + '"></label>' +
      '<div class="seg" role="group" aria-label="Show"><button type="button" aria-pressed="true" data-f="all">All</button><button type="button" aria-pressed="false" data-f="edited">Changed</button></div></div>' +
      '<p class="hint" style="margin:-6px 0 16px">Simple formatting works: <code>&lt;b&gt;bold&lt;/b&gt;</code>, <code>&lt;a href="..."&gt;link&lt;/a&gt;</code>, <code>&lt;br&gt;</code>. Clear a box to go back to the original wording.</p>';
    var ORDER = ['hero', 'header', 'menu', 'layout', 'see', 'install', 'typing', 'modes', 'about', 'news', 'faq', 'footer', 'page'];
    var names = Object.keys(groups).sort(function (a, b) { return (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99; });
    names.forEach(function (s, gi) {
      var keys = groups[s];
      var n = keys.filter(function (k) { return k in saved.en || k in saved.bn; }).length;
      html += '<details class="group" data-group ' + (gi < 1 || q ? 'open' : '') + '><summary><span>' + esc(SECTIONS[s] || s) + '</span><span class="pill">' + keys.length + '</span>' +
        (n ? '<span class="pill green">' + n + ' changed</span>' : '') + icon('chev').replace('class="i"', 'class="i chev"') + '</summary>';
      keys.forEach(function (k) {
        var title = LABELS[k] || plain(en[k].html).slice(0, 70) || k;
        html += '<div class="item" data-key="' + esc(k) + '"><div class="item-head"><b>' + esc(title) + '</b><code>' + esc(k) + '</code></div><div class="pair">' +
          textField('en', k, en[k].html, saved.en[k]) + (bn[k] ? textField('bn', k, bn[k].html, saved.bn[k]) : '<p class="hint">Not on the Bangla page.</p>') + '</div></div>';
      });
      html += '</details>';
    });
    view.innerHTML = html;
    $('#actions').innerHTML = '<a class="btn small" href="/" target="_blank" rel="noopener">' + icon('ext') + '<span>Preview English</span><b class="m-only" aria-hidden="true">EN</b></a><a class="btn small" href="/bn/" target="_blank" rel="noopener">' + icon('ext') + '<span>Preview Bangla</span><b class="m-only" aria-hidden="true" lang="bn">বাং</b></a>';

    $$('textarea[data-lang]', view).forEach(function (t) { autosize(t); mark(t); });
    view.oninput = function (e) {
      var t = e.target;
      if (t.matches('textarea[data-lang]')) { textEdits[t.dataset.lang + '|' + t.dataset.key] = t.value; autosize(t); mark(t); textDirty(); }
    };
    view.onclick = function (e) {
      var b = e.target.closest('[data-reset]');
      if (!b) return;
      var t = $('#' + b.dataset.reset);
      t.value = t.dataset.def; textEdits[t.dataset.lang + '|' + t.dataset.key] = t.value; autosize(t); mark(t); textDirty(); t.focus();
    };
    var filter = 'all';
    function apply() {
      var term = $('#tq').value.trim().toLowerCase();
      $$('.item', view).forEach(function (it) {
        var txt = (it.dataset.key + ' ' + $$('textarea', it).map(function (t) { return t.value + ' ' + t.dataset.def; }).join(' ')).toLowerCase();
        var ed = $$('textarea', it).some(function (t) { return t.dataset.saved === '1' || t.classList.contains('changed'); });
        it.hidden = (term && txt.indexOf(term) < 0) || (filter === 'edited' && !ed);
      });
      $$('[data-group]', view).forEach(function (g) {
        var vis = $$('.item', g).some(function (i) { return !i.hidden; });
        g.hidden = !vis;
        if ((term || filter === 'edited') && vis) g.open = true;
      });
    }
    $('#tq').addEventListener('input', apply);
    $$('[data-f]', view).forEach(function (b) { b.addEventListener('click', function () { filter = b.dataset.f; $$('[data-f]', view).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); apply(); }); });
    if (q) apply();
    textDirty();
  };

  function textField(lang, k, def, saved) {
    var id = 't-' + lang + '-' + k;
    var key = lang + '|' + k;
    var val = key in textEdits ? textEdits[key] : (saved != null ? saved : def);
    return '<div class="field"><label for="' + id + '"><span class="lang-tag">' + (lang === 'en' ? 'English' : 'বাংলা') + (saved != null ? ' <span class="pill green">Changed</span>' : '') + '</span>' +
      '<button type="button" class="btn ghost reset" data-reset="' + id + '" aria-label="Back to the original ' + (lang === 'en' ? 'English' : 'Bangla') + ' text">' + icon('undo') + ' Original</button></label>' +
      '<textarea class="input" id="' + id + '" rows="2" data-lang="' + lang + '" data-key="' + esc(k) + '" data-def="' + esc(def) + '" data-saved="' + (saved != null ? 1 : 0) + '"' +
      ' data-cur="' + esc(saved != null ? saved : def) + '"' + (lang === 'bn' ? ' lang="bn"' : '') + ' spellcheck="' + (lang === 'en') + '">' + esc(val) + '</textarea></div>';
  }
  function autosize(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 420) + 'px'; }
  function mark(t) {
    var changed = norm(t.value) !== norm(t.dataset.cur);
    t.classList.toggle('changed', changed);
    var r = t.parentNode.querySelector('[data-reset]');
    if (r) r.hidden = norm(t.value) === norm(t.dataset.def);
  }
  function textChanges() {
    var out = [];
    Object.keys(textEdits).forEach(function (k) {
      var lang = k.slice(0, 2), key = k.slice(3), def = S.texts[lang][key];
      if (!def) return;
      var saved = S.content.text[lang][key], cur = saved != null ? saved : def.html, v = textEdits[k];
      if (norm(v) === norm(cur)) return;
      out.push({ lang: lang, key: key, value: norm(v) === '' || norm(v) === norm(def.html) ? null : v });
    });
    return out;
  }
  function textDirty() {
    var ch = textChanges();
    setDirty(ch.length, function () {
      return api('save-text', { changes: textChanges() }).then(function () { textEdits = {}; return 'Saved. The pages show the new text now.'; });
    }, function () { textEdits = {}; go(true); });
  }

  /* ---------------------------------------------------------------- FAQ and chat */

  var faqDraft = null, ansDraft = null, repoAnswers = null;

  VIEWS.faq = function () {
    var tab = param('tab') || 'questions';
    if (faqDraft === null) faqDraft = clone(S.content.faq);
    if (ansDraft === null && S.content.answers) ansDraft = clone(S.content.answers);
    var tabs = [['questions', 'Extra questions'], ['answers', 'Chat answers'], ['unanswered', 'Unanswered' + ((S.stats.ask || []).length ? ' (' + S.stats.ask.length + ')' : '')]];
    view.innerHTML = '<div class="seg" role="tablist" aria-label="FAQ and chat" style="margin-bottom:20px">' + tabs.map(function (t) {
      return '<button type="button" role="tab" id="tab-' + t[0] + '" aria-controls="panel" aria-selected="' + (t[0] === tab) + '" tabindex="' + (t[0] === tab ? 0 : -1) + '" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>';
    }).join('') + '</div><div id="panel" role="tabpanel" aria-labelledby="tab-' + tab + '"></div>';
    $$('[data-tab]', view).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.tab === tab) return;
        var next = '#/faq?tab=' + b.dataset.tab;
        if (!dirty) { location.hash = next; return; }
        ask({ title: 'Switch without saving?', body: 'You have unsaved changes in this tab.', ok: 'Switch', cancel: 'Stay', danger: true }).then(function (y) {
          if (!y) return;
          var d = dirty.discard; setDirty(0); d(); location.hash = next;
        });
      });
      b.addEventListener('keydown', function (e) {
        var all = $$('[data-tab]', view), i = all.indexOf(b);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); n.click(); }
      });
    });
    ({ questions: faqQuestions, answers: faqAnswers, unanswered: faqUnanswered })[tab]($('#panel'));
  };

  function faqQuestions(p) {
    function draw() {
      var h = '<div class="note" style="margin-bottom:18px">' + icon('info') + '<div>These are added under the built-in questions on both pages, and to the search-engine FAQ. To change a built-in question, open <a href="#/text?q=q1">Page text, Questions</a>.</div></div>';
      if (!faqDraft.length) h += '<div class="card empty"><b>No extra questions yet</b>Add one and it appears at the end of the Questions section.</div>';
      faqDraft.forEach(function (f, i) {
        h += '<section class="ed" aria-label="Question ' + (i + 1) + '"><div class="ed-head"><span class="pill">' + (i + 1) + '</span><b>' + esc(plain(f.q_en) || plain(f.q_bn) || 'New question') + '</b><div class="tools">' +
          '<button type="button" class="btn ghost icon small" data-mv="' + i + '" data-d="-1" aria-label="Move up"' + (i ? '' : ' disabled') + '>' + icon('up') + '</button>' +
          '<button type="button" class="btn ghost icon small" data-mv="' + i + '" data-d="1" aria-label="Move down"' + (i < faqDraft.length - 1 ? '' : ' disabled') + '>' + icon('down') + '</button>' +
          '<button type="button" class="btn ghost icon small danger" data-del="' + i + '" aria-label="Delete this question">' + icon('trash') + '</button></div></div>' +
          '<div class="pair">' + fld('Question in English', 'q_en', i, f.q_en, false, 1) + fld('প্রশ্ন (বাংলা)', 'q_bn', i, f.q_bn, true, 1) + '</div>' +
          '<div class="pair" style="margin-top:12px">' + fld('Answer in English', 'a_en', i, f.a_en, false, 4) + fld('উত্তর (বাংলা)', 'a_bn', i, f.a_bn, true, 4) + '</div></section>';
      });
      h += '<button type="button" class="btn" id="addq">' + icon('plus') + 'Add a question</button>';
      p.innerHTML = h;
      $$('textarea', p).forEach(autosize);
      $('#addq').onclick = function () { faqDraft.push({ id: 'q' + Date.now().toString(36), q_en: '', a_en: '', q_bn: '', a_bn: '' }); draw(); state(); var all = $$('textarea', p); all[all.length - 4].focus(); };
      $$('[data-mv]', p).forEach(function (b) { b.onclick = function () { var i = +b.dataset.mv, j = i + +b.dataset.d; var t = faqDraft[i]; faqDraft[i] = faqDraft[j]; faqDraft[j] = t; draw(); state(); $$('[data-mv="' + j + '"]', p)[b.dataset.d === '-1' ? 0 : 1].focus(); }; });
      $$('[data-del]', p).forEach(function (b) { b.onclick = function () { ask({ title: 'Delete this question?', body: 'It disappears from the website when you save.', ok: 'Delete', danger: true }).then(function (y) { if (y) { faqDraft.splice(+b.dataset.del, 1); draw(); state(); } }); }; });
    }
    p.oninput = function (e) { var t = e.target; if (t.dataset.f) { faqDraft[+t.dataset.i][t.dataset.f] = t.value; autosize(t); state(); } };
    function state() {
      var ch = same(faqDraft, S.content.faq) ? 0 : Math.max(1, Math.abs(faqDraft.length - S.content.faq.length) || 1);
      setDirty(ch, function () { return api('save-faq', { faq: faqDraft }).then(function (d) { faqDraft = null; return 'Saved ' + d.faq.length + ' extra question' + (d.faq.length === 1 ? '' : 's') + '.'; }); },
        function () { faqDraft = clone(S.content.faq); draw(); });
    }
    draw(); state();
  }

  function fld(label, f, i, v, bn, rows) {
    var id = f + '-' + i;
    return '<div class="field"><label for="' + id + '"' + (bn ? ' lang="bn"' : '') + '>' + esc(label) + '</label><textarea class="input" id="' + id + '" rows="' + rows + '" data-f="' + f + '" data-i="' + i + '"' + (bn ? ' lang="bn"' : '') + '>' + esc(v || '') + '</textarea></div>';
  }

  function faqAnswers(p) {
    if (!ansDraft) {
      if (repoAnswers) ansDraft = clone(repoAnswers);
      else {
        p.innerHTML = '<div class="loading" role="status">Loading the current answers</div>';
        var s = document.createElement('script');
        s.src = '/my-answers.js?src=repo&t=' + Date.now();
        s.onload = function () { repoAnswers = (window.BIJOY_MY_ANSWERS || []).map(function (a) { return { id: a.id, keywords: a.keywords || [], en: a.en || '', bn: a.bn || '', priority: a.priority || 0 }; }); faqAnswers(p); };
        s.onerror = function () { repoAnswers = []; faqAnswers(p); };
        document.body.appendChild(s);
        return;
      }
    }
    var pre = param('new');
    if (pre && !ansDraft.some(function (a) { return a._new === pre; })) {
      ansDraft.unshift({ id: '', keywords: [pre.toLowerCase()], en: '', bn: '', priority: 1, _new: pre });
      history.replaceState(null, '', '#/faq?tab=answers');
    }
    var term = '';
    function draw() {
      var h = '<div class="note" style="margin-bottom:18px">' + icon('info') + '<div>The chat checks these answers before its built-in ones. Keywords are words or phrases people type, in English, Bangla or Banglish. Longer phrases count for more.' +
        (S.content.answers ? '' : ' <b>Right now the chat uses the answers in my-answers.js.</b> They are shown below; saving here takes them over.') + '</div></div>' +
        '<div class="toolbar"><label class="search"><span class="vh">Search answers</span>' + icon('search') + '<input class="input" type="search" id="aq" placeholder="Search answers" value="' + esc(term) + '"></label>' +
        '<button type="button" class="btn primary" id="adda">' + icon('plus') + 'New answer</button></div>';
      if (!ansDraft.length) h += '<div class="card empty"><b>No answers yet</b>Add one, or answer a question from the Unanswered tab.</div>';
      ansDraft.forEach(function (a, i) {
        h += '<section class="ed" data-ai="' + i + '" aria-label="Answer ' + esc(a.id || 'new') + '"><div class="ed-head"><b>' + esc(a.id || 'New answer') + '</b>' + (a._new ? '<span class="pill warn">From an unanswered question</span>' : '') +
          '<div class="tools"><button type="button" class="btn ghost icon small danger" data-adel="' + i + '" aria-label="Delete this answer">' + icon('trash') + '</button></div></div>' +
          '<div class="grid-2"><div class="field"><label for="aid-' + i + '">Name <span class="hint">only for you</span></label><input class="input" id="aid-' + i + '" data-af="id" data-i="' + i + '" value="' + esc(a.id) + '" placeholder="for example: contact" autocapitalize="none"></div>' +
          '<div class="field"><label for="apr-' + i + '">Priority</label><select class="input" id="apr-' + i + '" data-af="priority" data-i="' + i + '">' +
          [[0, 'Normal'], [1, 'High: wins over a built-in answer'], [2, 'Highest']].map(function (o) { return '<option value="' + o[0] + '"' + ((+a.priority || 0) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>' +
          '<div class="field"><label for="akw-' + i + '">Keywords <span class="hint">separate with commas</span></label><input class="input" id="akw-' + i + '" data-af="keywords" data-i="' + i + '" value="' + esc((a.keywords || []).join(', ')) + '" placeholder="contact, phone number, যোগাযোগ, jogajog">' +
          '<div class="chips" aria-hidden="true">' + (a.keywords || []).map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') + '</div></div>' +
          '<div class="pair">' + afld('Answer on the English page', 'en', i, a.en, false) + afld('বাংলা পাতার উত্তর', 'bn', i, a.bn, true) + '</div></section>';
      });
      p.innerHTML = h;
      $$('textarea', p).forEach(autosize);
      filter();
      $('#aq').oninput = function () { term = this.value; filter(); };
      $('#adda').onclick = function () { ansDraft.unshift({ id: '', keywords: [], en: '', bn: '', priority: 0 }); draw(); state(); $('#aid-0').focus(); };
      $$('[data-adel]', p).forEach(function (b) { b.onclick = function () { ask({ title: 'Delete this answer?', body: 'The chat stops using it when you save.', ok: 'Delete', danger: true }).then(function (y) { if (y) { ansDraft.splice(+b.dataset.adel, 1); draw(); state(); } }); }; });
      if (pre) { var t = $('#aen-0'); if (t) t.focus(); pre = ''; }
    }
    function filter() {
      var t = term.trim().toLowerCase();
      $$('[data-ai]', p).forEach(function (s) { var a = ansDraft[+s.dataset.ai]; s.hidden = !!t && JSON.stringify(a).toLowerCase().indexOf(t) < 0; });
    }
    p.oninput = function (e) {
      var t = e.target, i = +t.dataset.i, f = t.dataset.af;
      if (!f) return;
      if (f === 'keywords') { ansDraft[i].keywords = t.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); t.parentNode.querySelector('.chips').innerHTML = ansDraft[i].keywords.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join(''); }
      else if (f === 'priority') ansDraft[i].priority = +t.value;
      else { ansDraft[i][f] = t.value; if (t.tagName === 'TEXTAREA') autosize(t); }
      state();
    };
    p.onchange = p.oninput;
    function strip(list) { return (list || []).map(function (a) { return { id: a.id, keywords: a.keywords, en: a.en, bn: a.bn, priority: +a.priority || 0 }; }); }
    function state() {
      var base = S.content.answers || repoAnswers || [];
      var ch = same(strip(ansDraft), strip(base)) ? 0 : 1;
      setDirty(ch, function () {
        var bad = ansDraft.filter(function (a) { return !(a.keywords || []).length || (!a.en.trim() && !a.bn.trim()); });
        if (bad.length) return Promise.reject(new Error('Each answer needs at least one keyword and an answer in English or Bangla.'));
        return api('save-answers', { answers: strip(ansDraft) }).then(function (d) { ansDraft = null; return 'Saved ' + d.answers.length + ' chat answers. The chat uses them now.'; });
      }, function () { ansDraft = S.content.answers ? clone(S.content.answers) : clone(repoAnswers || []); draw(); });
    }
    draw(); state();
  }
  function afld(label, f, i, v, bn) {
    return '<div class="field"><label for="a' + f + '-' + i + '"' + (bn ? ' lang="bn"' : '') + '>' + esc(label) + '</label><textarea class="input" rows="3" id="a' + f + '-' + i + '" data-af="' + f + '" data-i="' + i + '"' + (bn ? ' lang="bn"' : '') + '>' + esc(v || '') + '</textarea></div>';
  }

  function faqUnanswered(p) {
    setDirty(0);
    if (!S.stats.chatReadable) { p.innerHTML = '<div class="card">' + chatNote() + '</div>'; return; }
    var list = S.stats.ask || [];
    if (!list.length) { p.innerHTML = '<div class="card empty"><b>Nothing waiting</b>Every question in the last 60 days got an answer.</div>'; return; }
    p.innerHTML = '<div class="card" style="padding:8px 22px"><div class="list">' + list.map(function (a) {
      return '<div class="list-item"><span class="num" title="Times asked">' + a.count + '</span><div class="grow"><b lang="' + (a.lang === 'bn' ? 'bn' : 'en') + '">' + esc(a.q) + '</b><small>' + (a.lang === 'bn' ? 'Bangla page' : 'English page') + ', last asked ' + esc(a.last) + '</small></div>' +
        '<a class="btn small" href="#/faq?tab=answers&new=' + encodeURIComponent(a.q) + '">Answer</a></div>';
    }).join('') + '</div></div>' + (S.stats.feedback && S.stats.feedback.length ? '<section class="card" aria-labelledby="h-fb"><div class="card-head"><div><h2 id="h-fb">Ratings for the chat\'s answers</h2><p class="lead">👍 and 👎 from visitors, last 60 days</p></div></div><table class="data"><thead><tr><th scope="col">Answer</th><th scope="col">👍</th><th scope="col">👎</th></tr></thead><tbody>' +
      S.stats.feedback.map(function (f) { return '<tr><td><code>' + esc(f.answer) + '</code></td><td class="n">' + f.up + '</td><td class="n">' + f.down + '</td></tr>'; }).join('') + '</tbody></table></section>' : '');
  }

  /* ---------------------------------------------------------------- images */

  VIEWS.images = function () {
    setDirty(0);
    var html = '<p class="hint" style="margin-bottom:16px">Use a picture of the same size and shape as the original. The change shows on the website straight away; you can always go back to the original.</p><div class="imgs">';
    S.images.forEach(function (im, i) {
      var rep = S.media[im.path];
      html += '<article class="img" aria-labelledby="im-' + i + '"><div class="pic"><img src="' + esc(rep || '/' + im.path) + '?v=' + Date.now() % 1e6 + '" alt="" loading="lazy"></div>' +
        '<div class="meta"><b id="im-' + i + '">' + esc(im.path) + '</b><small>' + (im.w ? im.w + ' × ' + im.h + ' px, ' : '') + bytes(im.bytes) + '</small>' + (rep ? '<span><span class="pill green">Replaced</span></span>' : '') + '</div>' +
        '<div class="acts"><label class="btn small file-btn">' + icon('upload') + '<span>Replace</span><input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml,image/x-icon,.ico" data-path="' + esc(im.path) + '" aria-label="Replace ' + esc(im.path) + '"></label>' +
        (rep ? '<button type="button" class="btn small ghost" data-restore="' + esc(im.path) + '">' + icon('undo') + 'Original</button>' : '') + '</div></article>';
    });
    html += '</div>';
    view.innerHTML = html;
    $$('input[type=file]', view).forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files[0]; if (!f) return;
        if (f.size > 8 * 1024 * 1024) { toast('That file is too large (8 MB at most).', true); inp.value = ''; return; }
        var fd = new FormData(); fd.append('path', inp.dataset.path); fd.append('file', f);
        var lab = inp.closest('label'); lab.setAttribute('aria-busy', 'true'); lab.querySelector('span').textContent = 'Uploading';
        api('upload', fd, true).then(function () { toast('Picture replaced.'); return reload(true); })
          .catch(function (e) { toast(e.message, true); lab.querySelector('span').textContent = 'Replace'; lab.removeAttribute('aria-busy'); inp.value = ''; });
      });
    });
    $$('[data-restore]', view).forEach(function (b) {
      b.onclick = function () {
        ask({ title: 'Go back to the original picture?', body: esc(b.dataset.restore), ok: 'Use original' }).then(function (y) {
          if (y) api('image-reset', { path: b.dataset.restore }).then(function () { toast('Original picture restored.'); return reload(true); }).catch(function (e) { toast(e.message, true); });
        });
      };
    });
  };

  /* ---------------------------------------------------------------- settings */

  var setDraft = null;
  VIEWS.settings = function () {
    var c = S.content;
    if (!setDraft) setDraft = { seo: clone(c.seo), notice: clone(c.notice), fontsHidden: clone(c.fontsHidden) };
    var d = setDraft;
    var groups = {};
    S.fonts.forEach(function (f) { (groups[f.group] = groups[f.group] || []).push(f); });
    var html = '<section class="card" aria-labelledby="h-seo"><div class="card-head"><div><h2 id="h-seo">Search engines and sharing</h2><p class="lead">The title and description Google, Bing, Facebook and WhatsApp show. Leave empty to keep the original.</p></div></div><div class="grid-2">' +
      ['en', 'bn'].map(function (l) {
        return '<div>' + seoField(l, 'title', d.seo[l].title, 60) + seoField(l, 'description', d.seo[l].description, 160) +
          '<div class="serp" aria-hidden="true" data-serp="' + l + '"></div></div>';
      }).join('') + '</div></section>';

    html += '<section class="card" aria-labelledby="h-notice"><div class="card-head"><div><h2 id="h-notice">Notice banner</h2><p class="lead">A short message at the very top of both pages, for example about a new version.</p></div>' +
      '<label class="switch"><input type="checkbox" id="n-on"' + (d.notice.on ? ' checked' : '') + '><span class="track" aria-hidden="true"></span><span>Show the banner</span></label></div>' +
      '<fieldset style="border:0;padding:0;margin:0 0 16px"><legend class="label" style="margin-bottom:8px">Colour</legend><div class="seg">' +
      [['info', 'Mint'], ['success', 'Green'], ['warning', 'Yellow']].map(function (s) { return '<button type="button" aria-pressed="' + (d.notice.style === s[0]) + '" data-style="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div></fieldset>' +
      '<div class="grid-2"><div class="field"><label for="n-en">English text</label><textarea class="input" id="n-en" rows="2" data-n="en">' + esc(d.notice.en) + '</textarea></div>' +
      '<div class="field"><label for="n-bn" lang="bn">বাংলা লেখা</label><textarea class="input" id="n-bn" rows="2" lang="bn" data-n="bn">' + esc(d.notice.bn) + '</textarea></div></div>' +
      '<div class="notice-preview ' + esc(d.notice.style) + '" id="n-prev" aria-hidden="true"></div></section>';

    html += '<section class="card" aria-labelledby="h-fonts"><div class="card-head"><div><h2 id="h-fonts">Keyboard fonts</h2><p class="lead">Fonts in the Font menu above the typing box. Noto Sans Bengali always stays, as the default.</p></div></div><div class="font-list">' +
      Object.keys(groups).map(function (g) {
        return '<h3>' + esc(g) + '</h3>' + groups[g].map(function (f) {
          var on = d.fontsHidden.indexOf(f.id) < 0;
          return '<label class="switch"><input type="checkbox" data-font="' + esc(f.id) + '"' + (on ? ' checked' : '') + (f.id === 'noto' ? ' disabled' : '') + '><span class="track" aria-hidden="true"></span><span>' + esc(f.name) + '</span></label>';
        }).join('');
      }).join('') + '</div></section>';

    html += '<section class="card danger-zone" aria-labelledby="h-reset"><div class="card-head"><div><h2 id="h-reset">Start again</h2><p class="lead">Put every text, question, answer, picture and setting back to the original website. A backup is kept first, so you can undo this in Account.</p></div>' +
      '<button type="button" class="btn danger" id="reset-all">Reset everything</button></div></section>';
    view.innerHTML = html;
    $$('textarea', view).forEach(autosize);

    function preview() {
      ['en', 'bn'].forEach(function (l) {
        $('[data-serp="' + l + '"]').innerHTML = '<div class="u">bijoybanglaformac.com' + (l === 'bn' ? ' › bn' : '') + '</div><div class="t"' + (l === 'bn' ? ' lang="bn"' : '') + '>' + esc(d.seo[l].title || '(original title)') + '</div><div class="d"' + (l === 'bn' ? ' lang="bn"' : '') + '>' + esc(d.seo[l].description || '(original description)') + '</div>';
      });
      var p = $('#n-prev');
      p.className = 'notice-preview ' + d.notice.style;
      p.innerHTML = (d.notice.en ? '<div>' + plain(d.notice.en) + '</div>' : '') + (d.notice.bn ? '<div lang="bn">' + plain(d.notice.bn) + '</div>' : '') || '<span style="opacity:.7">Preview</span>';
      p.style.opacity = d.notice.on ? 1 : .5;
    }
    view.oninput = function (e) {
      var t = e.target;
      if (t.dataset.seo) { d.seo[t.dataset.l][t.dataset.seo] = t.value; var cnt = t.closest('.field').querySelector('.count'); cnt.textContent = t.value.length + ' / ' + t.dataset.max; cnt.classList.toggle('over', t.value.length > +t.dataset.max); }
      if (t.dataset.n) { d.notice[t.dataset.n] = t.value; autosize(t); }
      if (t.id === 'n-on') d.notice.on = t.checked;
      if (t.dataset.font) { var id = t.dataset.font; d.fontsHidden = d.fontsHidden.filter(function (x) { return x !== id; }); if (!t.checked) d.fontsHidden.push(id); }
      preview(); state();
    };
    view.onchange = view.oninput;
    $$('[data-style]', view).forEach(function (b) { b.onclick = function () { d.notice.style = b.dataset.style; $$('[data-style]', view).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); preview(); state(); }; });
    $('#reset-all').onclick = function () {
      ask({ title: 'Reset the whole website?', body: 'Every change made here goes back to the original. Type RESET to confirm.', input: 'Type RESET', ok: 'Reset everything', danger: true }).then(function (v) {
        if (v === false) return;
        if (v !== 'RESET') { toast('Not reset: type RESET in capitals to confirm.', true); return; }
        api('reset-all', { confirm: 'RESET' }).then(function () { setDraft = null; faqDraft = null; ansDraft = null; textEdits = {}; toast('The website is back to the original.'); return reload(true); }).catch(function (e) { toast(e.message, true); });
      });
    };
    function state() {
      var seoCh = !same(d.seo, c.seo), setCh = !same({ n: d.notice, f: d.fontsHidden.slice().sort() }, { n: c.notice, f: c.fontsHidden.slice().sort() });
      setDirty((seoCh ? 1 : 0) + (setCh ? 1 : 0), function () {
        var first = seoCh ? api('save-seo', d.seo) : Promise.resolve();
        return first.then(function () { return setCh ? api('save-settings', { notice: d.notice, fontsHidden: d.fontsHidden }) : null; })
          .then(function () { setDraft = null; return 'Settings saved.'; });
      }, function () { setDraft = null; go(true); });
    }
    preview(); state();
  };
  function seoField(l, f, v, max) {
    var id = 'seo-' + l + '-' + f, bn = l === 'bn';
    var lab = (bn ? 'বাংলা ' : 'English ') + (f === 'title' ? 'title' : 'description');
    var tag = f === 'title' ? '<input class="input" id="' + id + '"' : '<textarea class="input" rows="3" id="' + id + '"';
    return '<div class="field"><label for="' + id + '"><span>' + lab + '</span><span class="count' + ((v || '').length > max ? ' over' : '') + '">' + (v || '').length + ' / ' + max + '</span></label>' +
      tag + ' data-seo="' + f + '" data-l="' + l + '" data-max="' + max + '"' + (bn ? ' lang="bn"' : '') + (f === 'title' ? ' value="' + esc(v) + '">' : '>' + esc(v) + '</textarea>') + '</div>';
  }

  /* ---------------------------------------------------------------- account */

  VIEWS.account = function () {
    setDirty(0);
    var html = '<div class="grid-2"><section class="card" aria-labelledby="h-pw"><h2 id="h-pw">Change password</h2><p class="lead" style="margin-bottom:18px">At least 12 characters. A short sentence is easy to remember and hard to guess.</p>' +
      '<form id="pw" novalidate>' + pw('cur', 'Current password', 'current-password') + pw('new', 'New password', 'new-password') + pw('rep', 'New password again', 'new-password') +
      '<p class="hint" id="pw-msg" role="alert" style="min-height:1.4em;color:var(--danger)"></p><button class="btn primary" type="submit">Change password</button></form></section>' +
      '<section class="card" aria-labelledby="h-me"><h2 id="h-me">Signed in as ' + esc(S.user) + '</h2><p class="lead" style="margin-bottom:18px">You are signed out automatically after 4 hours without activity.</p>' +
      '<div class="row"><button type="button" class="btn" id="logout">' + icon('out') + 'Sign out</button><a class="btn" href="/" target="_blank" rel="noopener">' + icon('ext') + 'View website</a></div>' +
      '<p class="hint" style="margin-top:18px">Forgotten password? On the server run <code>sudo -u www-data php /var/www/bijoybanglaformac/site/setup.php</code></p></section></div>';
    html += '<section class="card" aria-labelledby="h-bk"><div class="card-head"><div><h2 id="h-bk">Backups</h2><p class="lead">A copy is kept every time something is saved (the last 40).</p></div></div>' +
      (S.backups.length ? '<div class="list">' + S.backups.map(function (b) {
        return '<div class="list-item"><div class="grow"><b>' + when(b.at) + '</b><small>' + bytes(b.bytes) + '</small></div><button type="button" class="btn small" data-bk="' + esc(b.name) + '">' + icon('undo') + 'Restore</button></div>';
      }).join('') + '</div>' : '<div class="empty"><b>No backups yet</b>They start with your first save.</div>') + '</section>';
    html += '<section class="card" aria-labelledby="h-log"><h2 id="h-log" style="margin-bottom:10px">Activity</h2>' + (S.activity.length ? '<div class="list">' + S.activity.map(function (a) {
      return '<div class="list-item"><div class="grow"><b>' + esc(a.what) + '</b><small>' + esc(a.who) + ', ' + when(a.at) + '</small></div></div>';
    }).join('') + '</div>' : '<div class="empty">Nothing yet.</div>') + '</section>';
    view.innerHTML = html;
    $$('.reveal', view).forEach(function (r) { r.onclick = function () { var i = $('#' + r.getAttribute('aria-controls')); var on = i.type === 'password'; i.type = on ? 'text' : 'password'; r.textContent = on ? 'Hide' : 'Show'; r.setAttribute('aria-pressed', String(on)); }; });
    $('#pw').onsubmit = function (e) {
      e.preventDefault();
      var cur = $('#pw-cur').value, nw = $('#pw-new').value, rep = $('#pw-rep').value, msg = $('#pw-msg');
      msg.textContent = '';
      if (!cur || !nw) { msg.textContent = 'Fill in all three boxes.'; return; }
      if (nw.length < 12) { msg.textContent = 'The new password needs at least 12 characters.'; $('#pw-new').focus(); return; }
      if (nw !== rep) { msg.textContent = 'The two new passwords don\'t match.'; $('#pw-rep').focus(); return; }
      var b = e.submitter || $('#pw [type=submit]'); busy(b, true, 'Changing');
      api('password', { current: cur, next: nw }).then(function () { busy(b, false); e.target.reset(); toast('Password changed.'); })
        .catch(function (x) { busy(b, false); msg.textContent = x.message; });
    };
    $('#logout').onclick = function () { api('logout', {}).then(function () { location.reload(); }); };
    $$('[data-bk]', view).forEach(function (b) {
      b.onclick = function () {
        ask({ title: 'Restore this backup?', body: 'The website goes back to how it was then. The current state is backed up first.', ok: 'Restore' }).then(function (y) {
          if (y) api('restore', { name: b.dataset.bk }).then(function () { setDraft = null; faqDraft = null; ansDraft = null; textEdits = {}; toast('Backup restored.'); return reload(true); }).catch(function (x) { toast(x.message, true); });
        });
      };
    });
  };
  function pw(id, label, ac) {
    return '<div class="field"><label for="pw-' + id + '">' + label + '</label><div class="pass-wrap"><input class="input" type="password" id="pw-' + id + '" autocomplete="' + ac + '"><button type="button" class="btn ghost small reveal" aria-controls="pw-' + id + '" aria-pressed="false">Show</button></div></div>';
  }

  /* ---------------------------------------------------------------- Bangla typing */

  // Bijoy / Phonetic / English for every Bangla box, chosen in the top bar (Esc switches)
  var tm = $('#typemode');
  function bnBoxes() { return view.querySelector('textarea[lang="bn"], input[lang="bn"]'); }
  function syncTypemode() { if (window.BnType) { BnType.scan(view); tm.hidden = !bnBoxes(); } }
  if (window.BnType) {
    BnType.onChange(function (m) {
      $$('button', tm).forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.mode === m)); });
    });
    $$('button', tm).forEach(function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the cursor in the box being typed in
      b.addEventListener('click', function () { BnType.setMode(b.dataset.mode); });
    });
    tm.addEventListener('keydown', function (e) {
      var all = $$('button', tm), i = all.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); n.click(); }
    });
    new MutationObserver(syncTypemode).observe(view, { childList: true, subtree: true });
  }

  /* ---------------------------------------------------------------- start */

  reload(false).then(function () { go(); }).catch(function (e) {
    view.innerHTML = '<div class="card"><div class="note warn">' + icon('alert') + '<div>' + esc(e.message) + '</div></div><button class="btn" style="margin-top:16px" onclick="location.reload()">Try again</button></div>';
  });
})();
