<?php
/*
 * Bijoy Bangla for Mac - website renderer and admin panel, shared code.
 *
 * The pages in docs/ stay the source of truth for layout and default text.
 * Everything changed in the admin panel is kept in one file on the server,
 * DATA/content.json (outside git), and applied when a page is served:
 *
 *   text      { en: {key: html}, bn: {key: html} }   overrides data-i18n text
 *   seo       { en: {title, description}, bn: {...} }
 *   faq       [ {id, q_en, a_en, q_bn, a_bn} ]          extra questions
 *   answers   null | [ {id, keywords[], en, bn, priority} ]  chat answers
 *   images    { "img/x.webp": "x-1a2b.webp" }            replaced images
 *   notice    { on, style, en, bn }                      banner at the top
 *   fontsHidden [ "galada", ... ]                        fonts left out of the menu
 */

declare(strict_types=1);

const SITE_URL = 'https://bijoybanglaformac.com';

function root_dir(): string { return dirname(__DIR__); }
function docs_dir(): string { return root_dir() . '/docs'; }

function data_dir(): string {
    $d = getenv('BIJOY_DATA');
    if ($d) return rtrim($d, '/');
    return PHP_SAPI === 'cli-server' ? root_dir() . '/.site-data' : '/var/lib/bijoy-site';
}

function stats_dir(): string {
    $d = getenv('BIJOY_STATS');
    if ($d) return rtrim($d, '/');
    return PHP_SAPI === 'cli-server' ? root_dir() . '/.site-data/stats' : '/var/lib/bijoy-stats';
}

function ensure_dirs(): void {
    foreach (['', '/media', '/backups', '/cache'] as $sub) {
        $p = data_dir() . $sub;
        if (!is_dir($p)) @mkdir($p, 0750, true);
    }
}

/* ------------------------------------------------------------------ JSON files */

function read_json(string $path, $fallback = null) {
    if (!is_file($path) || !is_readable($path)) return $fallback;
    $raw = @file_get_contents($path);
    if ($raw === false) return $fallback;
    $v = json_decode($raw, true);
    return $v === null && trim($raw) !== 'null' ? $fallback : $v;
}

function write_json(string $path, $data, int $mode = 0640): void {
    $dir = dirname($path);
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $tmp = tempnam($dir, '.tmp');
    if ($tmp === false) throw new RuntimeException('Cannot write to ' . $dir);
    file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    @chmod($tmp, $mode);
    if (!rename($tmp, $path)) { @unlink($tmp); throw new RuntimeException('Cannot save ' . $path); }
}

/* ------------------------------------------------------------------ content */

function content_defaults(): array {
    return [
        'text' => ['en' => [], 'bn' => []],
        'seo' => ['en' => ['title' => '', 'description' => ''], 'bn' => ['title' => '', 'description' => '']],
        'faq' => [],
        'answers' => null,
        'images' => [],
        'notice' => ['on' => false, 'style' => 'info', 'en' => '', 'bn' => ''],
        'fontsHidden' => [],
        'updated' => null,
        'updatedBy' => null,
    ];
}

function content_load(): array {
    $c = read_json(data_dir() . '/content.json', []);
    if (!is_array($c)) $c = [];
    $d = content_defaults();
    $out = array_replace($d, array_intersect_key($c, $d));
    foreach (['text', 'seo'] as $k) {
        foreach (['en', 'bn'] as $l) {
            $out[$k][$l] = is_array($out[$k][$l] ?? null) ? $out[$k][$l] : $d[$k][$l];
        }
    }
    $out['notice'] = array_replace($d['notice'], is_array($out['notice']) ? $out['notice'] : []);
    return $out;
}

function content_save(array $c, string $who, string $what): void {
    ensure_dirs();
    $file = data_dir() . '/content.json';
    if (is_file($file)) {
        $stamp = gmdate('Ymd-His');
        @copy($file, data_dir() . "/backups/content-$stamp.json");
        $all = glob(data_dir() . '/backups/content-*.json') ?: [];
        sort($all);
        foreach (array_slice($all, 0, max(0, count($all) - 40)) as $old) @unlink($old);
    }
    $c['updated'] = gmdate('c');
    $c['updatedBy'] = $who;
    write_json($file, $c);
    activity($who, $what);
    cache_clear();
}

