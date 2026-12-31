#!/usr/bin/env python3
"""Build the Privacy, Terms and Cookie pages in English and Bangla.

    python3 Scripts/make-legal.py

Writes docs/privacy/, docs/terms/, docs/cookies/ and the same under docs/bn/.
Edit the text below, change UPDATED, and run it again.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SITE = "https://bijoybanglaformac.com"
EMAIL = "nasirahamed@gmail.com"
UPDATED = {"en": "7 December 2026", "bn": "৭ ডিসেম্বর ২০২৬"}
MAIL = f'<a href="mailto:{EMAIL}">{EMAIL}</a>'
GH = "https://github.com/nasirahamed-design/bijoybanglaformac"

PAGES = ["privacy", "terms", "cookies"]

UI = {
    "en": {
        "names": {"privacy": "Privacy Policy", "terms": "Terms and Conditions", "cookies": "Cookie Policy"},
        "short": {"privacy": "Privacy", "terms": "Terms", "cookies": "Cookies"},
        "updated": "Last updated",
        "home": "Back to Bijoy Bangla for Mac",
        "other": "বাংলা",
        "legal": "Legal",
        "foot": "An independent project, not affiliated with Ananda Computers. Bijoy is a trademark of its respective owner.",
    },
    "bn": {
        "names": {"privacy": "গোপনীয়তা নীতি", "terms": "শর্তাবলি", "cookies": "কুকি নীতি"},
        "short": {"privacy": "গোপনীয়তা", "terms": "শর্তাবলি", "cookies": "কুকি"},
        "updated": "সর্বশেষ হালনাগাদ",
        "home": "বিজয় বাংলা ফর ম্যাকে ফিরে যান",
        "other": "English",
        "legal": "আইনি তথ্য",
        "foot": "এটি একটি স্বতন্ত্র প্রকল্প; আনন্দ কম্পিউটার্সের সঙ্গে এর কোনো সম্পর্ক নেই। ‘বিজয়’ নামটি এর স্বত্বাধিকারীর ট্রেডমার্ক।",
    },
}

DESC = {
    "en": {
        "privacy": "What information bijoybanglaformac.com and the Bijoy Bangla for Mac app collect, why, and your rights.",
        "terms": "The terms for using bijoybanglaformac.com and the free Bijoy Bangla for Mac software.",
        "cookies": "bijoybanglaformac.com uses no cookies. Here is what the site stores in your browser instead.",
    },
    "bn": {
        "privacy": "bijoybanglaformac.com ও বিজয় বাংলা ফর ম্যাক অ্যাপ কী তথ্য রাখে, কেন রাখে এবং আপনার অধিকার।",
        "terms": "bijoybanglaformac.com ও বিনামূল্যের বিজয় বাংলা ফর ম্যাক সফটওয়্যার ব্যবহারের শর্তাবলি।",
        "cookies": "bijoybanglaformac.com কোনো কুকি ব্যবহার করে না। এর বদলে ব্রাউজারে কী রাখা হয়, তা এখানে।",
    },
}

# ---------------------------------------------------------------- English
EN = {}
EN["privacy"] = f"""
<p class="intro">The short version: the Mac app collects nothing at all. The website keeps only what it needs to run, has no adverts or tracking, uses no cookies and never sells your information.</p>

<h2>Who we are</h2>
<p>Bijoy Bangla for Mac and bijoybanglaformac.com are run by Nasir Ahamed, an independent developer in Ireland (“we”, “us”). Under data protection law he is the controller of the information described here. You can reach him at {MAIL}.</p>

<h2>The Mac app</h2>
<p>Bijoy Bangla for Mac works entirely on your Mac. It does not connect to the internet, and it does not record, store or send anything you type. There are no accounts, no analytics and no crash reports.</p>
<p>When you install it, macOS checks the installer with Apple’s notarisation service. That check is made by your Mac and Apple, and <a href="https://www.apple.com/legal/privacy/">Apple’s privacy policy</a> applies to it.</p>

