# בונה איקון: מסגרת ספר זהובה (מתוך chullin.png) + אותיות עבריות זהובות (במקום אמוג'י)
# שימוש: python3 mkicon-text.py <frame.png> "<טקסט>" <out.png> [font.ttf]
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter, ImageEnhance
base=Image.open(sys.argv[1]).convert('RGBA').resize((256,256))
txt=sys.argv[2]; out=sys.argv[3]
font=sys.argv[4] if len(sys.argv)>4 else '/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf'
bg=(252,251,247,255); box=(62,64,194,180)
ImageDraw.Draw(base).rectangle(box, fill=bg)
f=ImageFont.truetype(font,150)
e=Image.new('L',(420,260),0); ImageDraw.Draw(e).text((10,10),txt[::-1] if '--rev' in sys.argv else txt,font=f,fill=255)
e=e.crop(e.getbbox()); r=min(110/e.width,96/e.height); e=e.resize((int(e.width*r),int(e.height*r)))
grad=Image.linear_gradient('L').resize(e.size)
gold=ImageOps.colorize(grad,(255,225,120),(120,75,10),mid=(205,150,40)).convert('RGBA'); gold.putalpha(e)
sh=Image.new('RGBA',e.size,(80,50,0,0)); sh.putalpha(e.filter(ImageFilter.GaussianBlur(2)).point(lambda v:v*0.5))
cx=(box[0]+box[2]-e.width)//2; cy=(box[1]+box[3]-e.height)//2
base.alpha_composite(sh,(cx+2,cy+3)); base.alpha_composite(gold,(cx,cy)); base.save(out)