function activity(string $who, string $what): void {
    ensure_dirs();
    $line = json_encode(['at' => gmdate('c'), 'who' => $who, 'what' => $what], JSON_UNESCAPED_UNICODE) . "\n";
    @file_put_contents(data_dir() . '/activity.log', $line, FILE_APPEND | LOCK_EX);
}

function activity_recent(int $n = 50): array {
    $f = data_dir() . '/activity.log';
    if (!is_file($f)) return [];
    $lines = array_slice(file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [], -$n);
    return array_reverse(array_values(array_filter(array_map(fn($l) => json_decode($l, true), $lines))));
}

/* ------------------------------------------------------------------ page text */

/**
 * Every element with data-i18n="key" in a page, in page order (a key can
 * appear more than once, e.g. the Download button in the hero and the menu):
 * [key, html, tag, start, end, section]. Elements are matched to their own
 * closing tag, counting nested tags of the same name.
 */
function page_strings(string $html): array {
    $out = [];
    if (!preg_match_all('/<([a-z][a-z0-9]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>/i', $html, $m, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) return $out;
    foreach ($m as $hit) {
        $tag = strtolower($hit[1][0]);
        $key = $hit[2][0];
        $start = $hit[0][1] + strlen($hit[0][0]);
        $end = closing_tag($html, $tag, $start);
        if ($end === null) continue;
        $out[] = ['key' => $key, 'html' => substr($html, $start, $end - $start), 'tag' => $tag, 'start' => $start, 'end' => $end,
                  'section' => section_at($html, $hit[0][1])];
    }
    return $out;
}

function closing_tag(string $html, string $tag, int $from): ?int {
    $depth = 1;
    $re = '/<(\/?)' . preg_quote($tag, '/') . '\b[^>]*>/i';
    while (preg_match($re, $html, $mm, PREG_OFFSET_CAPTURE, $from)) {
        $from = $mm[0][1] + strlen($mm[0][0]);
        if ($mm[1][0] === '/') { if (--$depth === 0) return $mm[0][1]; }
        elseif (substr($mm[0][0], -2) !== '/>') $depth++;
    }
    return null;
}

function section_at(string $html, int $pos): string {
    $before = substr($html, 0, $pos);
    $best = 'page'; $bestAt = -1;
    $marks = [
        '/<header class="site"/' => 'header', '/<div class="hero"/' => 'hero', '/<footer class="site"/' => 'footer',
        '/<div class="stick"/' => 'menu',
    ];
    foreach ($marks as $re => $name) {
        if (preg_match_all($re, $before, $mm, PREG_OFFSET_CAPTURE)) {
            $at = end($mm[0])[1];
            if ($at > $bestAt) { $bestAt = $at; $best = $name; }
        }
    }
    if (preg_match_all('/<section class="[^"]*" id="([a-z0-9-]+)"/', $before, $mm, PREG_OFFSET_CAPTURE)) {
        $last = end($mm[1]);
        if ($last[1] > $bestAt) { $best = $last[0]; }
    }
    return $best;
}

function page_file(string $lang): string {
    return docs_dir() . ($lang === 'bn' ? '/bn/index.html' : '/index.html');
}

function page_defaults(string $lang): array {
    $html = (string) @file_get_contents(page_file($lang));
    $out = [];
    foreach (page_strings($html) as $v) {
        $k = $v['key'];
        // A key used twice: show it where it matters most (the hero rather than the floating menu)
        if (!isset($out[$k]) || $out[$k]['section'] === 'menu') $out[$k] = ['html' => $v['html'], 'section' => $v['section']];
    }
    return $out;
}

/* ------------------------------------------------------------------ safe HTML */

const ALLOWED_TAGS = ['a', 'b', 'strong', 'i', 'em', 'br', 'code', 'kbd', 'span', 'p', 'ul', 'ol', 'li', 'small', 'sup', 'sub'];

/** Keeps simple formatting and links; drops scripts, styles, event handlers and odd URLs. */
function clean_html(string $in): string {
    $in = trim($in);
    if ($in === '') return '';
    if (!preg_match('/[<&]/', $in)) return htmlspecialchars($in, ENT_NOQUOTES, 'UTF-8');
    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8"?><div id="__r">' . $in . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
    libxml_clear_errors();
    $root = $doc->getElementById('__r');
    if (!$root) return htmlspecialchars(strip_tags($in), ENT_NOQUOTES, 'UTF-8');
    $out = '';
    foreach (iterator_to_array($root->childNodes) as $n) $out .= clean_node($n);
    return $out;
}

function clean_node(DOMNode $n): string {
    if ($n instanceof DOMText) return htmlspecialchars($n->nodeValue ?? '', ENT_NOQUOTES, 'UTF-8');
    if (!($n instanceof DOMElement)) return '';
    $tag = strtolower($n->tagName);
    $inner = '';
    foreach (iterator_to_array($n->childNodes) as $c) $inner .= clean_node($c);
    if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'template'], true)) return '';
    if (!in_array($tag, ALLOWED_TAGS, true)) return $inner;
    if ($tag === 'br') return '<br>';
    $attrs = '';
    if ($n->hasAttribute('lang') && preg_match('/^[a-z]{2}(-[A-Za-z]{2})?$/', $n->getAttribute('lang'))) {
        $attrs .= ' lang="' . $n->getAttribute('lang') . '"';
    }
    if ($n->hasAttribute('class') && preg_match('/^[A-Za-z0-9 _-]{1,60}$/', $n->getAttribute('class'))) {
        $attrs .= ' class="' . $n->getAttribute('class') . '"';
    }
    if ($tag === 'a') {
        $href = trim($n->getAttribute('href'));
        if (preg_match('~^(https?://|mailto:|/|#|\.\./|[a-z0-9_-]+(\.[a-z0-9]+)?(/|#|$))~i', $href) && !preg_match('/^\s*(javascript|data|vbscript):/i', $href)) {
            $attrs .= ' href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '"';
        }
        if (in_array($n->getAttribute('target'), ['_blank'], true)) $attrs .= ' target="_blank" rel="noopener"';
    }
    return "<$tag$attrs>$inner</$tag>";
}

