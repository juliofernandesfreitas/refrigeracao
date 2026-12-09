"""Gera o mostrador "Refrigeração": res/raw/watchface.xml e a prévia res/drawable-nodpi/preview.png.

As duas saem do mesmo desenho (as medidas abaixo), para a prévia não mentir.
Rodar de novo depois de mudar:  python3 relogio/mostrador/gerar.py
O watchface.xml é conferido no GitHub pelo validador oficial do Watch Face Format.
"""
import math
from pathlib import Path

AQUI = Path(__file__).parent
APP = "app.refrigeracao.campo/app.refrigeracao.campo.relogio.complicacoes."
FONTE = "SYNC_TO_DEVICE"

# Cores do tema HUD Ciano do app.
BAIXA, BAIXA_ESCURO = "#00D0FC", "#00566E"
ALTA, ALTA_ESCURO = "#FF7062", "#7A2A22"
VACUO, VACUO_ESCURO = "#46DA89", "#155F38"
SA_COR, SR_COR = "#FFBC36", "#B58CFF"
TEXTO, APAGADO = "#ECF3F5", "#88989E"

C, R, GROSSO = 225, 200, 12          # centro, raio e grossura dos arcos de manômetro
BAIXA_INI, VARRE = 210, 120          # baixa: de 210° (embaixo à esquerda) subindo 120°
ALTA_FIM = 150                       # alta: termina em 150° (embaixo à direita), sobe 120°

# Quadros (x, y, largura, altura) em coordenadas da tela de 450×450.
Q_BAIXA = (0, 0, 225, 450)
Q_ALTA = (225, 0, 225, 450)
Q_FLUIDO = (160, 74, 130, 22)
Q_GRAFICO = (90, 214, 270, 74)
Q_SA = (118, 296, 72, 72)
Q_SR = (260, 296, 72, 72)
Q_VACUO = (150, 372, 150, 42)
HORA = (165, 38, 120, 36)
# Número grande dentro do quadro da baixa (o da alta é espelhado).
NUM_X, NUM_L = 52, 170

RAZAO = ("(([COMPLICATION.RANGED_VALUE_VALUE] - [COMPLICATION.RANGED_VALUE_MIN]) / "
         "([COMPLICATION.RANGED_VALUE_MAX] - [COMPLICATION.RANGED_VALUE_MIN]))")


def cor_alfa(cor, alfa):
    return f"#{alfa:02X}{cor[1:]}"


def ambiente_some():
    return '<Variant mode="AMBIENT" target="alpha" value="0" />'


def texto(x, y, w, h, tam, cor, expr=None, literal=None, peso="NORMAL", brilho=None, espaco=None, ambiente=True, molde="%s"):
    conteudo = f"<Template>{molde}<Parameter expression=\"{expr}\" /></Template>" if expr else literal
    if brilho:
        conteudo = f'<OutGlow color="{brilho}" radius="14">{conteudo}</OutGlow>'
    esp = f' letterSpacing="{espaco}"' if espaco else ""
    var = "" if ambiente else ambiente_some()
    return (f'<PartText x="{x}" y="{y}" width="{w}" height="{h}">{var}'
            f'<Text align="CENTER" maxLines="1"><Font family="{FONTE}" size="{tam}" color="{cor}" weight="{peso}"{esp}>'
            f'{conteudo}</Font></Text></PartText>')


def slot(sid, nome, q, tipos, provedor, tipo_provedor, limite, complicacoes):
    x, y, w, h = q
    return f"""
        <!-- {nome} -->
        <ComplicationSlot slotId="{sid}" name="{nome}" x="{x}" y="{y}" width="{w}" height="{h}" supportedTypes="{tipos} EMPTY">
            <DefaultProviderPolicy defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY"
                primaryProvider="{APP}{provedor}" primaryProviderType="{tipo_provedor}" />
            {limite}
            {complicacoes}
            <Complication type="EMPTY">{texto(0, 0, w, h, 14, APAGADO, literal="--")}</Complication>
        </ComplicationSlot>"""


