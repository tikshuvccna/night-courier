"""Puts pictures from tmp side by side. Usage: sheet.py <out> <cols> <width> names..."""
import sys
from PIL import Image
out, cols, w, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
im = [Image.open(f'../tmp/{n}.png').convert('RGB') for n in names]; im = [i.resize((w, round(i.height * w / i.width))) for i in im]; h = max(i.height for i in im); rows = -(-len(im) // cols)
s = Image.new('RGB', (cols * w, rows * h)); [s.paste(i, (k % cols * w, k // cols * h)) for k, i in enumerate(im)]; s.save(f'../tmp/{out}.png')