function clean_plain(string $in, int $max = 400): string {
    $in = trim(preg_replace('/\s+/u', ' ', strip_tags($in)) ?? '');
    return mb_substr($in, 0, $max);
}

/* ------------------------------------------------------------------ rendering */

function cache_clear(): void {
    foreach (glob(data_dir() . '/cache/*') ?: [] as $f) @unlink($f);
}

function render_page(string $lang): string {
    $file = page_file($lang);
    $contentFile = data_dir() . '/content.json';
    $sig = md5($file . '|' . @filemtime($file) . '|' . @filemtime($contentFile) . '|' . @filemtime(__FILE__));
    $cache = data_dir() . "/cache/$lang-$sig.html";
    if (is_file($cache)) return (string) file_get_contents($cache);

    $html = (string) file_get_contents($file);
    $c = content_load();
    $html = apply_content($html, $lang, $c);

    if (is_dir(data_dir() . '/cache') && is_writable(data_dir() . '/cache')) {
        foreach (glob(data_dir() . "/cache/$lang-*.html") ?: [] as $old) @unlink($old);
        @file_put_contents($cache, $html, LOCK_EX);
    }
    return $html;
}

function apply_content(string $html, string $lang, array $c): string {
    $text = $c['text'][$lang] ?? [];

    // 1. Text: replace from the end so earlier offsets stay valid
    if ($text) {
        $found = page_strings($html);
        usort($found, fn($a, $b) => $b['start'] <=> $a['start']);
        foreach ($found as $v) {
            $key = $v['key'];
            if (!array_key_exists($key, $text)) continue;
            $html = substr($html, 0, $v['start']) . $text[$key] . substr($html, $v['end']);
        }
        // The headline's no-script copy and label follow the headline text
        if (isset($text['heroTitle'])) {
            $t = htmlspecialchars(trim(strip_tags($text['heroTitle'])), ENT_QUOTES, 'UTF-8');
            $html = preg_replace('/(<h1 class="tw" id="twHead" aria-label=")[^"]*("><span class="tw-ghost" aria-hidden="true">)[^<]*(<\/span>)/',
                '${1}' . $t . '${2}' . $t . '${3}', $html, 1) ?? $html;
        }
        if (isset($text['trustSr'])) {
            $t = htmlspecialchars(trim(strip_tags($text['trustSr'])), ENT_NOQUOTES, 'UTF-8');
            $html = preg_replace('/(<span class="tw" id="twTrust" aria-hidden="true"><span class="tw-ghost" aria-hidden="true">)[^<]*(<\/span>)/',
                '${1}' . $t . '${2}', $html, 1) ?? $html;
        }
    }

    // 2. Title and description, in every tag that carries them
    $seo = $c['seo'][$lang] ?? [];
    if (!empty($seo['title'])) {
        $t = htmlspecialchars($seo['title'], ENT_QUOTES, 'UTF-8');
        $html = preg_replace('/<title>[^<]*<\/title>/', "<title>$t</title>", $html, 1) ?? $html;
        foreach (['property="og:title"', 'name="twitter:title"'] as $a) {
            $html = preg_replace('/(<meta ' . preg_quote($a, '/') . ' content=")[^"]*(")/', '${1}' . $t . '${2}', $html, 1) ?? $html;
        }
    }
    if (!empty($seo['description'])) {
        $d = htmlspecialchars($seo['description'], ENT_QUOTES, 'UTF-8');
        foreach (['name="description"', 'property="og:description"', 'name="twitter:description"'] as $a) {
            $html = preg_replace('/(<meta ' . preg_quote($a, '/') . ' content=")[^"]*(")/', '${1}' . $d . '${2}', $html, 1) ?? $html;
        }
    }

    // 3. Extra questions, after the built-in ones (and in the search-engine FAQ)
    $faq = array_values(array_filter($c['faq'] ?? [], fn($f) => trim((string)($f["q_$lang"] ?? '')) !== '' && trim((string)($f["a_$lang"] ?? '')) !== ''));
    if ($faq) {
        $items = '';
        foreach ($faq as $f) {
            $items .= "\n      <details data-extra=\"" . htmlspecialchars((string)$f['id'], ENT_QUOTES) . '"><summary>'
                . $f["q_$lang"] . '</summary><div class="answer"><p>' . $f["a_$lang"] . '</p></div></details>';
        }
        $card = strpos($html, '<div class="faq-card">');
        $sec = $card === false ? false : strpos($html, '</section>', $card);
        if ($card !== false && $sec !== false) {
            $last = strrpos(substr($html, 0, $sec), '</details>');
            if ($last !== false && $last > $card) {
                $at = $last + strlen('</details>');
                $html = substr($html, 0, $at) . $items . substr($html, $at);
            }
        }
        $html = preg_replace_callback('/<script type="application\/ld\+json">(.*?)<\/script>/s', function ($m) use ($faq, $lang) {
            $data = json_decode($m[1], true);
            if (!is_array($data)) return $m[0];
            $single = isset($data['@type']);
            if ($single) $data = [$data];
            foreach ($data as &$node) {
                if (is_array($node) && ($node['@type'] ?? '') === 'FAQPage') {
                    foreach ($faq as $f) {
                        $node['mainEntity'][] = ['@type' => 'Question', 'name' => clean_plain($f["q_$lang"]),
                            'acceptedAnswer' => ['@type' => 'Answer', 'text' => clean_plain($f["a_$lang"], 1200)]];
                    }
                }
            }
            unset($node);
            if ($single) $data = $data[0];
            return '<script type="application/ld+json">' . "\n" . json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n</script>";
        }, $html, 1) ?? $html;
    }

    // 4. Replaced images: every src, srcset, href, poster or content that points at them
    $img = $c['images'] ?? [];
    if ($img) {
        $html = preg_replace_callback('/\b(src|srcset|href|poster|content)="([^"]*)"/', function ($m) use ($img) {
            $parts = preg_split('/(\s*,\s*)/', $m[2], -1, PREG_SPLIT_DELIM_CAPTURE) ?: [$m[2]];
            foreach ($parts as &$p) {
                if (preg_match('/^(\S+)(.*)$/s', $p, $pm)) {
                    $rel = preg_replace('~^(https://bijoybanglaformac\.com/|/|(\.\./)+)~', '', $pm[1]);
                    if (isset($img[$rel])) {
                        $url = '/media/' . rawurlencode($img[$rel]);
                        if ($m[1] === 'content' && str_starts_with($pm[1], 'https://')) $url = SITE_URL . $url;
                        $p = $url . $pm[2];
                    }
                }
            }
            unset($p);
            return $m[1] . '="' . implode('', $parts) . '"';
        }, $html) ?? $html;
    }

    // 5. Notice banner at the top of the page
    $n = $c['notice'] ?? [];
    if (!empty($n['on']) && trim((string)($n[$lang] ?? '')) !== '') {
        $style = in_array($n['style'] ?? '', ['info', 'success', 'warning'], true) ? $n['style'] : 'info';
        $label = $lang === 'bn' ? 'ঘোষণা' : 'Notice';
        $banner = "\n<div class=\"site-notice $style\" role=\"region\" aria-label=\"$label\"><div class=\"wrap\"><p>" . $n[$lang] . "</p></div></div>";
        $html = preg_replace('/(<a class="skip"[^>]*>.*?<\/a>)/s', '$1' . str_replace('$', '\$', $banner), $html, 1) ?? $html;
    }

    // 6. What the page scripts need to know (text for the Bangla table, hidden fonts, images)
    $site = ['text' => (object)$text, 'fontsHidden' => array_values($c['fontsHidden'] ?? []),
             'images' => (object)array_map(fn($f) => '/media/' . rawurlencode($f), $img)];
    $js = '<script>window.SITE=' . json_encode($site, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . ';</script>';
    $html = preg_replace('/(<meta charset="utf-8">)/i', '$1' . "\n" . str_replace('$', '\$', $js), $html, 1) ?? $html;

    return $html;
}

/* ------------------------------------------------------------------ chat answers */

function answers_js(): string {
    $c = content_load();
    if (!is_array($c['answers'])) return (string) @file_get_contents(docs_dir() . '/my-answers.js');
    $list = array_map(function ($a) {
        $o = ['id' => (string)($a['id'] ?? ''), 'keywords' => array_values(array_map('strval', (array)($a['keywords'] ?? []))),
              'en' => (string)($a['en'] ?? ''), 'bn' => (string)($a['bn'] ?? '')];
        if (!empty($a['priority'])) $o['priority'] = (int)$a['priority'];
        return $o;
    }, $c['answers']);
    return "// Chat answers, managed in the admin panel\nwindow.BIJOY_MY_ANSWERS = "
        . json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . ";\n";
}

/* ------------------------------------------------------------------ images */

const IMAGE_TYPES = ['png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp',
                     'gif' => 'image/gif', 'svg' => 'image/svg+xml', 'ico' => 'image/x-icon', 'avif' => 'image/avif'];

/** Pictures the site uses, relative to docs/ */
function site_images(): array {
    $out = [];
    $skip = ['fonts', 'bn', 'privacy', 'terms', 'cookies', 'video', 'node_modules'];
    $it = new RecursiveIteratorIterator(new RecursiveCallbackFilterIterator(
        new RecursiveDirectoryIterator(docs_dir(), FilesystemIterator::SKIP_DOTS),
        function ($f, $k, $it) use ($skip) {
            if ($it->hasChildren()) return !in_array($f->getFilename(), $skip, true) && substr_count(substr($f->getPathname(), strlen(docs_dir())), '/') < 3;
            return isset(IMAGE_TYPES[strtolower($f->getExtension())]);
        }));
    foreach ($it as $f) {
        $rel = ltrim(substr($f->getPathname(), strlen(docs_dir())), '/');
        $size = @getimagesize($f->getPathname());
        $out[] = ['path' => $rel, 'bytes' => $f->getSize(), 'w' => $size[0] ?? null, 'h' => $size[1] ?? null];
    }
    usort($out, fn($a, $b) => strcmp($a['path'], $b['path']));
    return $out;
}

function svg_is_safe(string $svg): bool {
    return !preg_match('/<script|<foreignObject|\son[a-z]+\s*=|javascript:|<iframe|<embed|<object|xlink:href\s*=\s*["\']\s*data:text/i', $svg);
}

/* ------------------------------------------------------------------ stats */

function stats_summary(): array {
    $stats = read_json(stats_dir() . '/stats.json', null);
    $days = read_json(stats_dir() . '/days.json', null);
    $chatFile = stats_dir() . '/chat.json';
    $chat = read_json($chatFile, null);
    $series = [];
    if (is_array($days)) {
        ksort($days);
        foreach (array_slice($days, -30, null, true) as $day => $d) $series[] = ['day' => $day, 'visitors' => (int)($d['visitors'] ?? 0), 'bots' => (int)($d['bots'] ?? 0)];
    }
    $ask = []; $fb = [];
    if (is_array($chat)) {
        $cut = gmdate('Y-m-d', time() - 60 * 86400);
        foreach ($chat as $day => $rec) {
            if ($day < $cut) continue;
            foreach (($rec['ask'] ?? []) as $k => $n) {
                [$l, $q] = array_pad(explode('|', (string)$k, 2), 2, '');
                $key = mb_strtolower($q);
                if (!isset($ask[$key])) $ask[$key] = ['q' => $q, 'lang' => $l, 'count' => 0, 'last' => $day];
                $ask[$key]['count'] += $n; if ($day > $ask[$key]['last']) $ask[$key]['last'] = $day;
            }
            foreach (($rec['fb'] ?? []) as $name => $v) {
                $fb[$name] ??= ['answer' => $name, 'up' => 0, 'down' => 0];
                $fb[$name]['up'] += (int)($v['up'] ?? 0); $fb[$name]['down'] += (int)($v['down'] ?? 0);
            }
        }
    }
    $ask = array_values($ask);
    usort($ask, fn($a, $b) => [$b['count'], $b['last']] <=> [$a['count'], $a['last']]);
    $fb = array_values($fb);
    usort($fb, fn($a, $b) => ($b['up'] + $b['down']) <=> ($a['up'] + $a['down']));
    return [
        'stats' => $stats, 'series' => $series,
        'ask' => array_slice($ask, 0, 100), 'feedback' => array_slice($fb, 0, 40),
        'chatReadable' => is_array($chat), 'chatMissing' => !is_file($chatFile),
    ];
}

/* ------------------------------------------------------------------ fonts */

/** [id, name, group] of the keyboard font menu, read from the page script */
function font_list(): array {
    $html = (string) @file_get_contents(docs_dir() . '/index.html');
    $a = strpos($html, 'var FONTS = [');
    if ($a === false) return [];
    $b = strpos($html, '];', $a);
    $block = substr($html, $a, $b - $a);
    $out = []; $group = '';
    foreach (preg_split('/\n/', $block) as $line) {
        if (preg_match("/\[bn \? '[^']*' : '([^']+)', \[/", $line, $g)) { $group = $g[1]; continue; }
        if (preg_match("/^\s*\['([a-z0-9-]+)', (?:bn \? '[^']*' : )?'([^']+)'/", $line, $f)) $out[] = ['id' => $f[1], 'name' => $f[2], 'group' => $group];
    }
    return $out;
}
