#!/usr/bin/env python3
"""Printable one-page Bijoy keyboard layout (A4 landscape), drawn as a Mac keyboard.

Writes Distribution/keyboard-layout.html and prints it to
docs/Bijoy-Keyboard-Layout.pdf (linked from the website's layout section) with
headless Chromium (Scripts/render-pdf.js, needs Node and Playwright:
`npm i playwright && npx playwright install chromium`).
The page uses the site's own Noto Sans Bengali files from docs/fonts.
"""
import pathlib, subprocess

D = "◌"
MAP = {
    "1": ("১", ""), "2": ("২", ""), "3": ("৩", ""), "4": ("৪", "৳"), "5": ("৫", ""), "6": ("৬", ""),
    "7": ("৭", "ঁ"), "8": ("৮", ""), "9": ("৯", ""), "0": ("০", ""),
    "q": ("ঙ", "ং"), "w": ("য", "য়"), "e": ("ড", "ঢ"), "r": ("প", "ফ"), "t": ("ট", "ঠ"), "y": ("চ", "ছ"),
    "u": ("জ", "ঝ"), "i": ("হ", "ঞ"), "o": ("গ", "ঘ"), "p": ("ড়", "ঢ়"),
    "a": (D + "ৃ", "র্"), "s": (D + "ু", D + "ূ"), "d": (D + "ি", D + "ী"), "f": (D + "া", "অ"), "g": (D + "্", "।"),
    "h": ("ব", "ভ"), "j": ("ক", "খ"), "k": ("ত", "থ"), "l": ("দ", "ধ"),
    "z": (D + "্র", D + "্য"), "x": ("ও", D + "ৗ"), "c": (D + "ে", D + "ৈ"), "v": ("র", "ল"), "b": ("ন", "ণ"),
    "n": ("স", "ষ"), "m": ("ম", "শ"), "\\": ("ৎ", "ঃ"),
}
# English symbols as printed on a Mac keycap: (shifted, plain)
PUNCT = {"`": ("~", "`"), "-": ("_", "-"), "=": ("+", "="), "[": ("{", "["), "]": ("}", "]"),
         ";": (":", ";"), "'": ("\"", "'"), ",": ("<", ","), ".": (">", "."), "/": ("?", "/")}
SHIFT_DIGIT = dict(zip("1234567890", "!@#$%^&*()"))

GLOBE = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/>'
         '<path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>')
TOUCH = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">'
         '<path d="M7 18c-1-2-1.5-4-1.5-6a6.5 6.5 0 0 1 13 0"/><path d="M9.5 20c-.8-2-1.2-4.4-1.2-8a3.7 3.7 0 0 1 7.4 0c0 3 .3 5 1 7"/>'
         '<path d="M12 12c0 3.4.5 6 1.6 8.5"/></svg>')

def key(k):
    if k in PUNCT:
        a, b = PUNCT[k]
        return f'<div class="k pu"><span>{a}</span><span>{b}</span></div>'
    m = MAP.get(k)
    en = k.upper() if k.isalpha() else k
    if k in SHIFT_DIGIT:
        en = f'<i>{SHIFT_DIGIT[k]}</i>{k}'
    alt = f'<span class="alt">{m[1]}</span>' if m[1] else ""
    cls = "k kar" if D in m[0] else "k"
    return f'<div class="{cls}"><span class="en">{en}</span>{alt}<span class="bn">{m[0]}</span></div>'

def mod(word, sym="", w=1.0, side="l", cls=""):
    s = f'<span class="sym">{sym}</span>' if sym else ""
    return f'<div class="k mod {side} {cls}" style="flex-grow:{w}">{s}<span class="word">{word}</span></div>'

fn_row = ['<div class="row fnrow">', mod("esc", "", 1.5)]
fn_row += [f'<div class="k mod c"><span class="word">F{i}</span></div>' for i in range(1, 13)]
fn_row += [f'<div class="k mod c touch">{TOUCH}</div>', "</div>"]

