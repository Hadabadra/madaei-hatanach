#!/usr/bin/env python3
"""#1112 — איקוני המדריכים על מסגרת אחת (הספר הזהוב של אוצריא, מתוך domem.png), רקע שקוף, ואותו זהב.
leshon / reader / periods / study: הסמל עצמו נחתך מהאיקון הקיים והלבן הופך לשקיפות. dailyevent: לוח שנה מצויר מחדש.
שימוש: python3 tools/icons/unify-icons.py   (כותב ל-icon/cats; המקורות — האיקונים שלפני 7.20.0, בהיסטוריית הגיט)"""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = os.path.join(os.path.dirname(__file__), '../../icon/cats/')
S = 256
def unwhite(im):
    """לבן → שקוף: כמה הפיקסל רחוק מלבן בערוץ הכחול (בזהב הוא נמוך), והצבע מחושב בלי הלבן שנמהל בו"""
    a = np.asarray(im.convert('RGBA')).astype(float); rgb, al = a[..., :3], a[..., 3:] / 255
    rgb = rgb * al + 255 * (1 - al); sat = rgb.max(-1) - rgb.min(-1)
    k = np.clip((255 - rgb[..., 2]) / 150, 0, 1) * np.clip((sat - 14) / 40, 0, 1)
    col = np.where(k[..., None] > .02, (rgb - 255 * (1 - k[..., None])) / np.maximum(k[..., None], .02), 0)
    return Image.fromarray(np.dstack([np.clip(col, 0, 255), k * 255]).astype('uint8'), 'RGBA')
frame = Image.open(D + 'domem.png').convert('RGBA').resize((S, S), Image.LANCZOS)
px = np.asarray(frame).copy(); INN = (62, 66, 194, 178)          # פנים הספר — מתרוקן מהיהלום
px[INN[1]:INN[3], INN[0]:INN[2], 3] = 0; px[INN[3]:187, 112:144, 3] = 0; frame = Image.fromarray(px)
def compose(sym, out, h=100):
    sym = sym.crop(sym.getbbox()); r = min(h / sym.height, 116 / sym.width); sym = sym.resize((round(sym.width * r), round(sym.height * r)), Image.LANCZOS)
    im = frame.copy(); cx, cy = 128, 122; sh = Image.new('RGBA', sym.size, (90, 60, 0, 0)); sh.putalpha(sym.split()[3].point(lambda v: v // 4))
    im.alpha_composite(sh, (cx - sym.width // 2 + 1, cy - sym.height // 2 + 2)); im.alpha_composite(sym, (cx - sym.width // 2, cy - sym.height // 2)); im.save(D + out, optimize=True); print(out, os.path.getsize(D + out) // 1024, 'KB')
def cut(name, box):
    im = Image.open(D + name).convert('RGBA').resize((S, S), Image.LANCZOS).crop(box); u = unwhite(im); a = u.split()[3].point(lambda v: 0 if v < 40 else v); u.putalpha(a); return u
def gold(mask):
    h, w = mask.size[1], mask.size[0]; y = np.linspace(0, 1, h)[:, None]; c0, c1, c2 = np.array([236, 190, 84]), np.array([205, 150, 44]), np.array([160, 108, 22])
    g = np.where(y[..., None] < .5, c0 + (c1 - c0) * (y[..., None] * 2), c1 + (c2 - c1) * (y[..., None] * 2 - 1)); g = np.broadcast_to(g, (h, w, 3))
    return Image.fromarray(np.dstack([g, np.asarray(mask)]).astype('uint8'), 'RGBA')
def calendar():
    k = 8; m = Image.new('L', (100 * k, 100 * k), 0); d = ImageDraw.Draw(m); r = lambda a, b, c, e, rad, f: d.rounded_rectangle((a * k, b * k, c * k, e * k), rad * k, fill=f)
    r(4, 12, 96, 98, 9, 255); r(11, 36, 89, 91, 4, 0)            # גוף הלוח וחלון הימים
    for x in (27, 73): r(x - 8, 2, x + 8, 28, 7, 0); r(x - 4.5, 3, x + 4.5, 25, 4.5, 255)
    for i in range(4):
        for j in range(3):
            x, y = 17 + i * 18, 42 + j * 16.5
            if (i, j) == (1, 1): r(x - 3, y - 2.5, x + 15, y + 13.5, 3, 255)
            else: r(x + 1, y + .5, x + 11, y + 10, 2, 170)
    return gold(m.resize((400, 400), Image.LANCZOS))
syms = {'leshon.png': (cut('leshon.png', (80, 74, 176, 170)), 98), 'reader.png': (cut('reader.png', (74, 72, 182, 168)), 84), 'periods.png': (cut('periods.png', (80, 60, 176, 174)), 104), 'study.png': (cut('study.png', (52, 58, 194, 172)), 100), 'dailyevent.png': (calendar(), 98)}
for n, (s, h) in syms.items(): compose(s, n, h)
