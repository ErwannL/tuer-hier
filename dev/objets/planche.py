# Planche-contact : python3 dev/objets/planche.py sortie.jpg colonnes largeur image1.jpg ...
import sys; from PIL import Image, ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=sys.argv[4:]; h=w*9//16; n=(len(L)+c-1)//c; P=Image.new('RGB',(c*w,n*h)); d=ImageDraw.Draw(P)
for i,f in enumerate(L):
    x,y=i%c*w,i//c*h
    try: P.paste(Image.open(f).resize((w,h),Image.LANCZOS),(x,y))
    except Exception as e: d.text((x+4,y+20),'?',fill='red')
    t=f.split('/')[-1][:-4]; d.rectangle((x,y,x+7*len(t)+4,y+12),fill='black'); d.text((x+2,y),t,fill='yellow')
P.save(o,quality=88)