<h2>What the website collects</h2>
<h3>Server logs</h3>
<p>Like almost every website, our web server records each request it receives: your IP address, the date and time, the page or file asked for, the page you came from and your browser’s name and version. We use these logs to keep the site secure and working and to count visits. They are deleted automatically after a short period, normally 14 days.</p>
<h3>Visitor numbers</h3>
<p>The page footer shows how many people have visited. To count each visitor only once, our server keeps a short one-way code made from your IP address and browser, never the IP address itself, together with daily totals. Your browser fetches a tiny file when the page loads so we can tell people from automated bots.</p>
<h3>The “Ask a question” helper</h3>
<p>The helper’s answers are built into the page and work in your browser. Only two things reach our server: a question the helper could not answer (its first 200 characters) and the 👍 or 👎 you give an answer. We read these, without IP addresses, to add better answers. Please don’t type personal details such as your name, email or phone number into the helper.</p>
<h3>The typing keyboard</h3>
<p>Whatever you type with the Bijoy keyboard on the page stays in your browser. The Save button creates a text file on your own device; nothing is uploaded.</p>
<h3>Choices remembered in your browser</h3>
<p>The site remembers a few settings, such as your language, on your own device using your browser’s local storage. They are not cookies and are never sent to us. The <a href="../cookies/">Cookie Policy</a> lists them.</p>

<h2>Services from other companies</h2>
<ul>
<li><b>GitHub.</b> The Download button and source code links go to GitHub, which is owned by Microsoft, and <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a> applies there. If our own download counter is unavailable, your browser asks GitHub’s public service for the number of downloads.</li>
<li><b>Hosting.</b> Our hosting provider stores the website and its server logs for us and may not use them for anything else.</li>
</ul>
<p>GitHub may handle data outside the European Economic Area, under the safeguards described in its own policies. The fonts on this site are served from our own server, so no font service sees your visit.</p>

<h2>What we don’t do</h2>
<ul>
<li>No advertising, analytics tools or social media trackers.</li>
<li>No user accounts or sign-in.</li>
<li>We never sell your information or share it for marketing.</li>
</ul>

<h2>Why we may use this information</h2>
<p>We rely on our legitimate interests in running a secure, working website and improving it (Article 6(1)(f) of the GDPR). We keep only what serves that purpose and delete it when it is no longer needed.</p>

<h2>Your rights</h2>
<p>You can ask to see, correct or delete information about you, ask us to limit how we use it, or object to our use of it. Because we don’t keep IP addresses beyond the short-lived logs, we often can’t link anything to a particular person, but write to {MAIL} and we will help as far as we can. You can also complain to the <a href="https://www.dataprotection.ie">Data Protection Commission</a> in Ireland.</p>

<h2>Children</h2>
<p>The website is not aimed at children under 16, and we don’t knowingly collect information about them.</p>

<h2>Changes to this policy</h2>
<p>If we change how we handle information, we will update this page and the date at the top.</p>
"""

EN["terms"] = f"""
<p class="intro">These terms apply when you use bijoybanglaformac.com or download Bijoy Bangla for Mac. By using either, you accept them. If you don’t agree, please don’t use them.</p>

<h2>Who we are</h2>
<p>The website and software are provided by Nasir Ahamed, an independent developer in Ireland. Contact: {MAIL}.</p>

<h2>The software</h2>
<p>Bijoy Bangla for Mac is free and open source, released under the <a href="{GH}/blob/main/LICENSE">MIT licence</a>. The licence sets out what you may do with the software, including using, copying, changing and sharing it. Where these terms and the licence differ about the software, the licence applies.</p>

<h2>No warranty</h2>
<p>The software and website are provided “as is”, without any warranty. We work hard to make them reliable, but we can’t promise that they will work on every Mac, in every app, or without errors. Keep backups of important work.</p>

<h2>Limitation of liability</h2>
<p>As far as the law allows, we are not responsible for any loss or damage that comes from using, or being unable to use, the website or the software. Nothing in these terms limits any liability that the law does not allow us to limit, such as for fraud, or for death or personal injury caused by negligence.</p>

<h2>Using the website</h2>
<p>Please don’t try to break, overload or gain unauthorised access to the website, copy it automatically at a disruptive rate, or send unlawful or abusive content through the question helper.</p>

<h2>Trademarks</h2>
<p>This is an independent project. It is not affiliated with, endorsed by or connected to Ananda Computers. “Bijoy” is a trademark of its respective owner and is used here only to describe the keyboard layout. Apple, Mac and macOS are trademarks of Apple Inc.</p>

<h2>Other people’s work</h2>
<p>Some parts of the site come from others under their own licences, including the Bangla fonts (SIL Open Font License; Likhan, Ani and Mukti under the GNU GPL), the Avro phonetic rules (Mozilla Public License 1.1) and the Bangla word list (GNU GPL version 2). Links to other websites are provided for convenience; we are not responsible for their content.</p>