def arco_manometro(cx, cor, escuro, baixa):
    """Trilho, brilho e arco do valor (cresce de baixo para cima)."""
    caixa = f'centerX="{cx}" centerY="{C}" width="{2 * R}" height="{2 * R}"'
    if baixa:
        ini, fim = BAIXA_INI, BAIXA_INI + VARRE
        dinamico = lambda: f'<Transform target="endAngle" value="{ini} + {VARRE} * {RAZAO}" />'
        cheio = f'startAngle="{ini}" endAngle="{ini}"'
    else:
        ini, fim = ALTA_FIM - VARRE, ALTA_FIM
        dinamico = lambda: f'<Transform target="startAngle" value="{fim} - {VARRE} * {RAZAO}" />'
        cheio = f'startAngle="{fim}" endAngle="{fim}"'
    grad = (f'<SweepGradient centerX="{cx}" centerY="{C}" startAngle="{ini}" endAngle="{fim}" '
            f'colors="{escuro} {cor}" positions="0 1" />')
    if not baixa:  # na alta o arco cresce para o outro lado: mais claro na ponta de cima
        grad = (f'<SweepGradient centerX="{cx}" centerY="{C}" startAngle="{ini}" endAngle="{fim}" '
                f'colors="{cor} {escuro}" positions="0 1" />')
    return f"""<PartDraw x="0" y="0" width="225" height="450">{ambiente_some()}
                    <Arc {caixa} startAngle="{ini}" endAngle="{fim}"><Stroke color="{cor_alfa(cor, 0x26)}" thickness="{GROSSO}" cap="ROUND" /></Arc>
                    <Arc {caixa} {cheio}>{dinamico()}<Stroke color="{cor_alfa(cor, 0x40)}" thickness="{GROSSO + 16}" cap="ROUND" /></Arc>
                    <Arc {caixa} {cheio}>{dinamico()}<Stroke color="{cor}" thickness="{GROSSO}" cap="ROUND">{grad}</Stroke></Arc>
                </PartDraw>"""


def manometro(sid, nome, q, provedor, cor, escuro, baixa):
    nx = NUM_X if baixa else 225 - NUM_X - NUM_L
    cx = C if baixa else 0
    numeros = (texto(nx, 104, NUM_L, 24, 18, cor, "[COMPLICATION.TITLE]", peso="MEDIUM", espaco="0.15")
               + texto(nx, 126, NUM_L, 64, 60, TEXTO, "[COMPLICATION.TEXT]", peso="SEMI_BOLD", brilho=cor_alfa(cor, 0xAA))
               + texto(nx, 188, NUM_L, 20, 15, APAGADO, literal="psi", ambiente=False))
    ranged = f'<Complication type="RANGED_VALUE">{arco_manometro(cx, cor, escuro, baixa)}{numeros}</Complication>'
    curto = f'<Complication type="SHORT_TEXT">{numeros}</Complication>'
    # Toque: a região do número e do arco daquele lado.
    limite = f'<BoundingBox x="{0 if baixa else 0}" y="40" width="225" height="170" />'
    return slot(sid, nome, q, "RANGED_VALUE SHORT_TEXT", provedor, "RANGED_VALUE", limite, ranged + curto)