rows = ["".join(fn_row)]
rows.append('<div class="row">' + "".join(key(k) for k in "`1234567890-=") + mod("delete", "⌫", 1.5, "r") + "</div>")
rows.append('<div class="row">' + mod("tab", "⇥", 1.5) + "".join(key(k) for k in "qwertyuiop[]\\") + "</div>")
rows.append('<div class="row">' + mod("caps lock", "⇪", 1.8) + "".join(key(k) for k in "asdfghjkl;'") + mod("return", "↩", 1.8, "r") + "</div>")
rows.append('<div class="row">' + mod("shift", "⇧", 2.35) + "".join(key(k) for k in "zxcvbnm,./") + mod("shift", "⇧", 2.35, "r") + "</div>")
arrows = ('<div class="arrows"><div class="k mod c half"><span class="word">▲</span></div>'
          '<div class="arow"><div class="k mod c half"><span class="word">◀</span></div>'
          '<div class="k mod c half"><span class="word">▼</span></div>'
          '<div class="k mod c half"><span class="word">▶</span></div></div></div>')
rows.append('<div class="row">' + mod("fn", GLOBE, 1) + mod("control", "⌃", 1) + mod("option", "⌥", 1)
            + mod("command", "⌘", 1.25, "r") + '<div class="k mod space" style="flex-grow:5"></div>'
            + mod("command", "⌘", 1.25) + mod("option", "⌥", 1) + arrows + "</div>")

TIPS = [
    ("কি", "d j", "ি, ে, ৈ are typed before the consonant and move into place"),
    ("আ ই উ এ", "g f, g d, g s, g c", "g then a vowel sign gives the full vowel"),
    ("ক্ষ", "j g N", "g joins two consonants into a যুক্তাক্ষর"),
    ("কর্ম", "j m A", "Shift-A after a consonant adds রেফ"),
    ("প্র, ক্য", "r z, j Z", "z adds র-ফলা, Shift-Z adds য-ফলা"),
    ("কো, কৌ", "c j f, c j X", "ে + consonant + া or ৗ"),
]
tips = "".join(f'<div class="tip"><b>{a}</b><kbd>{b}</kbd><span>{c}</span></div>' for a, b, c in TIPS)

root = pathlib.Path(__file__).resolve().parent.parent
fonts = (root / "docs/fonts").as_uri()

html = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Bijoy keyboard layout</title>
<style>
@font-face {{ font-family: "NSB"; src: url("{fonts}/noto-sans-bengali-latin.woff2") format("woff2"); font-weight: 100 900; unicode-range: U+0000-024F, U+2000-206F, U+20AC; }}
@font-face {{ font-family: "NSB"; src: url("{fonts}/noto-sans-bengali.woff2") format("woff2"); font-weight: 100 900; }}
@page {{ size: A4 landscape; margin: 10mm 12mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: "NSB", "DejaVu Sans", sans-serif; color: #15191F; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
header {{ display: flex; justify-content: space-between; align-items: baseline; border-bottom: .5mm solid #0B6B3F; padding-bottom: 3mm; margin-bottom: 5mm; }}
h1 {{ font-weight: 700; font-size: 19pt; margin: 0; color: #0B6B3F; }}
h1 span {{ color: #15191F; font-size: 17pt; margin-left: 4mm; }}
header p {{ margin: 0; font-size: 9pt; color: #5D6670; }}
/* A Mac keyboard: light aluminium deck, white keys */
.kb {{ background: linear-gradient(#E9EBEE, #DCDFE3); border-radius: 5mm; padding: 3.2mm; border: .3mm solid #C9CDD3; }}
.row {{ display: flex; gap: 1.5mm; margin-bottom: 1.5mm; }}
.row:last-child {{ margin-bottom: 0; }}
.k {{ position: relative; flex: 1 1 0; height: 17mm; border-radius: 1.8mm; background: #fff; box-shadow: 0 .35mm 0 #B9BEC6, 0 0 0 .2mm #CDD1D7; }}
.fnrow .k {{ height: 9mm; }}
.k .en {{ position: absolute; left: 1.5mm; top: .9mm; font-size: 7pt; color: #5D6670; line-height: 1.15; }}
.k .en i {{ display: block; font-style: normal; }}
.k .alt {{ position: absolute; right: 1.5mm; top: .7mm; font-weight: 600; font-size: 10.5pt; color: #C8102E; }}
.k .bn {{ position: absolute; left: 0; right: 0; bottom: 1.6mm; text-align: center; font-weight: 700; font-size: 20pt; line-height: 1; color: #064B2C; }}
.k.pu {{ display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 9pt; line-height: 1.25; color: #15191F; }}
.k.mod .sym {{ position: absolute; top: 1.2mm; font-family: "DejaVu Sans", sans-serif; font-size: 9pt; color: #15191F; }}
.k.mod .sym svg {{ width: 3.6mm; height: 3.6mm; display: block; }}
.k.mod .word {{ position: absolute; bottom: 1.2mm; font-size: 6.8pt; color: #5D6670; white-space: nowrap; }}
.k.mod.l .sym, .k.mod.l .word {{ left: 1.8mm; }}
.k.mod.r .sym, .k.mod.r .word {{ right: 1.8mm; }}
.k.mod.c {{ display: grid; place-items: center; }}
.k.mod.c .word {{ position: static; font-size: 6.5pt; }}
.fnrow .k.mod.l .word {{ bottom: 1mm; }}
.touch svg {{ width: 4.5mm; height: 4.5mm; color: #9AA1AA; }}
.k.touch {{ background: #F3F4F6; }}
.arrows {{ flex: 3 1 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: .6mm; }}
.arrows > .k {{ width: 33%; flex: none; }}
.arow {{ display: flex; gap: 1.5mm; width: 100%; }}
.k.half {{ height: 8.2mm; flex: 1 1 0; }}
.k.half .word {{ font-family: "DejaVu Sans", sans-serif; font-size: 5.5pt; }}
.legend {{ display: flex; gap: 8mm; margin: 3.5mm 0 4mm; font-size: 9pt; color: #5D6670; }}
.legend b {{ color: #064B2C; }} .legend i {{ font-style: normal; color: #C8102E; font-weight: 600; }}
.tips {{ display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 5mm; }}
.tip {{ display: grid; grid-template-columns: 22mm 34mm 1fr; align-items: center; gap: 3mm; font-size: 8.8pt; padding: 1.6mm 3mm; border: .3mm solid #DCE0E5; border-radius: 2mm; }}
.tip b {{ font-weight: 700; font-size: 13pt; color: #0B6B3F; }}
kbd {{ font-family: "NSB", sans-serif; font-weight: 600; font-size: 8.5pt; background: #fff; border-radius: 1.2mm; padding: .5mm 1.6mm; box-shadow: 0 .3mm 0 #B9BEC6, 0 0 0 .2mm #CDD1D7; justify-self: start; }}
footer {{ margin-top: 3.5mm; font-size: 8pt; color: #7A8089; text-align: center; }}
</style></head><body>
<header><h1>Bijoy keyboard layout <span>বিজয় কীবোর্ড লেআউট</span></h1><p>Bijoy Bangla for Mac &nbsp;|&nbsp; bijoybanglaformac.com</p></header>
<div class="kb">{"".join(rows)}</div>
<div class="legend"><span><b>Big green letter</b>: the key on its own</span><span><i>Small red letter</i>: with Shift</span><span>◌ marks where a vowel sign joins the letter</span><span>Switch Bangla and English: control-space or the Globe key</span></div>
<div class="tips">{tips}</div>
<footer>Free and open source. Works with বিজয় ইউনিকোড and বিজয় ক্লাসিক. Not affiliated with Ananda Computers.</footer>
</body></html>"""

src = root / "Distribution/keyboard-layout.html"
src.parent.mkdir(exist_ok=True)
src.write_text(html, encoding="utf-8")
subprocess.run(["node", str(root / "Scripts/render-pdf.js"), str(src), str(root / "docs/Bijoy-Keyboard-Layout.pdf")], check=True)
print("wrote docs/Bijoy-Keyboard-Layout.pdf")