<h2>Privacy</h2>
<p>How we handle information is explained in the <a href="../privacy/">Privacy Policy</a> and the <a href="../cookies/">Cookie Policy</a>.</p>

<h2>Changes to these terms</h2>
<p>We may update these terms from time to time. The date at the top shows the latest version.</p>

<h2>Governing law</h2>
<p>These terms are governed by the laws of Ireland, and the courts of Ireland deal with any dispute. If you are a consumer living elsewhere, you keep any protections that the law of your country gives you.</p>
"""

EN["cookies"] = f"""
<p class="intro">bijoybanglaformac.com sets no cookies for visitors: no advertising, analytics or tracking cookies of any kind. That is why you don’t see a cookie banner.</p>

<h2>What the site keeps in your browser</h2>
<p>To remember a few of your choices, the site uses your browser’s local storage. This stays on your device, is never sent to us, and is kept until you clear it.</p>
<div class="table"><table>
<thead><tr><th>Name</th><th>What it remembers</th></tr></thead>
<tbody>
<tr><td><code>lang</code></td><td>Whether you chose English or Bangla</td></tr>
<tr><td><code>kbSound</code></td><td>Whether key sounds are on for the typing keyboard</td></tr>
<tr><td><code>hkMode</code></td><td>The typing mode in the question helper: Bijoy, Phonetic or English</td></tr>
<tr><td><code>kbFont</code></td><td>The font you chose for the typing keyboard</td></tr>
<tr><td><code>dlCount</code></td><td>The last download count, shown if the live number can’t be loaded</td></tr>
</tbody></table></div>

<h2>Other companies</h2>
<p>All fonts and files on the page come from our own server; no other company is contacted when the page loads, apart from GitHub for the download count if our own count is unavailable. When you go to GitHub to download the app or view the source code, GitHub may set its own cookies, as described in <a href="https://docs.github.com/en/site-policy/privacy-policies/github-cookies">GitHub’s cookie policy</a>.</p>

<h2>The site administrator</h2>
<p>The admin panel at /admin, used only by the person who runs this website, sets one session cookie (<code>bbadmin</code>) after signing in. It is strictly necessary for staying signed in, applies only to the admin pages and is deleted when the browser closes or the administrator signs out. Visitors never receive it.</p>

<h2>Clearing it</h2>
<p>You can remove everything the site has stored by clearing this website’s data in your browser’s settings. The site will simply go back to its normal settings.</p>

<h2>Questions</h2>
<p>Write to {MAIL}. If we ever start using cookies, we will update this page first.</p>
"""

# ---------------------------------------------------------------- Bangla
BN = {}
BN["privacy"] = f"""
<p class="intro">সংক্ষেপে: ম্যাক অ্যাপটি কোনো তথ্যই সংগ্রহ করে না। ওয়েবসাইট শুধু চলার জন্য যতটুকু দরকার ততটুকু রাখে; এতে কোনো বিজ্ঞাপন, ট্র্যাকিং বা কুকি নেই, আর আপনার তথ্য কখনো বিক্রি করা হয় না।</p>

<h2>আমরা কারা</h2>
<p>বিজয় বাংলা ফর ম্যাক ও bijoybanglaformac.com পরিচালনা করেন আয়ারল্যান্ডের স্বতন্ত্র ডেভেলপার Nasir Ahamed (“আমরা”)। তথ্য সুরক্ষা আইন অনুযায়ী এখানে বর্ণিত তথ্যের নিয়ন্ত্রক তিনি। যোগাযোগ: {MAIL}</p>

<h2>ম্যাক অ্যাপ</h2>
<p>বিজয় বাংলা ফর ম্যাক পুরোপুরি আপনার ম্যাকেই কাজ করে। এটি ইন্টারনেটে সংযুক্ত হয় না, আর আপনি যা টাইপ করেন তা রেকর্ড, সংরক্ষণ বা কোথাও পাঠায় না। কোনো অ্যাকাউন্ট, অ্যানালিটিক্স বা ক্র্যাশ রিপোর্ট নেই।</p>
<p>ইনস্টলের সময় macOS অ্যাপলের নোটারাইজেশন সেবা দিয়ে ইনস্টলারটি যাচাই করে। এই যাচাই আপনার ম্যাক ও অ্যাপলের মধ্যে হয়, এবং এতে <a href="https://www.apple.com/legal/privacy/">অ্যাপলের গোপনীয়তা নীতি</a> প্রযোজ্য।</p>

