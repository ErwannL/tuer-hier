// Lettres peintes au pochoir, cuites dans la couleur : tampon(texte, corps) -> (u, v) => part d'encre (u de gauche à droite, v de bas en haut, 0 à 1). rapport : largeur / hauteur.
import { execFileSync } from 'node:child_process';
export function tampon(texte, corps = 160) {
  const py = `import sys;from PIL import Image,ImageDraw,ImageFont\nf=ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',int(sys.argv[2]))\nb=f.getbbox(sys.argv[1]);i=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8));ImageDraw.Draw(i).text((4-b[0],4-b[1]),sys.argv[1],font=f,fill=255)\nsys.stdout.buffer.write(i.width.to_bytes(4,'little')+i.height.to_bytes(4,'little')+i.tobytes())`;
  const b = execFileSync('python3', ['-I', '-c', py, texte, String(corps)], { maxBuffer: 1e8 }), w = b.readUInt32LE(0), h = b.readUInt32LE(4), f = (u, v) => { if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return 0; return b[8 + Math.min(h - 1, (1 - v) * h | 0) * w + Math.min(w - 1, u * w | 0)] / 255; };
  f.rapport = w / h; return f;
}
