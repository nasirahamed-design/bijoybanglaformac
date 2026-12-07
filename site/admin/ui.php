<?php
declare(strict_types=1);

function admin_page(): void {
    $user = admin_user();
    $csrf = $user ? csrf_token() : '';
    $css = (string) file_get_contents(__DIR__ . '/admin.css');
    header('Content-Type: text/html; charset=utf-8');
    $logo = '<picture><source srcset="/logo-dark.svg" media="(prefers-color-scheme: dark)"><img src="/logo.svg" alt="" width="92" height="61" class="logo"></picture>';
    ?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#F5F5F7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0E0F10" media="(prefers-color-scheme: dark)">
<meta name="csrf" content="<?= htmlspecialchars($csrf) ?>">
<title><?= $user ? 'Admin' : 'Sign in' ?> - Bijoy Bangla for Mac</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style><?= $css ?></style>
</head>
<body>
<?php if (!$user): ?>
<main class="login" id="main">
  <div class="login-card">
    <?= $logo ?>
    <h1>Sign in</h1>
    <p>Manage the Bijoy Bangla for Mac website.</p>
    <form id="login" novalidate>
      <div class="field">
        <label for="user">Username</label>
        <input class="input" id="user" name="user" autocomplete="username" autocapitalize="none" spellcheck="false" required>
      </div>
      <div class="field">
        <label for="pass">Password</label>
        <div class="pass-wrap">
          <input class="input" id="pass" name="pass" type="password" autocomplete="current-password" required>
          <button type="button" class="btn ghost small reveal" aria-controls="pass" aria-pressed="false">Show</button>
        </div>
      </div>
      <p id="err" class="hint" role="alert" style="color:var(--danger);min-height:1.5em"></p>
      <button class="btn primary" type="submit">Sign in</button>
    </form>
    <p class="login-foot"><a href="/">Back to the website</a></p>
  </div>
</main>
<script>
(function () {
  var f = document.getElementById('login'), err = document.getElementById('err'), btn = f.querySelector('[type=submit]');
  var rev = f.querySelector('.reveal'), pass = document.getElementById('pass');
  rev.addEventListener('click', function () { var on = pass.type === 'password'; pass.type = on ? 'text' : 'password'; rev.textContent = on ? 'Hide' : 'Show'; rev.setAttribute('aria-pressed', String(on)); });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var u = f.user.value.trim(), p = f.pass.value;
    f.user.setAttribute('aria-invalid', String(!u)); pass.setAttribute('aria-invalid', String(!p));
    if (!u || !p) { err.textContent = 'Enter your username and password.'; (u ? pass : f.user).focus(); return; }
    btn.disabled = true; btn.innerHTML = '<span class="spin" aria-hidden="true"></span> Signing in';
    fetch('/admin/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ user: u, pass: p }) })
      .then(function (r) { return r.text().then(function (t) { var d; try { d = JSON.parse(t); } catch (x) { d = { error: 'The server answered with a web page instead of the admin panel (' + r.status + '). Another program may be using this address: stop any other local web server and try again.' }; } return { ok: r.ok, d: d }; }); })
      .then(function (r) { if (r.ok) location.reload(); else throw new Error(r.d.error || 'Sign-in failed.'); })
      .catch(function (x) { err.textContent = x.message || 'Could not reach the server.'; btn.disabled = false; btn.textContent = 'Sign in'; pass.select(); });
  });
  f.user.focus();
})();
</script>
<?php else: ?>
<a class="skip" href="#view">Skip to content</a>
<div class="app">
  <aside class="side" aria-label="Admin">
    <a class="brand" href="#/dashboard"><picture><source srcset="/logo-dark.svg" media="(prefers-color-scheme: dark)"><img src="/logo.svg" alt="" width="60" height="40"></picture><span><b>Bijoy Bangla</b><small>Website admin</small></span></a>
    <nav class="nav" aria-label="Sections" data-nav></nav>
    <div class="side-foot">
      <div class="who"><span class="avatar" aria-hidden="true"><?= htmlspecialchars(strtoupper(mb_substr($user, 0, 1))) ?></span><span><b><?= htmlspecialchars($user) ?></b><small>Administrator</small></span></div>
      <a class="btn small" href="/" target="_blank" rel="noopener">View website</a>
    </div>
  </aside>
  <div class="main">
    <header class="top" id="topbar">
      <a class="m-brand" href="#/dashboard" aria-label="Dashboard"><picture><source srcset="/logo-dark.svg" media="(prefers-color-scheme: dark)"><img src="/logo.svg" alt="" width="44" height="29"></picture></a>
      <div><h1 id="title" tabindex="-1">Dashboard</h1><p class="sub" id="subtitle"></p></div>
      <div class="actions" id="actions"></div>
      <div class="seg typemode" id="typemode" role="radiogroup" aria-label="Bangla typing" title="Bangla typing - Esc switches" hidden>
        <button type="button" role="radio" data-mode="bijoy" aria-checked="false" aria-label="Bijoy"><span class="full">Bijoy</span><span class="short" lang="bn" aria-hidden="true">বিজয়</span></button>
        <button type="button" role="radio" data-mode="phonetic" aria-checked="false" aria-label="Phonetic"><span class="full">Phonetic</span><span class="short" aria-hidden="true">Phon</span></button>
        <button type="button" role="radio" data-mode="english" aria-checked="false" aria-label="English"><span class="full">English</span><span class="short" aria-hidden="true">EN</span></button>
      </div>
      <a class="btn icon ghost m-account" href="#/account" aria-label="Account"><span class="avatar" aria-hidden="true"><?= htmlspecialchars(strtoupper(mb_substr($user, 0, 1))) ?></span></a>
    </header>
    <main class="view" id="view" tabindex="-1"><div class="loading" role="status"><span class="spin" aria-hidden="true" style="width:28px;height:28px;border:3px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite"></span>Loading</div></main>
  </div>
  <nav class="tabbar" aria-label="Sections" data-nav="tabs"></nav>
</div>
<div class="savebar" id="savebar" role="region" aria-label="Unsaved changes" hidden>
  <span class="label" id="savemsg">Unsaved changes</span>
  <button type="button" class="btn ghost small" id="discard">Discard</button>
  <button type="button" class="btn primary small" id="save">Save changes</button>
</div>
<div class="toasts" id="toasts" role="status" aria-live="polite"></div>
<dialog id="dlg"><form method="dialog"><h2 id="dlg-t"></h2><div id="dlg-b"></div><div class="row"><button class="btn" value="cancel" id="dlg-no">Cancel</button><button class="btn primary" value="ok" id="dlg-ok">OK</button></div></form></dialog>
<script src="/bijoy-engine.js"></script>
<script src="/avro-phonetic.js"></script>
<script><?= file_get_contents(__DIR__ . '/bn-typing.js') ?></script>
<script><?= file_get_contents(__DIR__ . '/admin.js') ?></script>
<?php endif; ?>
</body>
</html>
<?php
}
