/* Bangla typing for every Bangla box in the admin panel: Bijoy, Phonetic (Avro rules,
   with dictionary suggestions) or English, chosen in the top bar; Esc switches.
   Uses the website's own engines: /bijoy-engine.js and /avro-phonetic.js. */
window.BnType = (function () {
  'use strict';
  var MODES = ['bijoy', 'phonetic', 'english'], mode = 'bijoy', listeners = [];
  try { var saved = localStorage.getItem('adminTypeMode'); if (MODES.indexOf(saved) >= 0) mode = saved; } catch (e) {}
  var hasAvro = function () { return typeof OmicronLab !== 'undefined' && OmicronLab.Avro && OmicronLab.Avro.Phonetic; };
  var hasBijoy = function () { return typeof Bijoy !== 'undefined'; };
  var state = new WeakMap();          // box -> { base, raw, tail, pick }
  var quiet = false;                  // true while we announce our own change
  var sugBar = document.createElement('div');
  sugBar.className = 'bt-suggest'; sugBar.setAttribute('role', 'listbox'); sugBar.setAttribute('aria-label', 'Word suggestions'); sugBar.hidden = true;
  var active = null;

  function S(el) { var s = state.get(el); if (!s) { s = { base: el.value, raw: '', tail: '', pick: 0 }; state.set(el, s); } return s; }

  /* ---------- Phonetic word suggestions (same method as the website's chat) ---------- */
  var dict = null, dictIndex = null, dictLoading = false, sugCache = { key: '', list: [] };
  function loadDict() {
    if (dict || dictLoading) return;
    dictLoading = true;
    fetch('/bn-words.txt').then(function (r) { return r.ok ? r.text() : ''; }).then(function (txt) {
      var lines = txt.split('\n'), abc = Array.from(lines[1] || '');
      if (!abc.length) return;
      var decode = function (w) { var o = ''; for (var i = 0; i < w.length; i++) o += abc[w.charCodeAt(i) - 33] || ''; return o; };
      dict = []; dictIndex = {};
      for (var i = 2; i < lines.length; i++) {
        if (!lines[i]) continue;
        var w = decode(lines[i]); dict.push(w);
        var f = w.charAt(0); (dictIndex[f] = dictIndex[f] || []).push(w);
      }
      sugCache.key = '';
      if (active && S(active).raw && mode === 'phonetic') draw(active);
    }).catch(function () {}).then(function () { dictLoading = false; });
  }
  var V = '(?:া|আ|অ|য়া|এ)';
  var TOKENS = [
    ['t``', 'ৎ'], ['kkh', 'ক্ষ'], ['kSh', 'ক্ষ'], ['rri', '(?:ৃ|ঋ|রি)'], ['oi', '(?:ৈ|ঐ|োই|ই)'], ['ou', '(?:ৌ|ঔ|োউ)'],
    ['kh', '(?:খ|ক্ষ)'], ['gh', 'ঘ'], ['Ng', 'ঙ'], ['ng', '(?:ং|ঙ|ঙ্গ)'], ['ch', '(?:ছ|চ)'], ['jh', 'ঝ'], ['NG', 'ঞ'],
    ['Th', 'ঠ'], ['Dh', 'ঢ'], ['th', '(?:থ|ঠ)'], ['dh', '(?:ধ|ঢ)'], ['ph', 'ফ'], ['bh', 'ভ'], ['Sh', 'ষ'], ['sh', '(?:শ|ষ|স|স্ব)'], ['Rh', 'ঢ়'],
    ['k', 'ক'], ['g', '(?:গ|জ্ঞ)'], ['c', '(?:চ|ছ)'], ['j', '(?:জ|য)'], ['T', '(?:ট|ত)'], ['t', '(?:ত|ট|ৎ)'], ['D', '(?:ড|দ)'], ['d', '(?:দ|ড)'],
    ['N', '(?:ণ|ন)'], ['n', '(?:ন|ণ|ং)'], ['p', 'প'], ['f', 'ফ'], ['b', 'ব'], ['v', 'ভ'], ['m', 'ম'], ['z', '(?:য|জ)'], ['y', '(?:য়|্য|ই)'],
    ['Y', 'য়'], ['r', '(?:র|ড়|ঋ|ৃ)'], ['R', '(?:ড়|ঢ়)'], ['l', 'ল'], ['S', '(?:শ|ষ)'], ['s', '(?:স|শ|ষ|স্ব)'], ['h', '(?:হ|ঃ)'], ['w', '(?:ও|ব|্ব)'],
    ['x', 'ক্স'], ['q', 'ক'],
    ['a', V], ['i', '(?:ি|ী|ই|ঈ|য়ি)'], ['I', '(?:ী|ঈ)'], ['u', '(?:ু|ূ|উ|ঊ)'], ['U', '(?:ূ|ঊ)'], ['e', '(?:ে|এ|্যা|অ্যা|য়ে)'],
    ['o', '(?:ো|অ|ও|য়ো)?'], ['O', '(?:ো|ও)'], ['^', 'ঁ'], [':', 'ঃ']
  ];
  var VOWELS = /^(?:a|i|I|u|U|e|o|O|oi|ou|rri)$/;
  function pieces(r) {
    var out = [], i = 0, prevCons = false, prevTok = '';
    while (i < r.length) {
      var hit = null, t;
      for (t = 0; t < TOKENS.length && !hit; t++) if (r.substr(i, TOKENS[t][0].length) === TOKENS[t][0]) hit = TOKENS[t];
      for (t = 0; t < TOKENS.length && !hit; t++) if (r.substr(i, TOKENS[t][0].length).toLowerCase() === TOKENS[t][0].toLowerCase()) hit = TOKENS[t];
      if (!hit) return null;
      var cons = !VOWELS.test(hit[0]) && hit[0] !== '^' && hit[0] !== ':';
      var piece = (cons && prevCons ? '্?' : '') + hit[1];
      if (cons && prevCons && hit[0] === prevTok) piece = '(?:' + piece + '|্য)';
      out.push(piece.normalize('NFC'));
      prevCons = cons; prevTok = hit[0]; i += hit[0].length;
    }
    return out;
  }
  function starts(ps) {
    var set = {}, k = 0;
    while (k < ps.length) {
      var p = ps[k], optional = /\)\?$/.test(p);
      p.replace(/^\(\?:/, '').replace(/\)\??$/, '').split('|').forEach(function (alt) { if (alt) set[alt.charAt(0)] = 1; });
      if (!optional) break;
      k++;
    }
    return Object.keys(set);
  }
  var SUFFIXES = [['der', 'দের'], ['er', 'ের'], ['r', 'র'], ['ke', 'কে'], ['te', 'তে'], ['ra', 'রা'], ['gulo', 'গুলো'], ['ta', 'টা'], ['ti', 'টি'], ['e', 'ে']];
  var matchCache = {};
  function matches(r) {
    if (matchCache[r]) return matchCache[r].slice();
    var ps = pieces(r), found = [];
    if (ps && ps.length) {
      var re = new RegExp('^' + ps.join('') + '$');
      starts(ps).forEach(function (f) { var b = dictIndex[f] || []; for (var k = 0; k < b.length; k++) if (re.test(b[k])) found.push(b[k]); });
    }
    matchCache[r] = found;
    return found.slice();
  }
  function distance(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function suggestFor(r) {
    var key = r + '|' + (dict ? 1 : 0);
    if (sugCache.key === key) return sugCache.list;
    var avro = OmicronLab.Avro.Phonetic.parse(r).normalize('NFC');
    var found = dict && /^[A-Za-z`^:]+$/.test(r) ? matches(r) : [];
    if (dict && (!found.length || distance(found[0], avro) > 1)) {
      SUFFIXES.forEach(function (sf) {
        if (r.length - sf[0].length < 2 || r.slice(-sf[0].length) !== sf[0]) return;
        matches(r.slice(0, -sf[0].length)).slice(0, 4).forEach(function (w) { found.push(w + sf[1]); });
      });
    }
    var seen = {};
    found = found.filter(function (w) { return seen[w] ? false : (seen[w] = 1); });
    found.sort(function (x, y) { return (distance(x, avro) - distance(y, avro)) || (x.length - y.length); });
    var list = found.slice(0, 5), i0 = list.indexOf(avro);
    if (i0 > 0) list.splice(i0, 1);
    if (i0 !== 0) list.splice(list.length && distance(list[0], avro) <= 1 ? 1 : 0, 0, avro);
    if (list.length > 6) list.length = 6;
    sugCache = { key: key, list: list };
    return list;
  }

  /* ---------- One box ---------- */
  function conv(s) {
    if (!s.raw) return '';
    if (mode === 'bijoy' && hasBijoy()) return Bijoy.render(Array.from(s.raw));
    if (mode === 'phonetic' && hasAvro()) { var list = suggestFor(s.raw); return list[Math.min(s.pick, list.length - 1)]; }
    return s.raw;
  }
  function expected(el) { var s = S(el); return s.base + conv(s) + s.tail; }
  function resync(el) {
    var s = S(el), v = el.value, a = el.selectionStart == null ? v.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
    s.base = v.slice(0, a); s.tail = v.slice(b); s.raw = ''; s.pick = 0;
  }
  function finish(el) { var s = S(el); s.base += conv(s); s.raw = ''; s.pick = 0; }
  function inWord(ch) {
    if (mode === 'bijoy') return hasBijoy() && Bijoy.isMapped(ch);
    if (mode === 'phonetic') return /[A-Za-z`^:$0-9]/.test(ch);
    return false;
  }
  function addText(el, t) {
    var s = S(el);
    Array.from(t).forEach(function (ch) {
      if (inWord(ch)) { s.raw += ch; s.pick = 0; return; }
      finish(el);
      s.base += mode === 'phonetic' && ch === '.' ? '।' : ch;   // as in Avro, a full stop is the দাঁড়ি
    });
  }
  function draw(el) {
    var s = S(el), mid = conv(s);
    el.value = s.base + mid + s.tail;
    var c = s.base.length + mid.length;
    try { el.setSelectionRange(c, c); } catch (e) {}
    quiet = true;
    el.dispatchEvent(new Event('input', { bubbles: true }));   // the admin page keeps its own copy of the text
    quiet = false;
    showSuggestions(el);
  }
  function showSuggestions(el) {
    var s = S(el);
    if (mode !== 'phonetic' || !s.raw || !hasAvro() || el !== active) { sugBar.hidden = true; sugBar.innerHTML = ''; return; }
    if (sugBar.previousElementSibling !== el) el.insertAdjacentElement('afterend', sugBar);
    var list = suggestFor(s.raw);
    sugBar.innerHTML = '';
    list.forEach(function (w, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = w; b.lang = 'bn'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === s.pick));
      if (i === s.pick) b.className = 'on';
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { s.pick = i; finish(el); s.base += ' '; draw(el); el.focus(); });
      sugBar.appendChild(b);
    });
    var en = document.createElement('button');
    en.type = 'button'; en.className = 'latin'; en.textContent = s.raw; en.lang = 'en';
    en.addEventListener('mousedown', function (e) { e.preventDefault(); });
    en.addEventListener('click', function () { s.base += s.raw; s.raw = ''; s.pick = 0; s.base += ' '; draw(el); el.focus(); });
    sugBar.appendChild(en);
    sugBar.hidden = false;
  }

  function attach(el) {
    if (el.dataset.bnt) return;
    el.dataset.bnt = '1';
    el.addEventListener('focus', function () { active = el; resync(el); });
    el.addEventListener('blur', function () {
      if (el.value === expected(el) && S(el).raw) { finish(el); draw(el); }
      setTimeout(function () { if (active === el && document.activeElement !== el) { active = null; sugBar.hidden = true; } }, 150);
    });
    el.addEventListener('click', function () { if (el.value !== expected(el) || el.selectionStart !== S(el).base.length + conv(S(el)).length) resync(el); });
    // Computers: the key's place on the keyboard decides the letter (any keyboard language)
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); next(); return; }
      if (mode === 'english' || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
      var s = S(el);
      if (el.value !== expected(el) || el.selectionStart !== el.selectionEnd || el.selectionStart !== s.base.length + conv(s).length) resync(el);
      if (e.key === 'Backspace') {
        if (s.raw) { e.preventDefault(); s.raw = Array.from(s.raw).slice(0, -1).join(''); s.pick = 0; draw(el); }
        return;
      }
      if (e.key === 'Enter') { if (s.raw) { finish(el); draw(el); } if (el.tagName === 'INPUT') return; return; }
      if (mode === 'phonetic' && s.raw && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || (e.key === 'Tab' && !e.shiftKey))) {
        var n = suggestFor(s.raw).length;
        e.preventDefault(); s.pick = (s.pick + (e.key === 'ArrowUp' ? n - 1 : 1)) % n; draw(el); return;
      }
      var ch = null;
      if (mode === 'bijoy' && e.code && hasBijoy()) ch = Bijoy.usChar(e.code, e.shiftKey);
      if (ch && e.key && e.key.length === 1 && /[a-z]/i.test(e.key) && e.key.toLowerCase() === ch.toLowerCase()) ch = e.key;
      if (!ch && e.key && e.key.length === 1) ch = e.key;
      if (!ch) return;
      e.preventDefault();
      if (ch === ' ') { finish(el); s.base += ' '; } else addText(el, ch);
      draw(el);
    });
    // Phones and tablets: keyboards that only send the text they insert
    el.addEventListener('input', function () {
      if (quiet || mode === 'english') return;
      var s = S(el), v = el.value, was = conv(s);
      if (v.length >= s.base.length + s.tail.length && v.slice(0, s.base.length) === s.base && v.slice(v.length - s.tail.length) === s.tail) {
        var mid = v.slice(s.base.length, v.length - s.tail.length);
        if (mid.length > was.length && mid.slice(0, was.length) === was) { addText(el, mid.slice(was.length)); draw(el); return; }
        if (mid.length < was.length && was.slice(0, mid.length) === mid && s.raw) { s.raw = Array.from(s.raw).slice(0, -1).join(''); draw(el); return; }
        if (mid === was) return;
      }
      resync(el);
    });
  }

  function scan(root) { (root || document).querySelectorAll('textarea[lang="bn"], input[lang="bn"]').forEach(attach); }
  function setMode(m) {
    if (MODES.indexOf(m) < 0) return;
    if (active) { if (active.value !== expected(active)) resync(active); finish(active); }
    mode = m;
    try { localStorage.setItem('adminTypeMode', m); } catch (e) {}
    if (m === 'phonetic') loadDict();
    if (active) showSuggestions(active);
    listeners.forEach(function (fn) { fn(mode); });
  }
  function next() { setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); }
  if (mode === 'phonetic') loadDict();

  return { scan: scan, setMode: setMode, next: next, mode: function () { return mode; }, onChange: function (fn) { listeners.push(fn); fn(mode); } };
})();
