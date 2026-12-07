<?php
/*
 * Local testing with PHP's built-in server (acts like nginx on the VPS):
 *
 *   cd ~/Projects/BijoyBangla
 *   php site/setup.php                       # once: choose a username and password
 *   php -S localhost:8000 -t docs site/dev-server.php
 *
 * Admin changes are kept in .site-data/ (not in git).
 */
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (preg_match('~^/($|index\.html$|bn/$|bn/index\.html$|my-answers\.js$|media/|admin(/|$))~', $path)) {
    require __DIR__ . '/front.php';
    return true;
}
// Folders like /privacy/ need their index.html
$file = __DIR__ . '/../docs' . $path;
if (is_dir($file) && is_file(rtrim($file, '/') . '/index.html')) {
    if (substr($path, -1) !== '/') { header('Location: ' . $path . '/'); return true; }
    header('Content-Type: text/html; charset=utf-8');
    readfile(rtrim($file, '/') . '/index.html');
    return true;
}
return false;
