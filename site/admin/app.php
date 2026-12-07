<?php
/*
 * Admin panel: sign-in, the JSON API the panel talks to, and the page itself.
 * Security: one admin login (site/setup.php), password hashed with Argon2id,
 * session cookie limited to /admin (HttpOnly, Secure, SameSite=Strict),
 * CSRF token on every change, sign-in attempts limited per address.
 */
declare(strict_types=1);

const SESSION_IDLE = 4 * 3600;      // signed out after 4 hours without activity
const SESSION_MAX = 12 * 3600;      // and after 12 hours in any case
const LOGIN_TRIES = 5;              // failed attempts allowed...
const LOGIN_WINDOW = 15 * 60;       // ...per 15 minutes per address

function is_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

function admin_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('bbadmin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/admin', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', (string) SESSION_MAX);
    session_start();
}

function admin_user(): ?string {
    admin_session();
    $s = $_SESSION;
    if (empty($s['user'])) return null;
    $now = time();
    if ($now - ($s['seen'] ?? 0) > SESSION_IDLE || $now - ($s['since'] ?? 0) > SESSION_MAX) { admin_logout(); return null; }
    $_SESSION['seen'] = $now;
    return (string) $s['user'];
}

function admin_logout(): void {
    admin_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
    }
    session_destroy();
}