def anel(sid, nome, q, provedor, cor):
    x, y, w, h = q
    d, g = 62, 6
    o = (w - d) / 2
    caixa = f'centerX="{w / 2}" centerY="{h / 2}" width="{d}" height="{d}"'
    desenho = f"""<PartDraw x="0" y="0" width="{w}" height="{h}">{ambiente_some()}
                    <Ellipse x="{o - 4}" y="{o - 4}" width="{d + 8}" height="{d + 8}"><Fill color="#0AFFFFFF" /></Ellipse>
                    <Arc {caixa} startAngle="0" endAngle="360"><Stroke color="{cor_alfa(cor, 0x26)}" thickness="{g}" /></Arc>
                    <Arc {caixa} startAngle="0" endAngle="0"><Transform target="endAngle" value="360 * {RAZAO}" /><Stroke color="{cor_alfa(cor, 0x40)}" thickness="{g + 8}" cap="ROUND" /></Arc>
                    <Arc {caixa} startAngle="0" endAngle="0"><Transform target="endAngle" value="360 * {RAZAO}" /><Stroke color="{cor}" thickness="{g}" cap="ROUND" /></Arc>
                </PartDraw>"""
    numeros = (texto(0, 15, w, 16, 12, cor, "[COMPLICATION.TITLE]", peso="MEDIUM", espaco="0.1")
               + texto(0, 30, w, 28, 22, TEXTO, "[COMPLICATION.TEXT]", peso="SEMI_BOLD"))
    ranged = f'<Complication type="RANGED_VALUE">{desenho}{numeros}</Complication>'
    curto = f'<Complication type="SHORT_TEXT">{numeros}</Complication>'
    return slot(sid, nome, q, "RANGED_VALUE SHORT_TEXT", provedor, "RANGED_VALUE",
                f'<BoundingOval x="0" y="0" width="{w}" height="{h}" />', ranged + curto)


def vacuo(sid, q):
    x, y, w, h = q
    bx, bl, by = 25, 100, 32
    num = texto(0, 0, w, 30, 26, TEXTO, "[COMPLICATION.TEXT]", peso="SEMI_BOLD", brilho=cor_alfa(VACUO, 0xAA), molde="%s µ")
    barra = f"""<PartDraw x="0" y="0" width="{w}" height="{h}">{ambiente_some()}
                    <RoundRectangle x="{bx}" y="{by}" width="{bl}" height="6" cornerRadiusX="3" cornerRadiusY="3"><Fill color="{cor_alfa(VACUO, 0x26)}" /></RoundRectangle>
                    <RoundRectangle x="{bx}" y="{by}" width="6" height="6" cornerRadiusX="3" cornerRadiusY="3"><Transform target="width" value="6 + {bl - 6} * {RAZAO}" /><Fill color="{VACUO}"><LinearGradient startX="{bx}" startY="0" endX="{bx + bl}" endY="0" colors="{VACUO_ESCURO} {VACUO}" positions="0 1" /></Fill></RoundRectangle>
                </PartDraw>"""
    ranged = f'<Complication type="RANGED_VALUE">{num}{barra}</Complication>'
    curto = f'<Complication type="SHORT_TEXT">{num}</Complication>'
    return slot(sid, "Vacuo", q, "RANGED_VALUE SHORT_TEXT", "FonteVacuo", "RANGED_VALUE",
                f'<BoundingRoundBox x="0" y="0" width="{w}" height="{h}" cornerRadius="16" />', ranged + curto)


def fluido(sid, q):
    x, y, w, h = q
    t = texto(0, 0, w, h, 15, BAIXA, "[COMPLICATION.TEXT]", peso="MEDIUM", espaco="0.2", ambiente=False)
    return slot(sid, "Fluido", q, "SHORT_TEXT", "FonteFluido", "SHORT_TEXT",
                f'<BoundingBox x="0" y="0" width="{w}" height="{h}" />', f'<Complication type="SHORT_TEXT">{t}</Complication>')


def grafico(sid, q):
    x, y, w, h = q
    img = (f'<PartImage x="0" y="0" width="{w}" height="{h}">{ambiente_some()}'
           f'<Image resource="[COMPLICATION.PHOTO_IMAGE]" /></PartImage>')
    return slot(sid, "Grafico", q, "PHOTO_IMAGE", "FonteGrafico", "PHOTO_IMAGE",
                f'<BoundingRoundBox x="0" y="0" width="{w}" height="{h}" cornerRadius="12" />',
                f'<Complication type="PHOTO_IMAGE">{img}</Complication>')


