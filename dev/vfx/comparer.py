# comparer.py <sortie> <dossier/nom:case>... : colle des cases (0 a 7) de planches, deux par ligne
import sys
from PIL import Image
L=sys.argv[2:];o=Image.new('RGB',(1280,360*((len(L)+1)//2)))
for i,x in enumerate(L):
    f,c=x.split(':');c=int(c);a=Image.open('shots/'+f+'.jpg');o.paste(a.crop((c%4*640,c//4*360,c%4*640+640,c//4*360+360)),(i%2*640,i//2*360))
o.save(sys.argv[1])
