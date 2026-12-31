"""Imagens da prévia em webp. uso: python -m vasos.empacotar <pasta_dos_renders> <pasta_da_previa>"""
import glob
import os
import sys

from PIL import Image

for f in glob.glob(sys.argv[1] + '/*.png'):
    Image.open(f).save(f'{sys.argv[2]}/{os.path.basename(f)[:-4]}.webp', quality=90, method=4)
