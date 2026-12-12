"""Значок приложения из картинки: чистит фон, режет под все плотности экранов Android и для веб-версии.

    python tools/make-icon.py android/icon-variants/v1-shield.png

Выход:
  android/res/mipmap-*/ic_launcher.png, ic_launcher_round.png — для Android 7 (квадрат и круг);
  android/res/mipmap-*/ic_launcher_fg.png + mipmap-anydpi-v26/*.xml — адаптивный значок Android 8+ (телефон сам
  обрезает кругом/скруглённым квадратом; рисунок занимает центр, чтобы края не срезались);
  android/icon.png — итоговый рисунок 1024; app/icon-192.png — значок вкладки и ярлыка веб-версии.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / 'android' / 'res'
BG_IN, BG_OUT = (30, 44, 98), (11, 16, 38)          # тёмно-синий фон игры: светлее в центре, темнее к краям
DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def radial(size):
    """Круговой градиент фона."""
    im = Image.new('RGB', (size, size))
    px = im.load(); c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            t = min(1, ((x - c) ** 2 + (y - c) ** 2) ** 0.5 / (c * 1.15))
            px[x, y] = tuple(round(BG_IN[k] + (BG_OUT[k] - BG_IN[k]) * t) for k in range(3))
    return im


def clean(src):
    """Рваные почти-чёрные пятна по краям картинки заменяем ровным градиентом (с мягкой границей)."""
    im = src.convert('RGB').resize((1024, 1024), Image.LANCZOS)
    dark = Image.eval(im.convert('L'), lambda v: 255 if v < 22 else 0).filter(ImageFilter.GaussianBlur(6))
    return Image.composite(radial(1024), im, dark)


def save(im, size, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.resize((size, size), Image.LANCZOS).save(path, optimize=True)


def main():
    art = clean(Image.open(sys.argv[1]))
    art.save(ROOT / 'android' / 'icon.png')
    # адаптивный значок: холст 108dp, рисунок ~76dp в центре (система показывает центральные ~72dp)
    fg = radial(1024); inner = art.resize((720, 720), Image.LANCZOS)
    # края рисунка плавно растворяем в фоне — иначе виден квадрат
    feather = Image.new('L', (720, 720), 0)
    ImageDraw.Draw(feather).rounded_rectangle((40, 40, 679, 679), radius=150, fill=255)
    fg.paste(inner, (152, 152), feather.filter(ImageFilter.GaussianBlur(40)))
    # круглый для Android 7
    round_im = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); mask = Image.new('L', (1024, 1024), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 1023, 1023), fill=255)
    round_im.paste(art, (0, 0), mask)
    for d, k in DENS.items():
        save(art, round(48 * k), RES / ('mipmap-' + d) / 'ic_launcher.png')
        save(round_im, round(48 * k), RES / ('mipmap-' + d) / 'ic_launcher_round.png')
        save(fg, round(108 * k), RES / ('mipmap-' + d) / 'ic_launcher_fg.png')
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@color/ic_launcher_bg" />\n    <foreground android:drawable="@mipmap/ic_launcher_fg" />\n</adaptive-icon>\n')
    (RES / 'mipmap-anydpi-v26').mkdir(parents=True, exist_ok=True)
    for name in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        (RES / 'mipmap-anydpi-v26' / name).write_text(xml, encoding='utf-8')
    (RES / 'values').mkdir(parents=True, exist_ok=True)
    (RES / 'values' / 'colors.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                                               '    <color name="ic_launcher_bg">#%02X%02X%02X</color>\n</resources>\n' % BG_OUT, encoding='utf-8')
    save(art, 192, ROOT / 'app' / 'icon-192.png')
    print('Значок готов: android/icon.png, mipmap-*, app/icon-192.png')


if __name__ == '__main__':
    main()
