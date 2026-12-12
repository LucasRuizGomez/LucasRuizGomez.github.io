# Contact sheet of a plan run: capture/frames/plan/<name>/*.jpg -> capture/frames/plan/<name>.png, time stamped
import glob, sys
from PIL import Image, ImageDraw

name = sys.argv[1]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 5
fs = sorted(glob.glob(f'capture/frames/plan/{name}/*.jpg'))
ims = []
for f in fs:
    im = Image.open(f).convert('RGB').resize((480, 270))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 64, 18], fill='black')
    d.text((4, 3), f.split('_')[-1][:-4] + 's', fill='yellow')
    ims.append(im)
rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (480 * cols, 270 * rows))
for i, im in enumerate(ims):
    s.paste(im, ((i % cols) * 480, (i // cols) * 270))
s.save(f'capture/frames/plan/{name}.png')
print(len(ims))