function csrf_token(): string {
    admin_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function fail(string $msg, int $code = 400): void { json_out(['error' => $msg], $code); exit; }

function body(): array {
    $raw = file_get_contents('php://input') ?: '';
    $d = json_decode($raw, true);
    return is_array($d) ? $d : [];
}

function client_key(): string { return hash('sha256', 'bb|' . ($_SERVER['REMOTE_ADDR'] ?? '')); }

function login_blocked(): int {
    $all = read_json(data_dir() . '/attempts.json', []);
    $mine = array_filter($all[client_key()] ?? [], fn($t) => $t > time() - LOGIN_WINDOW);
    if (count($mine) < LOGIN_TRIES) return 0;
    return max(1, (int) ceil((min($mine) + LOGIN_WINDOW - time()) / 60));
}

function login_failed(): void {
    $f = data_dir() . '/attempts.json';
    $all = read_json($f, []);
    $cut = time() - LOGIN_WINDOW;
    foreach ($all as $k => $ts) { $all[$k] = array_values(array_filter($ts, fn($t) => $t > $cut)); if (!$all[$k]) unset($all[$k]); }
    $all[client_key()][] = time();
    write_json($f, $all, 0600);
}

function admin_headers(): void {
    header('X-Robots-Tag: noindex, nofollow');
    header('Cache-Control: no-store');
    header('Referrer-Policy: same-origin');
    header('X-Frame-Options: DENY');
}

function admin_route(string $sub): void {
    admin_headers();
    ensure_dirs();
    if ($sub === '/' || $sub === '') { require __DIR__ . '/ui.php'; admin_page(); return; }
    if (!preg_match('~^/api/([a-z-]+)$~', $sub, $m)) { http_response_code(404); echo 'Not found'; return; }
    $action = $m[1];
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($action === 'login') {
        if ($method !== 'POST') fail('Use POST.', 405);
        if ($wait = login_blocked()) fail("Too many attempts. Try again in $wait minute" . ($wait === 1 ? '' : 's') . '.', 429);
        $b = body();
        $acc = read_json(data_dir() . '/admin.json', null);
        if (!$acc || empty($acc['hash'])) fail('No admin login has been set up yet. Run site/setup.php on the server.', 503);
        $ok = hash_equals((string) $acc['user'], (string) ($b['user'] ?? '')) & password_verify((string) ($b['pass'] ?? ''), (string) $acc['hash']);
        if (!$ok) { login_failed(); usleep(400000); fail('That username and password don\'t match.', 401); }
        admin_session();
        session_regenerate_id(true);
        $_SESSION = ['user' => $acc['user'], 'since' => time(), 'seen' => time(), 'csrf' => bin2hex(random_bytes(32))];
        if (password_needs_rehash($acc['hash'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT)) {
            $acc['hash'] = password_hash((string) $b['pass'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT);
            write_json(data_dir() . '/admin.json', $acc, 0600);
        }
        activity($acc['user'], 'Signed in');
        json_out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
        return;
    }

    $user = admin_user();
    if (!$user) fail('Your session has ended. Sign in again.', 401);
    if ($method !== 'GET') {
        $tok = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf'] ?? '');
        if (!is_string($tok) || !hash_equals(csrf_token(), $tok)) fail('This page is out of date. Reload it and try again.', 403);
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $host = $_SERVER['HTTP_HOST'] ?? '';
        if ($origin && parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '') !== $host) fail('Request from another site refused.', 403);
    }
    session_write_close();   // let parallel requests through; nothing below writes the session

    // One change at a time: each save reads, changes and writes content.json
    $lock = null;
    if ($method !== 'GET') {
        $lock = fopen(data_dir() . '/.lock', 'c');
        if ($lock) flock($lock, LOCK_EX);
    }

    switch ($action) {
        case 'state': api_state($user); return;
        case 'logout': admin_session(); activity($user, 'Signed out'); admin_logout(); json_out(['ok' => true]); return;
        case 'save-text': api_save_text($user); return;
        case 'save-seo': api_save_seo($user); return;
        case 'save-faq': api_save_faq($user); return;
        case 'save-answers': api_save_answers($user); return;
        case 'save-settings': api_save_settings($user); return;
        case 'upload': api_upload($user); return;
        case 'image-reset': api_image_reset($user); return;
        case 'password': api_password($user); return;
        case 'restore': api_restore($user); return;
        case 'reset-all': api_reset_all($user); return;
    }
    fail('Unknown action.', 404);
}

/* ------------------------------------------------------------------ handlers */

function api_state(string $user): void {
    $c = content_load();
    $media = [];
    foreach ($c['images'] as $path => $file) $media[$path] = '/media/' . rawurlencode($file);
    $backups = array_map(fn($f) => ['name' => basename($f), 'bytes' => filesize($f), 'at' => gmdate('c', filemtime($f))],
        array_reverse(glob(data_dir() . '/backups/content-*.json') ?: []));
    json_out([
        'user' => $user,
        'content' => $c,
        'texts' => ['en' => page_defaults('en'), 'bn' => page_defaults('bn')],
        'images' => site_images(),
        'media' => $media,
        'fonts' => font_list(),
        'stats' => stats_summary(),
        'backups' => array_slice($backups, 0, 40),
        'activity' => activity_recent(60),
        'php' => PHP_VERSION,
    ]);
}

function api_save_text(string $user): void {
    $b = body();
    $changes = $b['changes'] ?? null;
    if (!is_array($changes) || !$changes) fail('Nothing to save.');
    $c = content_load();
    $defaults = ['en' => page_defaults('en'), 'bn' => page_defaults('bn')];
    $n = 0;
    foreach ($changes as $ch) {
        $lang = ($ch['lang'] ?? '') === 'bn' ? 'bn' : 'en';
        $key = (string) ($ch['key'] ?? '');
        if (!isset($defaults[$lang][$key])) continue;
        $val = $ch['value'] ?? null;
        if ($val === null || trim((string) $val) === '') { unset($c['text'][$lang][$key]); $n++; continue; }
        $clean = clean_html((string) $val);
        if (norm($clean) === norm($defaults[$lang][$key]['html'])) unset($c['text'][$lang][$key]);
        else $c['text'][$lang][$key] = $clean;
        $n++;
    }
    content_save($c, $user, "Page text: $n change" . ($n === 1 ? '' : 's'));
    json_out(['ok' => true, 'text' => $c['text']]);
}

function norm(string $h): string { return trim(preg_replace('/\s+/u', ' ', $h) ?? $h); }

function api_save_seo(string $user): void {
    $b = body();
    $c = content_load();
    foreach (['en', 'bn'] as $l) {
        $c['seo'][$l] = ['title' => clean_plain((string) ($b[$l]['title'] ?? ''), 120), 'description' => clean_plain((string) ($b[$l]['description'] ?? ''), 320)];
    }
    content_save($c, $user, 'Search engine title and description');
    json_out(['ok' => true, 'seo' => $c['seo']]);
}

function api_save_faq(string $user): void {
    $b = body();
    $list = $b['faq'] ?? null;
    if (!is_array($list)) fail('Nothing to save.');
    $out = [];
    foreach (array_slice($list, 0, 60) as $f) {
        $id = preg_replace('/[^a-z0-9-]/', '', strtolower((string) ($f['id'] ?? ''))) ?: 'q' . bin2hex(random_bytes(3));
        $item = ['id' => $id];
        foreach (['q_en', 'q_bn'] as $k) $item[$k] = clean_html(strip_tags((string) ($f[$k] ?? ''), '<b><i><em><strong><code><kbd>'));
        foreach (['a_en', 'a_bn'] as $k) $item[$k] = clean_html((string) ($f[$k] ?? ''));
        if ($item['q_en'] === '' && $item['q_bn'] === '') continue;
        $out[] = $item;
    }
    $c = content_load();
    $c['faq'] = $out;
    content_save($c, $user, 'Extra questions (' . count($out) . ')');
    json_out(['ok' => true, 'faq' => $out]);
}

function api_save_answers(string $user): void {
    $b = body();
    $list = $b['answers'] ?? null;
    $c = content_load();
    if ($list === null) {
        $c['answers'] = null;
        content_save($c, $user, 'Chat answers reset to the ones in my-answers.js');
        json_out(['ok' => true, 'answers' => null]);
        return;
    }
    if (!is_array($list)) fail('Nothing to save.');
    $out = []; $seen = [];
    foreach (array_slice($list, 0, 300) as $a) {
        $id = preg_replace('/[^a-z0-9-]/', '', strtolower((string) ($a['id'] ?? ''))) ?: 'answer-' . bin2hex(random_bytes(3));
        while (isset($seen[$id])) $id .= '-2';
        $seen[$id] = true;
        $kw = [];
        foreach ((array) ($a['keywords'] ?? []) as $k) { $k = mb_strtolower(clean_plain((string) $k, 80)); if ($k !== '') $kw[$k] = true; }
        $item = ['id' => $id, 'keywords' => array_keys($kw), 'en' => clean_html((string) ($a['en'] ?? '')), 'bn' => clean_html((string) ($a['bn'] ?? ''))];
        $p = (int) ($a['priority'] ?? 0);
        if ($p > 0) $item['priority'] = min(2, $p);
        if (!$item['keywords'] || ($item['en'] === '' && $item['bn'] === '')) continue;
        $out[] = $item;
    }
    $c['answers'] = $out;
    content_save($c, $user, 'Chat answers (' . count($out) . ')');
    json_out(['ok' => true, 'answers' => $out]);
}

function api_save_settings(string $user): void {
    $b = body();
    $c = content_load();
    $what = [];
    if (isset($b['notice']) && is_array($b['notice'])) {
        $n = $b['notice'];
        $c['notice'] = ['on' => !empty($n['on']), 'style' => in_array($n['style'] ?? '', ['info', 'success', 'warning'], true) ? $n['style'] : 'info',
                        'en' => clean_html((string) ($n['en'] ?? '')), 'bn' => clean_html((string) ($n['bn'] ?? ''))];
        $what[] = 'notice ' . ($c['notice']['on'] ? 'on' : 'off');
    }
    if (isset($b['fontsHidden']) && is_array($b['fontsHidden'])) {
        $ids = array_column(font_list(), 'id');
        $c['fontsHidden'] = array_values(array_intersect($ids, array_map('strval', $b['fontsHidden'])));
        $c['fontsHidden'] = array_values(array_diff($c['fontsHidden'], ['noto']));
        $what[] = count($c['fontsHidden']) . ' fonts hidden';
    }
    content_save($c, $user, 'Settings: ' . implode(', ', $what));
    json_out(['ok' => true, 'notice' => $c['notice'], 'fontsHidden' => $c['fontsHidden']]);
}

function api_upload(string $user): void {
    $path = (string) ($_POST['path'] ?? '');
    $known = array_column(site_images(), 'path');
    if (!in_array($path, $known, true)) fail('Unknown picture.');
    $f = $_FILES['file'] ?? null;
    if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail(($f['error'] ?? 0) === UPLOAD_ERR_INI_SIZE || ($f['error'] ?? 0) === UPLOAD_ERR_FORM_SIZE ? 'That file is too large.' : 'The upload did not arrive. Try again.');
    if ($f['size'] > 8 * 1024 * 1024) fail('That file is too large (8 MB at most).');
    $ext = strtolower(pathinfo((string) $f['name'], PATHINFO_EXTENSION));
    if ($ext === 'jpeg') $ext = 'jpg';
    if (!isset(IMAGE_TYPES[$ext])) fail('Use a PNG, JPG, WebP, AVIF, GIF, SVG or ICO file.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    $okMime = ['png' => ['image/png'], 'jpg' => ['image/jpeg'], 'webp' => ['image/webp'], 'gif' => ['image/gif'], 'avif' => ['image/avif'],
               'svg' => ['image/svg+xml', 'text/xml', 'application/xml', 'text/plain', 'text/html'], 'ico' => ['image/x-icon', 'image/vnd.microsoft.icon', 'application/octet-stream']];
    if (!in_array($mime, $okMime[$ext], true)) fail("That file is not really a .$ext picture.");
    if ($ext === 'svg' && !svg_is_safe((string) file_get_contents($f['tmp_name']))) fail('That SVG contains scripts or links, which are not allowed.');
    $orig = strtolower(pathinfo($path, PATHINFO_EXTENSION));
    $name = preg_replace('/[^a-z0-9-]/', '-', strtolower(pathinfo($path, PATHINFO_FILENAME))) . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
    if (!move_uploaded_file($f['tmp_name'], data_dir() . '/media/' . $name)) fail('Could not store the file on the server.');
    @chmod(data_dir() . '/media/' . $name, 0644);
    $c = content_load();
    $old = $c['images'][$path] ?? null;
    $c['images'][$path] = $name;
    content_save($c, $user, "Replaced picture $path" . ($ext !== $orig ? " (now .$ext)" : ''));
    if ($old) keep_or_delete_media($old, $c);
    json_out(['ok' => true, 'url' => '/media/' . rawurlencode($name), 'images' => $c['images']]);
}

/** Old uploads stay while a backup might still point to them; tidy those older than 90 days */
function keep_or_delete_media(string $old, array $c): void {
    foreach (glob(data_dir() . '/media/*') ?: [] as $m) {
        if (in_array(basename($m), $c['images'], true)) continue;
        if (filemtime($m) < time() - 90 * 86400) @unlink($m);
    }
}

function api_image_reset(string $user): void {
    $b = body();
    $path = (string) ($b['path'] ?? '');
    $c = content_load();
    if (!isset($c['images'][$path])) fail('That picture has not been replaced.');
    unset($c['images'][$path]);
    content_save($c, $user, "Restored the original picture $path");
    json_out(['ok' => true, 'images' => $c['images']]);
}

function api_password(string $user): void {
    $b = body();
    $acc = read_json(data_dir() . '/admin.json', null);
    if (!$acc || !password_verify((string) ($b['current'] ?? ''), (string) $acc['hash'])) { login_failed(); fail('Your current password is not right.', 403); }
    $next = (string) ($b['next'] ?? '');
    if (mb_strlen($next) < 12) fail('Use at least 12 characters.');
    if ($next === (string) ($b['current'] ?? '')) fail('Choose a password different from the current one.');
    $acc['hash'] = password_hash($next, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT);
    $acc['changed'] = gmdate('c');
    write_json(data_dir() . '/admin.json', $acc, 0600);
    activity($user, 'Changed the password');
    json_out(['ok' => true]);
}

function api_restore(string $user): void {
    $b = body();
    $name = basename((string) ($b['name'] ?? ''));
    $file = data_dir() . '/backups/' . $name;
    if (!preg_match('/^content-\d{8}-\d{6}\.json$/', $name) || !is_file($file)) fail('That backup no longer exists.');
    $data = read_json($file, null);
    if (!is_array($data)) fail('That backup cannot be read.');
    $c = array_replace(content_defaults(), array_intersect_key($data, content_defaults()));
    content_save($c, $user, 'Restored the backup from ' . preg_replace('/^content-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d).*/', '$1-$2-$3 $4:$5 UTC', $name));
    json_out(['ok' => true]);
}

function api_reset_all(string $user): void {
    $b = body();
    if (($b['confirm'] ?? '') !== 'RESET') fail('Type RESET to confirm.');
    content_save(content_defaults(), $user, 'Reset everything to the original website');
    json_out(['ok' => true]);
}