def marcas():
    """Marcas de escala por fora dos arcos (cada 10°, maiores a cada 30°)."""
    linhas = []
    for ini, cor in ((BAIXA_INI, BAIXA), (ALTA_FIM - VARRE, ALTA)):
        for k in range(0, VARRE + 1, 10):
            a = math.radians(ini + k)
            r1, r2 = (211, 223) if k % 30 == 0 else (211, 217)
            alfa = 0x99 if k % 30 == 0 else 0x4D
            x1, y1 = C + r1 * math.sin(a), C - r1 * math.cos(a)
            x2, y2 = C + r2 * math.sin(a), C - r2 * math.cos(a)
            linhas.append(f'<Line startX="{x1:.1f}" startY="{y1:.1f}" endX="{x2:.1f}" endY="{y2:.1f}">'
                          f'<Stroke color="{cor_alfa(cor, alfa)}" thickness="2" cap="ROUND" /></Line>')
    return "\n            ".join(linhas)


def watchface():
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!--
  Mostrador "Refrigeração" (Watch Face Format 2). GERADO por relogio/mostrador/gerar.py: mude lá.
  Painel de instrumento para o monitoramento em campo: arcos de manômetro (azul = baixa à esquerda,
  vermelho = alta à direita) que enchem com a pressão, gráfico dos últimos 10 minutos, anéis de SA e SR,
  barra do vácuo até a meta e a hora pequena no topo. Cada parte é uma complicação do app do relógio
  (dá para trocar no editor: toque e segure o mostrador). No modo sempre ligado ficam só os números.
-->
<WatchFace width="450" height="450">
    <Metadata key="CLOCK_TYPE" value="DIGITAL" />
    <Metadata key="PREVIEW_TIME" value="10:08:00" />
    <Scene backgroundColor="#FF000000">

        <!-- Fundo com brilho azulado no centro -->
        <PartDraw x="0" y="0" width="450" height="450">{ambiente_some()}
            <Ellipse x="0" y="0" width="450" height="450">
                <Fill color="#FF000000"><RadialGradient centerX="225" centerY="215" radius="225" colors="#FF0B2026 #FF050C0F #FF000000" positions="0 0.55 1" /></Fill>
            </Ellipse>
        </PartDraw>

        <!-- Escala dos manômetros -->
        <PartDraw x="0" y="0" width="450" height="450">{ambiente_some()}
            {marcas()}
        </PartDraw>

        <!-- Hora pequena no topo -->
        <DigitalClock x="{HORA[0]}" y="{HORA[1]}" width="{HORA[2]}" height="{HORA[3]}">
            <TimeText format="hh:mm" hourFormat="SYNC_TO_DEVICE" align="CENTER" x="0" y="0" width="{HORA[2]}" height="{HORA[3]}">
                <Font family="{FONTE}" size="28" color="{APAGADO}" weight="MEDIUM" />
            </TimeText>
        </DigitalClock>
{manometro(1, "Baixa", Q_BAIXA, "FonteBaixa", BAIXA, BAIXA_ESCURO, True)}
{manometro(2, "Alta", Q_ALTA, "FonteAlta", ALTA, ALTA_ESCURO, False)}
{grafico(3, Q_GRAFICO)}
{anel(4, "SA", Q_SA, "FonteSa", SA_COR)}
{anel(5, "SR", Q_SR, "FonteSr", SR_COR)}
{vacuo(6, Q_VACUO)}
{fluido(7, Q_FLUIDO)}
    </Scene>
