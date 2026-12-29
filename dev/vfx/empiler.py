# empiler.py <sortie> <dossier/nom>... : planches l'une sous l'autre
import sys
from PIL import Image
L=sys.argv[2:];o=Image.new('RGB',(2560,720*len(L)))
for i,x in enumerate(L): o.paste(Image.open('shots/'+x+'.jpg'),(0,720*i))
o.save(sys.argv[1])
