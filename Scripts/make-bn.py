#!/usr/bin/env python3
"""Build the Bangla page docs/bn/index.html from docs/index.html.

The English page carries every Bangla string in its `const BN = {...}` table
(used by the language switch). This script writes a real Bangla copy of the
page, so search engines can index Bangla text at https://bijoybanglaformac.com/bn/:

  - every element with data-i18n="key" gets the Bangla text from the table
  - <html lang="bn" data-page="bn">, Bangla title, description and share text
  - canonical and og:url point to /bn/
  - relative links and images get "../" so they still work one folder down

Run it after every change to docs/index.html:   python3 Scripts/make-bn.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "docs/index.html"
OUT = ROOT / "docs/bn/index.html"

HEAD = {
    "title": "বিজয় ফর ম্যাক - ম্যাকের জন্য বিনামূল্যের বিজয় বাংলা কীবোর্ড",
    "description": "বিজয় ফর ম্যাক: চেনা বিজয় লেআউটে MacBook, iMac ও Mac mini-তে বাংলা লিখুন। ইউনিকোড বাংলা ও SutonnyMJ, দুটোই চলে; macOS 13 ও পরবর্তী সংস্করণের জন্য সম্পূর্ণ বিনামূল্যে।",
    "head1": ["ম্যাকে বিজয় লেআউটে", "বাংলা লিখুন"],
}


ATTRS = {
    "Bijoy Bangla for Mac home page": "বিজয় বাংলা ফর ম্যাক, প্রথম পাতা",
    "Screen recording: typing Bangla in Microsoft Word on a Mac with Bijoy Unicode": "স্ক্রিন রেকর্ডিং: ম্যাকে বিজয় ইউনিকোড দিয়ে Microsoft Word-এ বাংলা টাইপ",
    "Bijoy Bangla installer welcome page": "বিজয় বাংলা ইনস্টলারের স্বাগত পাতা",
    "Installer destination page: install for all users": "ইনস্টলারের স্থান বাছাইয়ের পাতা: সব ব্যবহারকারীর জন্য ইনস্টল",
    "Installer standard install page with the Install button": "ইনস্টলারের Install বোতামসহ পাতা",
    "Installer finish page: allow the keyboard, then log out": "ইনস্টলারের শেষ পাতা: কীবোর্ডের অনুমতি দিয়ে লগ আউট করুন",
    "Back to top": "উপরে ফিরে যান",
    "Type with the Bijoy keys": "বিজয় কী দিয়ে টাইপ করুন",
    "Bijoy keyboard layout": "বিজয় কীবোর্ড লেআউট",
    "Save as a text file": "টেক্সট ফাইল হিসেবে সেভ করুন",
    "Key sound": "কী-এর শব্দ",
    "Language": "ভাষা",
    "Bijoy Bangla for Mac, back to the top": "বিজয় বাংলা ফর ম্যাক, পাতার শুরুতে ফিরুন",
    "Menu": "মেনু",
    "Product": "অ্যাপ",
    "Help": "সহায়তা",
    "Legal": "আইনি তথ্য",
    "Font": "ফন্ট",
}


def bn_table(html):
    start = html.index("const BN = {")
    end = html.index("\n  };", start)
    body = html[start:end]
    table = {}
    for m in re.finditer(r'(\w+):\s*("(?:[^"\\]|\\.)*"|\'(?:[^\'\\]|\\.)*\')', body):
        raw = m.group(2)[1:-1]
        table[m.group(1)] = re.sub(r"\\(.)", r"\1", raw)
    return table


def replace_inner(html, key, value):
    """Replace the contents of every element carrying data-i18n="key"."""
    pos = 0
    needle = f'data-i18n="{key}"'
    while True:
        at = html.find(needle, pos)
        if at < 0:
            return html
        open_start = html.rfind("<", 0, at)
        open_end = html.index(">", at) + 1
        tag = re.match(r"<(\w+)", html[open_start:]).group(1)
        depth, i = 1, open_end
        pattern = re.compile(rf"<(/?){tag}\b[^>]*>")
        while depth:
            m = pattern.search(html, i)
            depth += -1 if m.group(1) else 1
            i = m.end()
        close_start = m.start()
        html = html[:open_end] + value + html[close_start:]
        pos = open_end + len(value)


def relink(html):
    def fix(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r"(?:[a-z]+:|/|#|\.\./)", url) or url == "":
            return m.group(0)
        return f'{attr}="../{url}"'
    return re.sub(r'\b(src|href|poster|srcset)="([^"]*)"', fix, html)


def main():
    html = SRC.read_text(encoding="utf-8")
    bn = bn_table(html)
    cut = html.index('<script src="bijoy-engine.js">')
    page, scripts = html[:cut], html[cut:]

    missing = []
    for key, value in bn.items():
        if f'data-i18n="{key}"' in page:
            page = replace_inner(page, key, value)
        elif key not in ("hintEmpty", "hintSpace"):
            missing.append(key)

    page = page.replace('<html lang="en" data-page="en">', '<html lang="bn" data-page="bn">', 1)
    page = re.sub(r"<title>[^<]*</title>", f"<title>{HEAD['title']}</title>", page, count=1)
    for name in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        page = re.sub(rf'(<meta {name} content=")[^"]*(">)', rf"\g<1>{HEAD['description']}\g<2>", page, count=1)
    for name in ('property="og:title"', 'name="twitter:title"'):
        page = re.sub(rf'(<meta {name} content=")[^"]*(">)', rf"\g<1>{HEAD['title']}\g<2>", page, count=1)
    page = page.replace('<link rel="canonical" href="https://bijoybanglaformac.com/">',
                        '<link rel="canonical" href="https://bijoybanglaformac.com/bn/">', 1)
    page = page.replace('<meta property="og:url" content="https://bijoybanglaformac.com/">',
                        '<meta property="og:url" content="https://bijoybanglaformac.com/bn/">', 1)
    page = page.replace('<meta property="og:locale" content="en_GB">\n<meta property="og:locale:alternate" content="bn_BD">',
                        '<meta property="og:locale" content="bn_BD">\n<meta property="og:locale:alternate" content="en_GB">', 1)
    # Headline and trust line as plain Bangla text for readers without JavaScript
    # Headline and trust line as plain Bangla text for readers without JavaScript
    # (the headline is one line; its words come from the heroTitle string)
    bn_head = re.search(r"heroTitle: '([^']*)'", scripts).group(1)
    page = re.sub(r'(<h1 class="tw" id="twHead" aria-label=")[^"]*("><span class="tw-ghost" aria-hidden="true">).*?(</span>)',
                  lambda m: m.group(1) + bn_head + m.group(2) + bn_head + m.group(3), page, count=1, flags=re.S)
    t = re.search(r"trustSr: '([^']*)'", scripts).group(1)
    page = re.sub(r'(<span class="tw" id="twTrust" aria-hidden="true">)(<span class="tw-ghost" aria-hidden="true">)[^<]*(</span>)',
                  lambda m: m.group(1) + m.group(2) + t + m.group(3), page, count=1)

    # The Bangla logo (বিজয় বাংলা / ফর ম্যাক): in the header, the floating bar and the chat
    bn_logo = (ROOT / "Branding/logo-bn-currentcolor.svg").read_text(encoding="utf-8")
    bn_logo = re.sub(r'<svg xmlns="http://www.w3.org/2000/svg" ', '<svg class="logo" ', bn_logo.strip(), count=1)
    page = re.sub(r'<svg class="logo".*?</svg>', lambda m: bn_logo, page, count=1, flags=re.S)
    page = page.replace('srcset="logo-dark.svg"', 'srcset="logo-bn-dark.svg"').replace('src="logo.svg"', 'src="logo-bn.svg"')
    # Labels that screen readers and search engines read (alt text, aria-label)
    for en, bn_text in ATTRS.items():
        page = page.replace(f'"{en}"', f'"{bn_text}"')
    out = relink(page) + relink_scripts(scripts)
    out = out.replace("/og-en.png", "/og-bn.png").replace(
        "Type Bangla on your Mac, the Bijoy way. The keys h f Q V f type বাংলা.",
        "ম্যাকে বিজয় লেআউটে বাংলা লিখুন। h f Q V f চাপলে লেখা হয় বাংলা।")
    for legal in ("privacy", "terms", "cookies"):
        out = out.replace(f'href="/{legal}/"', f'href="/bn/{legal}/"')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(out, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({len(bn)} Bangla strings)")
    if missing:
        print("not on the page (fine if intended):", ", ".join(missing), file=sys.stderr)


def relink_scripts(scripts):
    # Only the <script src="..."> tags need "../"; code inside the scripts uses absolute paths
    return re.sub(r'<script src="(?![a-z]+:|/)([^"]+)"', r'<script src="../\1"', scripts)


if __name__ == "__main__":
    main()
