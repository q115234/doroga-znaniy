"""Скачивает иконки предметов и умений с game-icons.net (CC BY 3.0) и собирает app/js/icons.js.

    python tools/fetch-icons.py

Иконки одного стиля (белый силуэт), в игре перекрашиваются под редкость предмета.
Добавить иконку: имя (как в https://github.com/game-icons/icons) и автор — в список NEED, перезапустить.
Авторы попадают в ICON_CREDITS — их показывает раздел родителей («Об игре»).
"""
import json, re, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = 'https://raw.githubusercontent.com/game-icons/icons/master/{}/{}.svg'
NEED = """
lorc/broadsword delapouite/rusty-sword lorc/plain-dagger lorc/stone-axe lorc/pocket-bow lorc/battle-axe lorc/wizard-staff
lorc/spiked-mace delapouite/bow-arrow lorc/crystal-wand lorc/trident delapouite/warhammer lorc/rune-sword
delapouite/thor-hammer lorc/flaming-trident lorc/zeus-sword lorc/energy-sword
delapouite/light-helm skoll/wooden-helmet lorc/visored-helm delapouite/viking-helmet delapouite/spartan-helmet lorc/horned-helm
delapouite/samurai-helmet delapouite/black-knight-helm delapouite/overlord-helm caro-asercion/warlord-helmet
lorc/leather-vest lorc/robe delapouite/leather-armor lorc/layered-armor lorc/breastplate delapouite/chest-armor
lorc/spiked-armor delapouite/ninja-armor delapouite/heart-armor delapouite/cape-armor
delapouite/primitive-necklace delapouite/feather-necklace lorc/gem-pendant delapouite/tribal-pendant delapouite/power-ring
delapouite/emerald-necklace lorc/gem-necklace lorc/skull-ring lorc/fire-ring delapouite/all-seeing-eye
lorc/crystal-cluster lorc/anvil delapouite/health-potion delapouite/coins skoll/open-treasure-chest delapouite/backpack
lorc/claw-hammer lorc/power-lightning
delapouite/sword-brandish lorc/magic-shield lorc/lightning-shout lorc/scroll-unfurled lorc/fireball zeromancer/heart-plus
lorc/arrow-scope delapouite/eye-target lorc/wolf-trap
""".split()


def main():
    icons, authors = {}, set()
    for item in NEED:
        author, name = item.split('/')
        with urllib.request.urlopen(urllib.request.Request(RAW.format(author, name), headers={'User-Agent': 'Mozilla/5.0'})) as r:
            svg = r.read().decode('utf-8')
        paths = [d for d in re.findall(r'<path[^>]*\sd="([^"]+)"', svg) if d != 'M0 0h512v512H0z']
        if not paths:
            raise SystemExit('нет контура: ' + item)
        icons[name] = ' '.join(paths)
        authors.add(author)
    out = ROOT / 'app' / 'js' / 'icons.js'
    out.write_text('/* Иконки предметов и умений: game-icons.net, CC BY 3.0 (авторы — ICON_CREDITS). Собрано tools/fetch-icons.py — руками не править. */\n'
                   'var ICONS = ' + json.dumps(icons, ensure_ascii=False, indent=0) + ';\n'
                   'var ICON_CREDITS = ' + json.dumps(sorted(authors)) + ';\n', encoding='utf-8')
    print('иконок: %d, авторы: %s, файл %s (%.0f КБ)' % (len(icons), ', '.join(sorted(authors)), out, out.stat().st_size / 1024))


if __name__ == '__main__':
    main()