<h2>ওয়েবসাইট কী তথ্য রাখে</h2>
<h3>সার্ভার লগ</h3>
<p>প্রায় সব ওয়েবসাইটের মতোই আমাদের সার্ভার প্রতিটি অনুরোধের রেকর্ড রাখে: আপনার IP ঠিকানা, তারিখ ও সময়, কোন পাতা বা ফাইল চাওয়া হয়েছে, কোন পাতা থেকে এসেছেন এবং আপনার ব্রাউজারের নাম ও সংস্করণ। সাইট নিরাপদ ও সচল রাখতে এবং ভিজিট গুনতে আমরা এগুলো ব্যবহার করি। অল্প সময় পর, সাধারণত ১৪ দিনের মধ্যে, এগুলো আপনা থেকেই মুছে যায়।</p>
<h3>ভিজিটর সংখ্যা</h3>
<p>পাতার নিচে মোট ভিজিট দেখানো হয়। প্রত্যেক ভিজিটরকে একবারই গুনতে আমাদের সার্ভার আপনার IP ঠিকানা ও ব্রাউজার থেকে তৈরি একটি ছোট একমুখী কোড রাখে, IP ঠিকানাটি নিজে কখনো নয়, সঙ্গে দৈনিক মোট সংখ্যা। মানুষ ও স্বয়ংক্রিয় বট আলাদা করতে পাতা খোলার সময় আপনার ব্রাউজার একটি ছোট ফাইল আনে।</p>
<h3>“প্রশ্ন করুন” সহায়ক</h3>
<p>সহায়কের উত্তরগুলো পাতার ভেতরেই থাকে এবং আপনার ব্রাউজারে কাজ করে। আমাদের সার্ভারে শুধু দুটি জিনিস আসে: সহায়ক যে প্রশ্নের উত্তর দিতে পারেনি (প্রথম ২০০ অক্ষর), আর কোনো উত্তরে আপনার দেওয়া 👍 বা 👎। আরও ভালো উত্তর যোগ করতে আমরা এগুলো IP ঠিকানা ছাড়াই পড়ি। অনুগ্রহ করে সহায়কে আপনার নাম, ইমেইল বা ফোন নম্বরের মতো ব্যক্তিগত তথ্য লিখবেন না।</p>
<h3>টাইপিং কীবোর্ড</h3>
<p>পাতার বিজয় কীবোর্ডে আপনি যা লেখেন, তা আপনার ব্রাউজারেই থাকে। সেভ বোতাম আপনার নিজের ডিভাইসে একটি টেক্সট ফাইল তৈরি করে; কিছুই আপলোড হয় না।</p>
<h3>ব্রাউজারে মনে রাখা পছন্দ</h3>
<p>আপনার ভাষার মতো কয়েকটি পছন্দ সাইটটি ব্রাউজারের লোকাল স্টোরেজে আপনার ডিভাইসেই মনে রাখে। এগুলো কুকি নয় এবং কখনো আমাদের কাছে পাঠানো হয় না। তালিকাটি <a href="../cookies/">কুকি নীতিতে</a> আছে।</p>

<h2>অন্য প্রতিষ্ঠানের সেবা</h2>
<ul>
<li><b>GitHub।</b> ডাউনলোড বোতাম ও সোর্স কোডের লিংক মাইক্রোসফটের মালিকানাধীন GitHub-এ নিয়ে যায়, সেখানে <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub-এর গোপনীয়তা বিবৃতি</a> প্রযোজ্য। আমাদের নিজস্ব ডাউনলোড-গণনা না পাওয়া গেলে আপনার ব্রাউজার GitHub-এর উন্মুক্ত সেবা থেকে ডাউনলোডের সংখ্যা জেনে নেয়।</li>
<li><b>হোস্টিং।</b> আমাদের হোস্টিং প্রতিষ্ঠান আমাদের হয়ে ওয়েবসাইট ও সার্ভার লগ সংরক্ষণ করে, এবং অন্য কোনো কাজে এগুলো ব্যবহার করতে পারে না।</li>
</ul>
<p>GitHub তার নিজস্ব নীতিতে বর্ণিত সুরক্ষাব্যবস্থা মেনে ইউরোপীয় অর্থনৈতিক অঞ্চলের বাইরেও তথ্য প্রক্রিয়া করতে পারে। এই সাইটের ফন্ট আমাদের নিজস্ব সার্ভার থেকেই আসে, তাই কোনো ফন্ট সেবা আপনার ভিজিট দেখতে পায় না।</p>

