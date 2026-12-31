#!/usr/bin/env python3
"""A js/icons.js előállítása a Lucide ikonkészletből (https://lucide.dev, ISC licenc).

Használat: töltsd le a csomagot (npm pack lucide-static; tar xzf lucide-static-*.tgz), majd
    python3 tools/icons_gen.py <a kicsomagolt package/icons mappa>
Új emoji felvétele: írd be az EMO táblába (emoji -> Lucide ikonnév, a nevek: https://lucide.dev/icons), és futtasd újra.
A „text” kulcsú emojik csak a változatválasztóval (U+FE0F, emojiként megjelenítve) cserélődnek, egyébként szöveges jelek maradnak.
"""
import json, os, re, sys

EMO = {
    # szerkesztő, feladatok
    '▶': 'play', '✔': 'check', '🔍': 'search', '🔎': 'search', '↺': 'rotate-ccw', '💾': 'save', '🔗': 'link',
    '📎': 'paperclip', '⚠': 'triangle-alert', '💡': 'lightbulb', '📄': 'file-text', '🔮': 'sparkles', '🎯': 'target',
    '⏮': 'skip-back', '◀': 'chevron-left', '⏭': 'skip-forward', '⌨': 'keyboard', '🧩': 'puzzle', '🎓': 'graduation-cap',
    '🧾': 'scroll-text', '🔁': 'repeat', '✏': 'pencil', '🔑': 'key-round', '🛠': 'wrench', '🪜': 'stairs-arrow-up-right',
    '🐞': 'bug', '💬': 'message-circle', '💻': 'laptop', '☰': 'menu', '🎉': 'party-popper', '🏅': 'medal', '⚡': 'zap',
    '✅': 'circle-check', '💎': 'gem', '🏆': 'trophy', '📖': 'book-open', '📝': 'notebook-pen', '📥': 'download',
    '🖼': 'image', '↩': 'undo-2', '🔘': 'circle-dot', '📱': 'smartphone', '🐢': 'turtle', '🎲': 'dice-5', '🔀': 'shuffle',
    '👥': 'users', '📚': 'library-big', '↔\ufe0f': 'move-horizontal', '🦶': 'footprints', '🎚': 'sliders-horizontal',
    '🆕': 'badge-plus', '🔥': 'flame', '🖨': 'printer', '📤': 'send', '⏱': 'timer', '📋': 'clipboard-copy', '✉': 'mail',
    '❌': 'circle-x', '🌓': 'sun-moon', 'ℹ': 'info',
    # jelvények, ünneplés
    '🆙': 'arrow-big-up', '🌱': 'sprout', '🔟': 'list-checks', '💯': 'badge-check', '🚀': 'rocket', '🌟': 'star',
    '🏛': 'landmark', '🧑\u200d💻': 'square-terminal', '🕷': 'bug-off', '🧪': 'flask-conical', '🧙': 'wand-sparkles',
    '🕵': 'scan-eye', '🎱': 'crosshair', '🧠': 'brain', '⛓': 'link-2', '🌪': 'tornado', '📅': 'calendar-check',
    '🗓': 'calendar-days', '🏃': 'activity', '🦉': 'moon-star', '🐦': 'bird', '🏔': 'mountain-snow', '🌋': 'volcano',
    '👑': 'crown', '⭐': 'star', '🌠': 'sparkle', '💫': 'sparkles', '🧗': 'mountain', '🪂': 'plane-takeoff', '🧭': 'compass',
    '📈': 'chart-line', '🎖': 'award',
    # mini-projektek
    '✂': 'scissors', '🛒': 'shopping-cart', '🔢': 'binary', '📊': 'chart-column', '🔐': 'lock-keyhole', '🗺': 'map',
    '🌀': 'orbit', '🌸': 'flower-2', '♟': 'chess-pawn', '🌲': 'tree-pine',
    # főfeladat, robot, napi rejtvény, kvíz, térkép, hangok
    '⚔': 'swords', '🛡': 'shield', '🐉': 'castle', '📽': 'presentation', '🔊': 'volume-2', '🔇': 'volume-x', '🤖': 'bot',
    '🏁': 'flag', '🎨': 'palette', '🖌': 'brush', '🦄': 'brain-circuit', '⛳': 'flag-triangle-right', '⛶': 'maximize', '🔒': 'lock', '🃏': 'square-stack', '🛍': 'shopping-bag', '🎩': 'hat-glasses', '🕶': 'glasses', '🙂': 'smile', '☀': 'sun', '🐍': 'worm', '🔄': 'refresh-cw',
}


# színcsoportok (a CSS-ben: .ic.k-<csoport>); ami egyikben sincs (nyilak, menü, vissza), a szöveg színét kapja
COLOR = {
    'blue': 'info search link link-2 paperclip file-text book-open library-big download send mail smartphone image map compass '
            'save clipboard-copy scroll-text calendar-check calendar-days users bird moon-star moon',
    'green': 'worm check circle-check badge-check sprout tree-pine play list-checks repeat activity footprints turtle chart-line',
    'amber': 'smile lightbulb star sparkle sparkles trophy medal award crown zap key-round sun-moon sun flag-triangle-right',
    'red': 'bug bug-off circle-x target crosshair lock-keyhole swords flag',
    'orange': 'flame triangle-alert rocket volcano timer shopping-cart stairs-arrow-up-right',
    'purple': 'hat-glasses glasses square-stack graduation-cap brain gem notebook-pen wand-sparkles puzzle scan-eye flask-conical orbit tornado dice-5 shuffle '
              'chess-pawn landmark brain-circuit castle palette',
    'teal': 'bot presentation shield brush volume-2 laptop keyboard square-terminal binary pencil wrench sliders-horizontal chart-column message-circle mountain '
            'mountain-snow plane-takeoff arrow-big-up badge-plus printer scissors move-horizontal',
    'pink': 'shopping-bag party-popper flower-2',
}

EXTRA = ['chevrons-left', 'sun', 'moon']   # emojihoz nem kötött, a kódból ico()-val kért ikonok


def inner(path):
    s = open(path, encoding='utf-8').read()
    body = s[s.index('>', s.index('<svg')) + 1:s.rindex('</svg>')]
    return re.sub(r'\s*\n\s*', '', re.sub(r'\s*/>', '/>', body)).strip()


def main():
    d = sys.argv[1]
    icons = {}
    for name in sorted(set(EMO.values()) | set(EXTRA)):
        p = os.path.join(d, name + '.svg')
        if not os.path.exists(p):
            sys.exit('nincs ilyen Lucide ikon: ' + name)
        icons[name] = inner(p)
    out = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icons_tpl.js'), encoding='utf-8').read()
    out = out.replace('/*ICONS*/', json.dumps(icons, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ''))
    out = out.replace('/*EMO*/', json.dumps(EMO, ensure_ascii=False, sort_keys=True))
    icol = {n: c for c, ns in COLOR.items() for n in ns.split()}
    bad = [n for n in icol if n not in icons]
    if bad:
        sys.exit('színezett, de nem használt ikon: ' + ', '.join(bad))
    out = out.replace('/*ICOL*/', json.dumps(icol, sort_keys=True))
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(os.path.join(root, 'js', 'icons.js'), 'w', encoding='utf-8').write(out)
    print('js/icons.js: %d ikon, %d emoji' % (len(icons), len(EMO)))


if __name__ == '__main__':
    main()
