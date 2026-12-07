<?php
/*
 * Front door for the pages that the admin panel can change.
 * nginx sends these paths here; everything else is served as plain files.
 *
 *   /  /index.html  /bn/  /bn/index.html   pages with the admin's changes
 *   /my-answers.js                         chat answers
 *   /media/<file>                          replaced pictures
 *   /admin  /admin/api/<action>            admin panel
 */

declare(strict_types=1);
require __DIR__ . '/lib.php';

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rawurldecode($path);

function send_static(string $file, string $type, string $cache): void {
    header('Content-Type: ' . $type);
    header('Cache-Control: ' . $cache);
    header('Content-Length: ' . filesize($file));
    readfile($file);
}

try {
    if ($path === '/' || $path === '/index.html' || $path === '/bn/' || $path === '/bn/index.html') {
        $lang = str_starts_with($path, '/bn/') ? 'bn' : 'en';
        $html = render_page($lang);
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-cache');
        header('Content-Language: ' . $lang);
        echo $html;
        exit;
    }

    if ($path === '/my-answers.js') {
        header('Content-Type: application/javascript; charset=utf-8');
        header('Cache-Control: no-cache');
        echo isset($_GET['src']) && $_GET['src'] === 'repo' ? (string) file_get_contents(docs_dir() . '/my-answers.js') : answers_js();
        exit;
    }

    if (preg_match('~^/media/([A-Za-z0-9._-]+)$~', $path, $m)) {
        $file = data_dir() . '/media/' . $m[1];
        $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
        if (!is_file($file) || !isset(IMAGE_TYPES[$ext])) { http_response_code(404); exit; }
        if ($ext === 'svg') header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:");
        send_static($file, IMAGE_TYPES[$ext], 'public, max-age=31536000, immutable');
        exit;
    }

    if ($path === '/admin' || str_starts_with($path, '/admin/')) {
        require __DIR__ . '/admin/app.php';
        admin_route(substr($path, strlen('/admin')) ?: '/');
        exit;
    }

    http_response_code(404);
    echo 'Not found';
} catch (Throwable $e) {
    error_log('[bijoy-site] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    // The public pages fall back to the plain files if anything goes wrong
    if (($path === '/' || $path === '/index.html' || str_starts_with($path, '/bn/')) && !headers_sent()) {
        header('Content-Type: text/html; charset=utf-8');
        readfile(page_file(str_starts_with($path, '/bn/') ? 'bn' : 'en'));
        exit;
    }
    if (!headers_sent()) http_response_code(500);
    echo str_starts_with($path, '/admin/api/') ? json_encode(['error' => 'Something went wrong on the server. Details are in the PHP error log.']) : 'Server error';
}
