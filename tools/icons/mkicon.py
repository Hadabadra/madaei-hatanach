# בונה איקון: מסגרת ספר זהובה (מתוך chullin.png) + סמל זהוב מאמוג'י
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter, ImageEnhance
base=Image.open(sys.argv[1]).convert('RGBA').resize((256,256))
emoji=sys.argv[2]; out=sys.argv[3]
px=base.load()
bg=(252,251,247,255)
# אזור הפנים: מלבן בתוך המסגרת
box=(62,64,194,180)
d=ImageDraw.Draw(base); d.rectangle(box, fill=bg)
f=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
e=Image.new('RGBA',(160,160),(0,0,0,0)); ImageDraw.Draw(e).text((10,10),emoji,font=f,embedded_color=True)
e=e.crop(e.getbbox()).resize((84,84))
a=e.split()[3]
g=ImageOps.grayscale(e); g=ImageOps.autocontrast(g,cutoff=2); g=ImageEnhance.Contrast(g).enhance(1.6)
gold=ImageOps.colorize(g,(110,70,10),(255,225,120),mid=(205,150,40)).convert('RGBA'); gold.putalpha(a)
shadow=Image.new('RGBA',gold.size,(80,50,0,0)); shadow.putalpha(a.filter(ImageFilter.GaussianBlur(2)).point(lambda v:v*0.5))
cx=(box[0]+box[2])//2-42; cy=(box[1]+box[3])//2-42
base.alpha_composite(shadow,(cx+2,cy+3)); base.alpha_composite(gold,(cx,cy))
base.save(out)