<h2>আমরা যা করি না</h2>
<ul>
<li>কোনো বিজ্ঞাপন, অ্যানালিটিক্স টুল বা সোশ্যাল মিডিয়া ট্র্যাকার নেই।</li>
<li>কোনো অ্যাকাউন্ট বা সাইন-ইন নেই।</li>
<li>আপনার তথ্য কখনো বিক্রি করা হয় না বা বিপণনের জন্য কারও সঙ্গে ভাগ করা হয় না।</li>
</ul>

<h2>কেন এই তথ্য ব্যবহার করতে পারি</h2>
<p>একটি নিরাপদ, সচল ওয়েবসাইট চালানো ও তার উন্নতিতে আমাদের বৈধ স্বার্থের ভিত্তিতে (GDPR-এর অনুচ্ছেদ 6(1)(f))। এই উদ্দেশ্যে যতটুকু দরকার, শুধু ততটুকুই রাখি, আর প্রয়োজন ফুরালে মুছে ফেলি।</p>

<h2>আপনার অধিকার</h2>
<p>আপনার সম্পর্কে কোনো তথ্য দেখতে, সংশোধন করতে বা মুছে ফেলতে চাইতে পারেন, ব্যবহার সীমিত করতে বলতে পারেন, কিংবা আপত্তি জানাতে পারেন। স্বল্পস্থায়ী লগের বাইরে আমরা IP ঠিকানা রাখি না, তাই প্রায়ই কোনো তথ্য নির্দিষ্ট কোনো ব্যক্তির সঙ্গে মেলানো যায় না; তবু {MAIL}-এ লিখুন, যতটা পারি সাহায্য করব। আয়ারল্যান্ডের <a href="https://www.dataprotection.ie">ডেটা প্রোটেকশন কমিশনে</a> অভিযোগও করতে পারেন।</p>

<h2>শিশু</h2>
<p>ওয়েবসাইটটি ১৬ বছরের কম বয়সী শিশুদের জন্য নয়, এবং আমরা জেনেশুনে তাদের কোনো তথ্য সংগ্রহ করি না।</p>

<h2>এই নীতির পরিবর্তন</h2>
<p>তথ্য ব্যবহারের ধরনে কোনো পরিবর্তন হলে এই পাতা ও উপরের তারিখ হালনাগাদ করা হবে।</p>
"""

BN["terms"] = f"""
<p class="intro">bijoybanglaformac.com ব্যবহার করলে বা বিজয় বাংলা ফর ম্যাক ডাউনলোড করলে এই শর্তাবলি প্রযোজ্য। এর যেকোনোটি ব্যবহার করে আপনি শর্তগুলো মেনে নিচ্ছেন। একমত না হলে অনুগ্রহ করে ব্যবহার করবেন না।</p>

<h2>আমরা কারা</h2>
<p>ওয়েবসাইট ও সফটওয়্যারটি দিচ্ছেন আয়ারল্যান্ডের স্বতন্ত্র ডেভেলপার Nasir Ahamed। যোগাযোগ: {MAIL}</p>

<h2>সফটওয়্যার</h2>
<p>বিজয় বাংলা ফর ম্যাক বিনামূল্যের ও ওপেন সোর্স, <a href="{GH}/blob/main/LICENSE">MIT লাইসেন্সে</a> প্রকাশিত। সফটওয়্যারটি ব্যবহার, কপি, পরিবর্তন ও বিতরণসহ আপনি কী করতে পারবেন, তা লাইসেন্সে বলা আছে। সফটওয়্যার বিষয়ে এই শর্তাবলি ও লাইসেন্সের মধ্যে পার্থক্য থাকলে লাইসেন্সই প্রযোজ্য।</p>

