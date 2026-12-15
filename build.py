#!/usr/bin/env python3
"""Build herdfall.html: one self-contained file from src/.

  src/shell.html        page skeleton and styles
  src/vendor/*          parts reused from "Till the Thaw" (three.js, fonts, models, sprites, sound, AimedShot)
  src/img/*.webp        pictures, inlined as data URLs
  src/game/*.js         Herdfall's own code, concatenated in file-name order

Run:  python3 build.py
"""
import base64, glob, os

ROOT = os.path.dirname(os.path.abspath(__file__))
S = lambda *p: os.path.join(ROOT, 'src', *p)

VENDOR = [  # order matters: three first
    ('three.js r160 (MIT)', 'three.js'),
    ('Sound: waltz, wind and footsteps (from Till the Thaw)', 'sound.js'),
    ('AimedShot: the shot between heartbeats (from Till the Thaw)', 'aimedshot.js'),
    ('3D sky panorama (from Till the Thaw)', 'sky.js'),
    ('3D forest with bark texture (from Till the Thaw)', 'forest.js'),
    ('3D elk (from Till the Thaw)', 'stag.js'),
    ('3D person, coat colour patch (from Till the Thaw)', 'keeper3.js'),
    ('3D dog, wolf patch (from Till the Thaw)', 'hound3.js'),
    ('3D freight sled (from Till the Thaw)', 'freight.js'),
    ('Pixel trees (from Till the Thaw)', 'pixvista.js'),
    ('Pixel people and elk (from Till the Thaw)', 'pixkeeper.js'),
    ('Pixel dogs and sled (from Till the Thaw)', 'pets.js'),
    ('Pixel lodge (from Till the Thaw)', 'pixcabin.js'),
    ('Pixel homestead props (from Till the Thaw)', 'pixhome.js'),
]


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def script(name, code):
    code = code.replace('</script', '<\\/script')
    bar = '=' * 70
    return f'<script>\n/* {bar}\n   SECTION: {name}\n   {bar} */\n{code}\n</script>\n'


def main():
    html = read(S('shell.html'))
    html = html.replace('/*@FONTS@*/', read(S('vendor', 'fonts.css')))
    parts = [script(n, read(S('vendor', f))) for n, f in VENDOR]
    imgs = {}
    for p in sorted(glob.glob(S('img', '*.webp'))):
        with open(p, 'rb') as f:
            imgs[os.path.splitext(os.path.basename(p))[0]] = 'data:image/webp;base64,' + base64.b64encode(f.read()).decode()
    parts.append(script('Pictures', 'const IMG={\n' + ',\n'.join(f'{k}:"{v}"' for k, v in imgs.items()) + '};'))
    for p in sorted(glob.glob(S('game', '*.js'))):
        parts.append(script('Herdfall · ' + os.path.basename(p), read(p)))
    html = html.replace('<!--@SCRIPTS@-->', ''.join(parts))
    out = os.path.join(ROOT, 'herdfall.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'herdfall.html  {os.path.getsize(out)/1e6:.2f} MB')


if __name__ == '__main__':
    main()
