#!/usr/bin/env python3
"""Adds link-preview tags (og:title, og:description, og:url, og:image) to every game page that lacks them.
Safe to run any number of times. Run from the repo root: python3 tools/og_tags.py"""
import html, json, os, re
from PIL import Image

SKIP = {'about', 'contact', 'burst-games', 'crypto-slots', 'game-data', 'assets', 'css', 'img', 'fonts', 'clips', 'tools'}
home = open('index.html', encoding='utf-8').read()
names = {}
for m in re.finditer(r'href="([a-z0-9-]+)/"[^>]*>(?:(?!</a>).)*?<b>([^<]+)</b>', home, re.S):
    names[m.group(1)] = html.unescape(m.group(2))
os.makedirs('img/og', exist_ok=True)
changed = []
for d in sorted(os.listdir('.')):
    page = f'{d}/index.html'
    if d in SKIP or d.startswith('.') or re.search(r'-[0-9a-f]{8}$', d) or not os.path.isfile(page):
        continue
    s = open(page, encoding='utf-8').read()
    src = f'{d}/card.webp' if os.path.isfile(f'{d}/card.webp') else f'img/thumb/{d}.webp'
    out = f'img/og/{d}.jpg'
    if os.path.isfile(src) and (not os.path.isfile(out) or os.path.getmtime(src) > os.path.getmtime(out) + 1 and 'og:image' not in s):
        Image.open(src).convert('RGB').save(out, 'JPEG', quality=88)
    if 'og:image' in s or '</head>' not in s or not os.path.isfile(out):
        continue
    w, h = Image.open(out).size
    t = re.search(r'<title>([^<]*)', s)
    title = names.get(d) or (html.unescape(t.group(1)).strip() if t else d)
    desc = None
    if os.path.isfile(f'{d}/card.json'):
        try:
            desc = json.load(open(f'{d}/card.json', encoding='utf-8')).get('tagline')
        except Exception:
            pass
    if not desc:
        m = re.search(r'<meta name="description" content="([^"]*)"', s)
        desc = html.unescape(m.group(1)) if m else None
    if not desc:
        desc = f'Play the free demo of {title}, a Reelbit game.'
    e = lambda x: html.escape(x, quote=True)
    tags = (f'<meta property="og:type" content="website"><meta property="og:site_name" content="Reelbit">'
            f'<meta property="og:title" content="{e(title)} | Reelbit"><meta property="og:description" content="{e(desc)}">'
            f'<meta property="og:url" content="https://reelbit.io/{d}/"><meta property="og:image" content="https://reelbit.io/{out}">'
            f'<meta property="og:image:width" content="{w}"><meta property="og:image:height" content="{h}">'
            f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://reelbit.io/{out}">\n')
    open(page, 'w', encoding='utf-8').write(s.replace('</head>', tags + '</head>', 1))
    changed.append(d)
print('tags added to:', ', '.join(changed) if changed else 'nothing (all pages already have them)')
