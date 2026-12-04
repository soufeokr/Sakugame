#!/usr/bin/env python3
"""Sakugame — construit la version test du site dans test/ (https://soufeokr.github.io/Sakugame/test/).

Depuis la 1.1, la version test est une copie exacte du site principal (Arena, navigation, pages comprises),
avec seulement : pas d'indexation par les moteurs de recherche, « [TEST] » dans le titre, et le repère
« Version test » (affiché par arena-bridge.js et Arena quand l'adresse contient /test/).
Le dossier test/ est entièrement régénéré : ne pas le modifier à la main.

Usage : python3 tools/build_test.py
"""
import hashlib
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEST = os.path.join(ROOT, 'test')
SKIP_TOP = {'tools', '.github', 'test', 'sitemap.xml', 'robots.txt', '404.html', 'CNAME'}


def tracked_files():
    out = subprocess.run(['git', 'ls-files'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split('\n')
    files = []
    for f in out:
        if not f:
            continue
        top = f.split('/')[0]
        if top in SKIP_TOP or f.endswith('.md') or re.match(r'google[0-9a-f]+\.html$', f):
            continue
        files.append(f)
    return files


def digest(paths):
    h = hashlib.sha1()
    for p in sorted(paths):
        with open(p, 'rb') as fh:
            h.update(p.encode() + fh.read())
    return h.hexdigest()[:8]


def replace_once(text, old, new, label):
    if text.count(old) != 1:
        sys.exit('build_test: motif introuvable ou multiple (%s)' % label)
    return text.replace(old, new, 1)


def main():
    if os.path.isdir(TEST):
        shutil.rmtree(TEST)
    os.makedirs(TEST)
    files = tracked_files()
    for f in files:
        dst = os.path.join(TEST, f)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, f), dst)

    p = os.path.join(TEST, 'index.html')
    with open(p, encoding='utf-8') as fh:
        s = fh.read()
    s = replace_once(s, '<meta charset="UTF-8">', '<meta charset="UTF-8">\n<meta name="robots" content="noindex,nofollow">', 'charset')
    s = re.sub(r'<title>(.*?)</title>', lambda m: '<title>[TEST] ' + m.group(1) + '</title>', s, count=1)
    s = re.sub(r'<link rel="canonical"[^>]*>\n?', '', s, count=1)
    s = s.replace('content="https://soufeokr.github.io/Sakugame/"', 'content="https://soufeokr.github.io/Sakugame/test/"')
    with open(p, 'w', encoding='utf-8') as fh:
        fh.write(s)
    with open(os.path.join(TEST, 'robots.txt'), 'w') as fh:
        fh.write('User-agent: *\nDisallow: /\n')
    print('version test construite : %d fichiers' % len(files))


if __name__ == '__main__':
    main()