<h2>কোনো ওয়ারেন্টি নেই</h2>
<p>সফটওয়্যার ও ওয়েবসাইট “যেমন আছে” ভিত্তিতে, কোনো ওয়ারেন্টি ছাড়া দেওয়া হয়। এগুলো নির্ভরযোগ্য রাখতে আমরা যথাসাধ্য চেষ্টা করি, তবে প্রতিটি ম্যাকে, প্রতিটি অ্যাপে বা কোনো ত্রুটি ছাড়াই চলবে, এমন নিশ্চয়তা দিতে পারি না। গুরুত্বপূর্ণ কাজের ব্যাকআপ রাখুন।</p>

<h2>দায়ের সীমা</h2>
<p>আইন যতটুকু অনুমতি দেয়, ওয়েবসাইট বা সফটওয়্যার ব্যবহার করে, বা ব্যবহার করতে না পেরে কোনো ক্ষতি হলে তার দায় আমাদের নয়। আইন যে দায় সীমিত করার অনুমতি দেয় না, যেমন প্রতারণা বা অবহেলায় মৃত্যু বা ব্যক্তিগত আঘাত, এই শর্তাবলি তা সীমিত করে না।</p>

<h2>ওয়েবসাইট ব্যবহার</h2>
<p>অনুগ্রহ করে ওয়েবসাইট বিকল করা, অতিরিক্ত চাপ দেওয়া বা অননুমোদিতভাবে প্রবেশের চেষ্টা করবেন না, ক্ষতিকর হারে স্বয়ংক্রিয়ভাবে কপি করবেন না, এবং প্রশ্ন-সহায়কে বেআইনি বা আপত্তিকর কিছু পাঠাবেন না।</p>

<h2>ট্রেডমার্ক</h2>
<p>এটি একটি স্বতন্ত্র প্রকল্প। আনন্দ কম্পিউটার্সের সঙ্গে এর কোনো সম্পর্ক বা অনুমোদন নেই। ‘বিজয়’ এর স্বত্বাধিকারীর ট্রেডমার্ক, এখানে শুধু কীবোর্ড লেআউটটি বোঝাতে ব্যবহৃত। Apple, Mac ও macOS হলো Apple Inc.-এর ট্রেডমার্ক।</p>

<h2>অন্যদের কাজ</h2>
<p>সাইটের কিছু অংশ অন্যদের তৈরি, তাদের নিজস্ব লাইসেন্সে: বাংলা ফন্টগুলো (SIL Open Font License; Likhan, Ani ও Mukti GNU GPL-এ), অভ্র ফোনেটিক নিয়ম (Mozilla Public License 1.1) ও বাংলা শব্দতালিকা (GNU GPL সংস্করণ ২)। অন্য ওয়েবসাইটের লিংক সুবিধার জন্য দেওয়া; সেগুলোর বিষয়বস্তুর দায় আমাদের নয়।</p>

<h2>গোপনীয়তা</h2>
<p>আমরা কীভাবে তথ্য ব্যবহার করি, তা <a href="../privacy/">গোপনীয়তা নীতি</a> ও <a href="../cookies/">কুকি নীতিতে</a> ব্যাখ্যা করা আছে।</p>

<h2>শর্তাবলির পরিবর্তন</h2>
<p>সময়ে সময়ে এই শর্তাবলি হালনাগাদ হতে পারে। উপরের তারিখটি সর্বশেষ সংস্করণ নির্দেশ করে।</p>

<h2>প্রযোজ্য আইন</h2>
<p>এই শর্তাবলি আয়ারল্যান্ডের আইন অনুযায়ী পরিচালিত, এবং যেকোনো বিরোধ আয়ারল্যান্ডের আদালতে নিষ্পত্তি হবে। আপনি অন্য দেশে বসবাসকারী ভোক্তা হলে সে দেশের আইন আপনাকে যে সুরক্ষা দেয়, তা বহাল থাকবে।</p>
"""

BN["cookies"] = f"""
<p class="intro">bijoybanglaformac.com ভিজিটরদের জন্য কোনো কুকি ব্যবহার করে না: বিজ্ঞাপন, অ্যানালিটিক্স বা ট্র্যাকিং, কোনো ধরনের কুকিই নয়। তাই এখানে কোনো কুকি ব্যানারও দেখবেন না।</p>