</WatchFace>
"""


# ---------------------------------------------------------------- prévia (PIL)

def previa():
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    S = 3
    FONTES = AQUI.parent / "app/src/main/res/font"

    def f(nome, tam):
        return ImageFont.truetype(str(FONTES / nome), int(tam * S))

    def rgb(c, a=255):
        return (int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), a)

    W = 450 * S
    base = Image.new("RGBA", (W, W), (0, 0, 0, 255))
    # fundo radial
    fundo = Image.new("RGBA", (W, W))
    d = ImageDraw.Draw(fundo)
    for r in range(225 * S, 0, -3):
        t = r / (225 * S)
        k = max(0.0, 1 - t)
        cor = (int(11 * k + 5 * (1 - k) * (t < .55)), int(32 * k + 12 * (1 - k) * (t < .55)), int(38 * k + 15 * (1 - k) * (t < .55)), 255)
        d.ellipse([225 * S - r, 215 * S - r, 225 * S + r, 215 * S + r], fill=cor)
    base.alpha_composite(fundo)
    brilho = Image.new("RGBA", (W, W))
    nitido = Image.new("RGBA", (W, W))
    db, dn = ImageDraw.Draw(brilho), ImageDraw.Draw(nitido)

    def arco(dr, cx, cy, raio, a0, a1, cor, grossura):
        caixa = [(cx - raio) * S, (cy - raio) * S, (cx + raio) * S, (cy + raio) * S]
        dr.arc(caixa, a0 - 90, a1 - 90, fill=cor, width=int(grossura * S))
        for a in (a0, a1):  # pontas redondas
            rad = math.radians(a)
            px, py = (cx + raio * math.sin(rad) - 0) * S, (cy - raio * math.cos(rad)) * S
            rr = grossura * S / 2
            px -= math.sin(rad) * grossura * S / 2
            py += math.cos(rad) * grossura * S / 2
            dr.ellipse([px - rr, py - rr, px + rr, py + rr], fill=cor)

    def degrade(dr, cx, cy, raio, a0, a1, c0, c1, grossura, passos=60):
        for i in range(passos):
            t = i / passos
            cor = tuple(int(rgb(c0)[j] * (1 - t) + rgb(c1)[j] * t) for j in range(3)) + (255,)
            caixa = [(cx - raio) * S, (cy - raio) * S, (cx + raio) * S, (cy + raio) * S]
            aa = a0 + (a1 - a0) * t
            ab = a0 + (a1 - a0) * (i + 1.5) / passos
            dr.arc(caixa, min(aa, ab) - 90, max(aa, ab) - 90, fill=cor, width=int(grossura * S))

    # marcas
    for ini, cor in ((BAIXA_INI, BAIXA), (ALTA_FIM - VARRE, ALTA)):
        for k in range(0, VARRE + 1, 10):
            a = math.radians(ini + k)
            r1, r2 = (211, 223) if k % 30 == 0 else (211, 217)
            alfa = 0x99 if k % 30 == 0 else 0x4D
            dn.line([(C + r1 * math.sin(a)) * S, (C - r1 * math.cos(a)) * S, (C + r2 * math.sin(a)) * S, (C - r2 * math.cos(a)) * S],
                    fill=rgb(cor, alfa), width=2 * S)
    # manômetros (exemplo: baixa 119/250, alta 336/600)
    rb, ra = 119 / 250, 336 / 600
    arco(dn, C, C, R - GROSSO / 2, BAIXA_INI, BAIXA_INI + VARRE, rgb(BAIXA, 0x26), GROSSO)
    arco(dn, C, C, R - GROSSO / 2, ALTA_FIM - VARRE, ALTA_FIM, rgb(ALTA, 0x26), GROSSO)
    arco(db, C, C, R - GROSSO / 2, BAIXA_INI, BAIXA_INI + VARRE * rb, rgb(BAIXA, 0x90), GROSSO + 16)
    arco(db, C, C, R - GROSSO / 2, ALTA_FIM - VARRE * ra, ALTA_FIM, rgb(ALTA, 0x90), GROSSO + 16)
    degrade(dn, C, C, R - GROSSO / 2, BAIXA_INI, BAIXA_INI + VARRE * rb, BAIXA_ESCURO, BAIXA, GROSSO)
    degrade(dn, C, C, R - GROSSO / 2, ALTA_FIM, ALTA_FIM - VARRE * ra, ALTA_ESCURO, ALTA, GROSSO)
    arco(dn, C, C, R - GROSSO / 2, BAIXA_INI + VARRE * rb - 0.1, BAIXA_INI + VARRE * rb, rgb(BAIXA), GROSSO)
    arco(dn, C, C, R - GROSSO / 2, ALTA_FIM - VARRE * ra, ALTA_FIM - VARRE * ra + 0.1, rgb(ALTA), GROSSO)

    # anéis SA/SR
    for q, cor, nivel in ((Q_SA, SA_COR, 5.4 / 20), (Q_SR, SR_COR, 5.3 / 20)):
        x, y, w, h = q
        cx, cy = x + w / 2, y + h / 2
        dn.ellipse([(cx - 35) * S, (cy - 35) * S, (cx + 35) * S, (cy + 35) * S], fill=(255, 255, 255, 10))
        arco(dn, cx, cy, 28, 0, 360, rgb(cor, 0x26), 6)
        arco(db, cx, cy, 28, 0, 360 * nivel, rgb(cor, 0x90), 14)
        arco(dn, cx, cy, 28, 0, 360 * nivel, rgb(cor), 6)

    # barra do vácuo (1.250 µ ≈ 77 %)
    x, y, w, h = Q_VACUO
    bx, by, bl = x + 25, y + 32, 100
    dn.rounded_rectangle([bx * S, by * S, (bx + bl) * S, (by + 6) * S], radius=3 * S, fill=rgb(VACUO, 0x26))
    fim = bx + 6 + (bl - 6) * 0.766
    for i in range(int((fim - bx) * S)):
        t = i / ((fim - bx) * S)
        cor = tuple(int(rgb(VACUO_ESCURO)[j] * (1 - t) + rgb(VACUO)[j] * t) for j in range(3)) + (255,)
        dn.line([bx * S + i, by * S + 3, bx * S + i, (by + 6) * S - 3], fill=cor, width=1)
    dn.rounded_rectangle([bx * S, by * S, fim * S, (by + 6) * S], radius=3 * S, outline=None)
    db.rounded_rectangle([bx * S, (by - 2) * S, fim * S, (by + 8) * S], radius=5 * S, fill=rgb(VACUO, 0x70))

    # gráfico (mesmas curvas de exemplo do app)
    gx, gy, gw, gh = Q_GRAFICO
    for i in range(3):
        yy = gy + gh * (0.1 + 0.4 * i)
        for xx in range(gx, gx + gw, 6):
            dn.line([xx * S, yy * S, (xx + 2) * S, yy * S], fill=rgb("#94A9B0", 0x33), width=S)
    for i in range(1, 5):
        xx = gx + gw * i / 5
        for yy in range(gy, gy + gh, 6):
            dn.line([xx * S, yy * S, xx * S, (yy + 2) * S], fill=rgb("#94A9B0", 0x33), width=S)

    def curva(valores, topo, chao_rel, cor, folga):
        lo, hi = min(valores), max(valores)
        if hi - lo < folga:
            m = (hi + lo) / 2; lo, hi = m - folga / 2, m + folga / 2
        pts = [((gx + gw * i / (len(valores) - 1)) * S, (gy + gh * (chao_rel - (v - lo) / (hi - lo) * (chao_rel - topo))) * S)
               for i, v in enumerate(valores)]
        chao = (gy + gh * (chao_rel + 0.04)) * S
        area = Image.new("RGBA", (W, W)); da = ImageDraw.Draw(area)
        da.polygon(pts + [(pts[-1][0], chao), (pts[0][0], chao)], fill=rgb(cor, 0x40))
        mascara = Image.new("L", (W, W), 0); dm = ImageDraw.Draw(mascara)
        y0 = min(p[1] for p in pts)
        for yy in range(int(y0), int(chao)):
            dm.line([0, yy, W, yy], fill=int(255 * (1 - (yy - y0) / max(1, chao - y0))))
        area.putalpha(Image.composite(area.getchannel("A"), Image.new("L", (W, W), 0), mascara))
        nitido.alpha_composite(area)
        db.line(pts, fill=rgb(cor, 0x80), width=6 * S, joint="curve")
        dn.line(pts, fill=rgb(cor), width=2 * S, joint="curve")
        px, py = pts[-1]
        db.ellipse([px - 7 * S, py - 7 * S, px + 7 * S, py + 7 * S], fill=rgb(cor, 0xA0))
        dn.ellipse([px - 3.5 * S, py - 3.5 * S, px + 3.5 * S, py + 3.5 * S], fill=rgb(cor))

    n = 121
    curva([330 + 9 * math.sin(i / 13) + i * 0.05 for i in range(n)], 0.08, 0.46, ALTA, 10)
    curva([118 + 4 * math.sin(i / 9) + i * 0.02 for i in range(n)], 0.56, 0.94, BAIXA, 6)

    # textos
    textos = Image.new("RGBA", (W, W)); dt = ImageDraw.Draw(textos)
    brilho_txt = Image.new("RGBA", (W, W)); dbt = ImageDraw.Draw(brilho_txt)

    def escrever(caixa, s, fonte, cor, brilho_cor=None, espaco=0):
        x, y, w, h = [v * S for v in caixa]
        if espaco:
            s = (" " * 0).join(s)
        l, t, r, b = dt.textbbox((0, 0), s, font=fonte)
        largura = (r - l) + espaco * S * (len(s) - 1)
        px = x + (w - largura) / 2 - l
        py = y + (h - (b - t)) / 2 - t
        for ch in s:
            if brilho_cor:
                dbt.text((px, py), ch, font=fonte, fill=brilho_cor)
            dt.text((px, py), ch, font=fonte, fill=cor)
            px += dt.textlength(ch, font=fonte) + espaco * S

    mono, grot = "jetbrains_mono_medium.ttf", "space_grotesk_medium.ttf"
    escrever(HORA, "10:08", f(grot, 28), rgb(APAGADO))
    escrever(Q_FLUIDO, "R410A", f(grot, 15), rgb(BAIXA), espaco=3)
    for baixa, cor, valor in ((True, BAIXA, "119"), (False, ALTA, "336")):
        qx = 0 if baixa else 225
        nx = qx + (NUM_X if baixa else 225 - NUM_X - NUM_L)
        escrever((nx, 104, NUM_L, 24), "BAIXA" if baixa else "ALTA", f(grot, 18), rgb(cor), espaco=2.7)
        escrever((nx, 126, NUM_L, 64), valor, f(grot, 60), rgb(TEXTO), brilho_cor=rgb(cor, 0xC0))
        escrever((nx, 188, NUM_L, 20), "psi", f(grot, 15), rgb(APAGADO))
    for q, cor, titulo, valor in ((Q_SA, SA_COR, "SA", "5,4"), (Q_SR, SR_COR, "SR", "5,3")):
        x, y, w, h = q
        escrever((x, y + 15, w, 16), titulo, f(grot, 12), rgb(cor), espaco=1.2)
        escrever((x, y + 30, w, 28), valor, f(grot, 22), rgb(TEXTO))
    x, y, w, h = Q_VACUO
    escrever((x, y, w, 30), "1.250 µ", f(grot, 26), rgb(TEXTO), brilho_cor=rgb(VACUO, 0xC0))

    base.alpha_composite(brilho.filter(ImageFilter.GaussianBlur(6 * S)))
    base.alpha_composite(nitido)
    base.alpha_composite(brilho_txt.filter(ImageFilter.GaussianBlur(5 * S)))
    base.alpha_composite(textos)
    mascara = Image.new("L", (W, W), 0)
    ImageDraw.Draw(mascara).ellipse([0, 0, W, W], fill=255)
    final = Image.new("RGB", (W, W), "black")
    final.paste(base.convert("RGB"), (0, 0), mascara)
    saida = AQUI / "src/main/res/drawable-nodpi/preview.png"
    final.resize((450, 450), Image.LANCZOS).save(saida, optimize=True)
    return saida


if __name__ == "__main__":
    (AQUI / "src/main/res/raw/watchface.xml").write_text(watchface(), encoding="utf-8")
    print(previa())
