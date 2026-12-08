"""Desenha a prévia do mostrador (res/drawable-nodpi/preview.png), igual ao watchface.xml.

Rodar de novo se mudar o layout:  python3 relogio/mostrador/gerar_previa.py
A prévia aparece na lista de mostradores do relógio e do Galaxy Wearable.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

AQUI = Path(__file__).parent
FONTES = AQUI.parent / "app/src/main/res/font"
S = 2  # desenha em dobro e reduz, para as bordas ficarem lisas
BAIXA, ALTA, VACUO = "#00D0FC", "#FF7062", "#46DA89"
TEXTO, APAGADO, TRILHO = "#ECF3F5", "#88989E", "#1E2A2D"


def fonte(nome, tam):
    return ImageFont.truetype(str(FONTES / nome), tam * S)


def centro(d, caixa, texto, f, cor):
    x, y, w, h = [v * S for v in caixa]
    l, t, r, b = d.textbbox((0, 0), texto, font=f)
    d.text((x + (w - (r - l)) / 2 - l, y + (h - (b - t)) / 2 - t), texto, font=f, fill=cor)


def slot(d, x, y, w, h, titulo, valor, cor, tv, tt, cor_titulo):
    altura_titulo = tt + 8
    centro(d, (x, y, w, altura_titulo), titulo, fonte("space_grotesk_medium.ttf", tt), cor_titulo)
    centro(d, (x, y + altura_titulo, w, h - altura_titulo), valor, fonte("jetbrains_mono_medium.ttf", tv), cor)


img = Image.new("RGB", (450 * S, 450 * S), "black")
d = ImageDraw.Draw(img)
caixa = [7 * S, 7 * S, 443 * S, 443 * S]
# PIL: 0° = 3 horas; no Watch Face Format 0° = 12 horas.
d.arc(caixa, 190 - 90, 350 - 90, fill=BAIXA, width=3 * S)
d.arc(caixa, 10 - 90, 170 - 90, fill=ALTA, width=3 * S)
for a, b in [((225, 96), (225, 322)), ((64, 230), (386, 230)), ((110, 336), (340, 336))]:
    d.line([a[0] * S, a[1] * S, b[0] * S, b[1] * S], fill=TRILHO, width=2 * S)
centro(d, (150, 26, 150, 48), "10:08", fonte("space_grotesk_medium.ttf", 36), APAGADO)
slot(d, 40, 84, 178, 140, "BAIXA", "119", BAIXA, 76, 22, BAIXA)
slot(d, 232, 84, 178, 140, "ALTA", "336", ALTA, 76, 22, ALTA)
slot(d, 66, 238, 152, 92, "SA K", "5,4", TEXTO, 52, 20, APAGADO)
slot(d, 232, 238, 152, 92, "SR K", "5,3", TEXTO, 52, 20, APAGADO)
slot(d, 120, 342, 210, 88, "MÍCRON", "1.250", VACUO, 48, 18, VACUO)
# Recorte redondo, como na tela do relógio.
mascara = Image.new("L", img.size, 0)
ImageDraw.Draw(mascara).ellipse([0, 0, 450 * S, 450 * S], fill=255)
fundo = Image.new("RGB", img.size, "black")
fundo.paste(img, (0, 0), mascara)
saida = AQUI / "src/main/res/drawable-nodpi/preview.png"
fundo.resize((450, 450), Image.LANCZOS).save(saida, optimize=True)
print(saida)
