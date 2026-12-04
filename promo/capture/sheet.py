"""Contact sheet: python sheet.py out.png img1 img2 ... (4 columns, labelled)."""
import os
import sys

from PIL import Image, ImageDraw

files = sys.argv[2:]
cols, w, h = 4, 480, 270
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * (h + 20)), 'white')
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h))
    x, y = (i % cols) * w, (i // cols) * (h + 20)
    sheet.paste(im, (x, y + 20))
    d.text((x + 4, y + 4), os.path.basename(f), fill='black')
sheet.save(sys.argv[1])