<h2>ব্রাউজারে সাইটটি যা রাখে</h2>
<p>আপনার কয়েকটি পছন্দ মনে রাখতে সাইটটি ব্রাউজারের লোকাল স্টোরেজ ব্যবহার করে। এগুলো আপনার ডিভাইসেই থাকে, কখনো আমাদের কাছে পাঠানো হয় না, এবং আপনি মুছে না ফেলা পর্যন্ত থাকে।</p>
<div class="table"><table>
<thead><tr><th>নাম</th><th>যা মনে রাখে</th></tr></thead>
<tbody>
<tr><td><code>lang</code></td><td>আপনি ইংরেজি না বাংলা বেছে নিয়েছেন</td></tr>
<tr><td><code>kbSound</code></td><td>টাইপিং কীবোর্ডে কী-এর শব্দ চালু আছে কি না</td></tr>
<tr><td><code>hkMode</code></td><td>প্রশ্ন-সহায়কে টাইপিং মোড: বিজয়, ফোনেটিক বা ইংরেজি</td></tr>
<tr><td><code>kbFont</code></td><td>টাইপিং কীবোর্ডের জন্য আপনার বেছে নেওয়া ফন্ট</td></tr>
<tr><td><code>dlCount</code></td><td>সর্বশেষ ডাউনলোড সংখ্যা, সরাসরি সংখ্যাটি না পাওয়া গেলে দেখানোর জন্য</td></tr>
</tbody></table></div>

<h2>অন্য প্রতিষ্ঠান</h2>
<p>পাতার সব ফন্ট ও ফাইল আমাদের নিজস্ব সার্ভার থেকেই আসে; পাতা খোলার সময় অন্য কোনো প্রতিষ্ঠানের সঙ্গে যোগাযোগ হয় না, শুধু আমাদের নিজস্ব ডাউনলোড-গণনা না পাওয়া গেলে GitHub থেকে সংখ্যাটি আনা হয়। অ্যাপ ডাউনলোড বা সোর্স কোড দেখতে GitHub-এ গেলে GitHub নিজস্ব কুকি বসাতে পারে, যা <a href="https://docs.github.com/en/site-policy/privacy-policies/github-cookies">GitHub-এর কুকি নীতিতে</a> বর্ণিত।</p>

<h2>সাইট পরিচালক</h2>
<p>/admin-এর অ্যাডমিন প্যানেল শুধু এই ওয়েবসাইটের পরিচালক ব্যবহার করেন। সাইন ইন করার পর এটি একটি সেশন কুকি (<code>bbadmin</code>) বসায়, যা সাইন ইন অবস্থায় থাকার জন্য অপরিহার্য, শুধু অ্যাডমিন পাতাগুলোর জন্য প্রযোজ্য, এবং ব্রাউজার বন্ধ করলে বা সাইন আউট করলে মুছে যায়। সাধারণ ভিজিটররা এটি কখনো পান না।</p>

<h2>মুছে ফেলা</h2>
<p>ব্রাউজারের সেটিংসে এই ওয়েবসাইটের ডেটা মুছে ফেললে সাইটের রাখা সবকিছু মুছে যাবে। সাইটটি তখন শুধু তার স্বাভাবিক সেটিংসে ফিরে যাবে।</p>

