<?php
/*
 * Creates the admin login (or changes its password) and the data folder.
 *
 * On the server (run as the web server user so it owns the files):
 *   sudo -u www-data php /var/www/bijoybanglaformac/site/setup.php
 * On your Mac for local testing:
 *   php site/setup.php
 */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
if (!getenv('BIJOY_DATA') && stripos(PHP_OS, 'Darwin') === 0) putenv('BIJOY_DATA=' . dirname(__DIR__) . '/.site-data');
require __DIR__ . '/lib.php';

function ask(string $q, bool $hidden = false): string {
    echo $q;
    if ($hidden && DIRECTORY_SEPARATOR === '/') system('stty -echo');
    $v = trim((string) fgets(STDIN));
    if ($hidden && DIRECTORY_SEPARATOR === '/') { system('stty echo'); echo "\n"; }
    return $v;
}

ensure_dirs();
if (!is_writable(data_dir())) {
    fwrite(STDERR, "Cannot write to " . data_dir() . ".\nCreate it first:\n  sudo mkdir -p " . data_dir() . " && sudo chown www-data:www-data " . data_dir() . "\n");
    exit(1);
}

$file = data_dir() . '/admin.json';
$cur = read_json($file, []);
echo "Bijoy Bangla for Mac - admin login\nData folder: " . data_dir() . "\n\n";
$user = ask('Username' . (!empty($cur['user']) ? " [{$cur['user']}]" : '') . ': ') ?: ($cur['user'] ?? '');
if (!preg_match('/^[A-Za-z0-9._@-]{3,40}$/', $user)) { fwrite(STDERR, "Use 3-40 letters, numbers, dots, dashes or @.\n"); exit(1); }
$pass = ask('Password (at least 12 characters): ', true);
if (mb_strlen($pass) < 12) { fwrite(STDERR, "Too short: use at least 12 characters.\n"); exit(1); }
if (ask('Repeat the password: ', true) !== $pass) { fwrite(STDERR, "The passwords don't match.\n"); exit(1); }

$algo = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
write_json($file, ['user' => $user, 'hash' => password_hash($pass, $algo), 'changed' => gmdate('c')], 0600);
activity($user, 'Login created or password reset from the server');
echo "\nSaved. Sign in at /admin with \"$user\".\n";