<h2>প্রশ্ন</h2>
<p>{MAIL}-এ লিখুন। কখনো কুকি ব্যবহার শুরু করলে আগে এই পাতা হালনাগাদ করা হবে।</p>
"""

TEXT = {"en": EN, "bn": BN}

STYLE = """
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--paper); color: var(--ink); }
a { color: var(--green); }
.lg-wrap { max-width: 760px; margin: 0 auto; padding: 0 24px; }
.lg-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 0; }
.lg-head img { display: block; height: 54px; width: auto; }
.lg-head .lg-lang { padding: 8px 16px; border-radius: 999px; background: var(--tint); color: var(--ink); text-decoration: none; font-size: 15px; }
.lg-tabs { display: flex; gap: 4px; padding: 4px; margin: 28px 0 40px; border-radius: 999px; background: var(--tint); width: max-content; max-width: 100%; }
.lg-tabs a { padding: 8px 18px; border-radius: 999px; color: var(--ink); text-decoration: none; font-size: 15px; white-space: nowrap; }
.lg-tabs a[aria-current="page"] { background: var(--card); font-weight: 600; box-shadow: 0 1px 3px rgba(0, 0, 0, .12); }
h1 { font: 700 clamp(36px, 6vw, 52px)/1.1 var(--display); letter-spacing: -.03em; margin: 0 0 10px; }
.lg-date { color: var(--muted); font-size: 15px; margin: 0 0 32px; }
.intro { font-size: 20px; line-height: 1.55; margin: 0 0 8px; }
article h2 { text-align: left; font: 600 24px/1.25 var(--display); letter-spacing: -.015em; margin: 44px 0 10px; }
article h3 { font: 600 18px/1.3 var(--sans); margin: 26px 0 6px; }
article p, article li { font-size: 17px; line-height: 1.65; margin: 0 0 12px; }
article ul { padding-left: 1.2em; margin: 0 0 12px; }
article code { font: 500 15px ui-monospace, SFMono-Regular, Menlo, monospace; background: var(--tint); padding: 2px 6px; border-radius: 6px; }
.table { overflow-x: auto; margin: 16px 0; }
table { width: 100%; border-collapse: collapse; font-size: 16px; }
th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { font-weight: 600; color: var(--muted); font-size: 14px; }
.lg-foot { margin-top: 72px; padding: 32px 0 48px; background: var(--tint); color: var(--muted); font-size: 14px; }
.lg-foot p { margin: 0 0 12px; }
.lg-foot nav { display: flex; flex-wrap: wrap; gap: 6px 20px; }
.lg-foot a { color: var(--muted); }
html[lang="bn"] body { font-family: "Kohinoor Bangla", "Noto Sans Bengali", var(--sans); }
html[lang="bn"] h1, html[lang="bn"] article h2 { letter-spacing: 0; line-height: 1.35; }
@media (max-width: 640px) {
  .lg-wrap { padding: 0 18px; }
  .lg-head img { height: 46px; }
  .lg-tabs { margin: 20px 0 32px; }
  .lg-tabs a { padding: 8px 13px; font-size: 15.5px; }
  .intro { font-size: 21px; }
  article h2 { font-size: 25px; }
  article h3 { font-size: 20px; }
  article p, article li { font-size: 19px; }
  table { font-size: 17px; }
  .lg-foot { font-size: 16px; }
}
"""


def url(lang, page):
    return f"/{'bn/' if lang == 'bn' else ''}{page}/"


def build(lang, page):
    ui = UI[lang]
    other = "en" if lang == "bn" else "bn"
    title = ui["names"][page]
    home = "/bn/" if lang == "bn" else "/"
    logo, logo_dark = ("/logo-bn.svg", "/logo-bn-dark.svg") if lang == "bn" else ("/logo.svg", "/logo-dark.svg")
    cur = ' aria-current="page"'
    tabs = "".join(f'<a href="{url(lang, p)}"{cur if p == page else ""}>{ui["short"][p]}</a>' for p in PAGES)
    foot_links = "".join(f'<a href="{url(lang, p)}">{ui["names"][p]}</a>' for p in PAGES)
    body = TEXT[lang][page].strip()
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} - Bijoy Bangla for Mac</title>
<meta name="description" content="{DESC[lang][page]}">
<meta name="theme-color" content="#0B6B3F">
<link rel="canonical" href="{SITE}{url(lang, page)}">
<link rel="alternate" hreflang="en" href="{SITE}{url('en', page)}">
<link rel="alternate" hreflang="bn" href="{SITE}{url('bn', page)}">
<link rel="alternate" hreflang="x-default" href="{SITE}{url('en', page)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/site.css?v=14">
<link rel="stylesheet" href="/theme.css?v=13">
<style>{STYLE}</style>
</head>
<body>
<div class="lg-wrap">
  <header class="lg-head">
    <a href="{home}" aria-label="{ui['home']}"><picture><source srcset="{logo_dark}" media="(prefers-color-scheme: dark)"><img src="{logo}" width="88" height="54" alt=""></picture></a>
    <a class="lg-lang" href="{url(other, page)}" lang="{other}">{ui['other']}</a>
  </header>
  <nav class="lg-tabs" aria-label="{ui['legal']}">{tabs}</nav>
  <article>
    <h1>{title}</h1>
    <p class="lg-date">{ui['updated']}: {UPDATED[lang]}</p>
{body}
  </article>
</div>
<footer class="lg-foot">
  <div class="lg-wrap">
    <p>{ui['foot']}</p>
    <nav aria-label="{ui['legal']}"><a href="{home}">{ui['home']}</a>{foot_links}</nav>
  </div>
</footer>
</body>
</html>
"""


def main():
    for lang in ("en", "bn"):
        for page in PAGES:
            out = DOCS / url(lang, page).strip("/") / "index.html"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(build(lang, page), encoding="utf-8")
            print("wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
