"""Coleção de mostradores do relógio (Watch Face Format 2), um APK para cada.

Cada mostrador é desenhado uma vez só, e daqui saem:
  * src/<nome>/res/raw/watchface.xml            o mostrador de verdade (camadas que mexem);
  * gerado/<nome>/*.svg + gerado/renders.json    o fundo parado, os ponteiros e a prévia, que o
    render.cjs transforma em PNG (src/<nome>/res/drawable-nodpi/).
Tudo que não muda (aro, números, grade, rótulos) vai na imagem do fundo; o que muda (agulhas,
arcos, números das leituras, hora digital, data, ponteiros) vai no XML. As leituras são
complicações do app do relógio (FonteBaixa, FonteAlta...).

Rodar:  python3 relogio/mostrador/colecao.py && node relogio/mostrador/render.cjs [pasta-da-folha]
O watchface.xml de cada um é conferido no GitHub pelo validador oficial do Google.
Desenhos próprios: nenhum nome ou logo de marca de relógio.
"""
import json
import math
from pathlib import Path
from xml.sax.saxutils import escape

AQUI = Path(__file__).parent
GERADO = AQUI / "gerado"
APP = "app.refrigeracao.campo/app.refrigeracao.campo.relogio.complicacoes."
SGF, JBF = "space_grotesk_medium", "jetbrains_mono_medium"   # res/font do mostrador
RAZAO = ("(([COMPLICATION.RANGED_VALUE_VALUE] - [COMPLICATION.RANGED_VALUE_MIN]) / "
         "([COMPLICATION.RANGED_VALUE_MAX] - [COMPLICATION.RANGED_VALUE_MIN]))")
SOME = '<Variant mode="AMBIENT" target="alpha" value="0" />'
HORA_PREVIA = (10, 10, 31)


# ---------------------------------------------------------------- utilidades
def pt(r, a, cx=225.0, cy=225.0):
    """Ponto no raio r, ângulo a em graus a partir das 12 h no sentido horário."""
    t = math.radians(a)
    return cx + r * math.sin(t), cy - r * math.cos(t)


def arco_d(r, a0, a1, cx=225.0, cy=225.0):
    x0, y0 = pt(r, a0, cx, cy)
    x1, y1 = pt(r, a1, cx, cy)
    grande = 1 if (a1 - a0) % 360 > 180 else 0
    return f"M{x0:.2f} {y0:.2f} A{r} {r} 0 {grande} 1 {x1:.2f} {y1:.2f}"


def alfa(cor, a):
    return f"#{a:02X}{cor[1:]}"


def t_svg(x, y, s, tam, cor, fam="SG", peso=500, ancora="middle", esp=0, op=1, extra=""):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{fam}" font-size="{tam}" font-weight="{peso}" '
            f'fill="{cor}" text-anchor="{ancora}" letter-spacing="{esp}" opacity="{op}" {extra}>{s}</text>')


_curvas = [0, "c"]


def curvo(cx, cy, r, s, tam, cor, esp=1.0, baixo=False, fam="SG", peso=600):
    """Texto em arco (em cima, lendo da esquerda para a direita; ou embaixo)."""
    _curvas[0] += 1
    i = f"{_curvas[1]}{_curvas[0]}"
    if baixo:
        x0, y0 = pt(r, 250, cx, cy)
        x1, y1 = pt(r, 110, cx, cy)
        d = f"M{x0:.2f} {y0:.2f} A{r} {r} 0 0 0 {x1:.2f} {y1:.2f}"
    else:
        d = arco_d(r, -110, 110, cx, cy)
    return (f'<path id="{i}" d="{d}" fill="none"/>'
            f'<text font-family="{fam}" font-size="{tam}" font-weight="{peso}" fill="{cor}" letter-spacing="{esp}">'
            f'<textPath href="#{i}" startOffset="50%" text-anchor="middle">{s}</textPath></text>')


def numeros_aro(r, itens, tam, cor, fam="SG", peso=500, esp=0):
    """Números em volta, girados como num aro de relógio (os de baixo ficam de pé)."""
    out = []
    for a, s in itens:
        x, y = pt(r, a)
        rot = a if (a <= 90 or a >= 270) else a - 180
        out.append(f'<g transform="translate({x:.2f} {y:.2f}) rotate({rot:.2f})">'
                   f'{t_svg(0, tam * 0.36, s, tam, cor, fam, peso, esp=esp)}</g>')
    return "".join(out)


def tracos(r, n, comp, cor, esp, pular=(), op=1.0, cap="butt"):
    out = []
    for i in range(n):
        if i in pular:
            continue
        a = i * 360 / n
        x0, y0 = pt(r, a)
        x1, y1 = pt(r - comp, a)
        out.append(f'<line x1="{x0:.2f}" y1="{y0:.2f}" x2="{x1:.2f}" y2="{y1:.2f}" stroke="{cor}" '
                   f'stroke-width="{esp}" opacity="{op}" stroke-linecap="{cap}"/>')
    return "".join(out)


def escala_sub(cx, cy, r, a0, varre, n, comp_maior, comp_menor, cor, esp=1.0, cada=5, op_menor=.6):
    out = []
    for i in range(n + 1):
        a = a0 + varre * i / n
        maior = i % cada == 0
        x0, y0 = pt(r, a, cx, cy)
        x1, y1 = pt(r - (comp_maior if maior else comp_menor), a, cx, cy)
        out.append(f'<line x1="{x0:.2f}" y1="{y0:.2f}" x2="{x1:.2f}" y2="{y1:.2f}" stroke="{cor}" '
                   f'stroke-width="{esp * (1.5 if maior else 1)}" opacity="{1 if maior else op_menor}"/>')
    return "".join(out)


def indice(a, r0, r1, larg, fill="url(#aco)", borda="#2A2E33", lume=None):
    """Índice aplicado (barra de metal) apontando para o centro."""
    x, y = pt((r0 + r1) / 2, a)
    h = r1 - r0
    s = (f'<g transform="translate({x:.2f} {y:.2f}) rotate({a:.2f})">'
         f'<rect x="{-larg / 2}" y="{-h / 2}" width="{larg}" height="{h}" rx="1.2" fill="{fill}" stroke="{borda}" stroke-width=".8"/>')
    if lume:
        s += f'<rect x="{-larg / 2 + larg * .28:.2f}" y="{-h / 2 + 2}" width="{larg * .44:.2f}" height="{h - 4}" rx=".8" fill="{lume}"/>'
    return s + "</g>"


def floco(cx, cy, r, cor, esp=1.6):
    """Floco de neve (emblema do app)."""
    out = []
    for i in range(6):
        a = i * 60
        x, y = pt(r, a, cx, cy)
        out.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.2f}" y2="{y:.2f}"/>')
        for f in (.55,):
            bx, by = pt(r * f, a, cx, cy)
            for d in (-40, 40):
                ex, ey = pt(r * .32, a + d, bx, by)
                out.append(f'<line x1="{bx:.2f}" y1="{by:.2f}" x2="{ex:.2f}" y2="{ey:.2f}"/>')
    return f'<g stroke="{cor}" stroke-width="{esp}" stroke-linecap="round">{"".join(out)}</g>'


def cabeca(defs, tam=450):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{tam}" height="{tam}" viewBox="0 0 450 450">'
            f'<defs>{DEFS_COMUNS}{defs}<clipPath id="redondo"><circle cx="225" cy="225" r="225"/></clipPath></defs>'
            f'<g clip-path="url(#redondo)">')


RODAPE = "</g></svg>"

DEFS_COMUNS = """
<linearGradient id="aco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7E858C"/><stop offset=".45" stop-color="#F4F6F8"/><stop offset=".55" stop-color="#C9CED3"/><stop offset="1" stop-color="#6B7279"/></linearGradient>
<linearGradient id="ouro" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A6424"/><stop offset=".45" stop-color="#F7E3A6"/><stop offset=".55" stop-color="#D9B567"/><stop offset="1" stop-color="#7C5A1E"/></linearGradient>
<linearGradient id="vidro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".10"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<filter id="sombra" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="sombra_forte" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.2" flood-color="#000" flood-opacity=".5"/></filter>
"""


# ---------------------------------------------------------------- formas (SVG e WFF juntos)
class Linha:
    def __init__(self, x1, y1, x2, y2, cor, esp, cap="ROUND"):
        self.a = (x1, y1, x2, y2, cor, esp, cap)

    def svg(self):
        x1, y1, x2, y2, cor, esp, cap = self.a
        return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{cor}" stroke-width="{esp}" '
                f'stroke-linecap="{cap.lower()}"/>')

    def xml(self):
        x1, y1, x2, y2, cor, esp, cap = self.a
        return (f'<Line startX="{x1:.1f}" startY="{y1:.1f}" endX="{x2:.1f}" endY="{y2:.1f}">'
                f'<Stroke color="{cor}" thickness="{esp}" cap="{cap}" /></Line>')


class Circulo:
    def __init__(self, cx, cy, r, cor=None, borda=None, esp=1.0):
        self.a = (cx, cy, r, cor, borda, esp)

    def svg(self):
        cx, cy, r, cor, borda, esp = self.a
        b = f' stroke="{borda}" stroke-width="{esp}"' if borda else ""
        return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="{cor or "none"}"{b}/>'

    def xml(self):
        cx, cy, r, cor, borda, esp = self.a
        dentro = (f'<Fill color="{cor}" />' if cor else "") + (f'<Stroke color="{borda}" thickness="{esp}" />' if borda else "")
        return f'<Ellipse x="{cx - r:.1f}" y="{cy - r:.1f}" width="{2 * r:.1f}" height="{2 * r:.1f}">{dentro}</Ellipse>'


# ---------------------------------------------------------------- camadas que mexem
class Texto:
    """Texto da complicação (ou outra expressão) numa caixa; centralizado na vertical."""

    def __init__(self, x, y, w, h, tam, cor, amostra, antes="", depois="", fam="SG", esp=0.0,
                 alinhar="CENTER", expr="[COMPLICATION.TEXT]", some=False, unidade=None):
        self.__dict__.update(locals())

    def svg(self, ox=0, oy=0):
        anc = {"CENTER": "middle", "START": "start", "END": "end"}[self.alinhar]
        x = ox + self.x + {"CENTER": self.w / 2, "START": 0, "END": self.w}[self.alinhar]
        y = oy + self.y + self.h / 2 + self.tam * 0.36
        fam = "JB" if self.fam == "JB" else "SG"
        s = escape(f"{self.antes}{self.amostra}{self.depois}")
        if self.unidade:
            u, ut, uc = self.unidade
            s += f'<tspan font-size="{ut}" fill="{uc}">{escape(u)}</tspan>'
        return t_svg(x, y, s, self.tam, self.cor, fam, ancora=anc, esp=self.esp * self.tam)

    def xml(self, w=None, h=None):
        fam = JBF if self.fam == "JB" else SGF
        esp = f' letterSpacing="{self.esp}"' if self.esp else ""
        molde = (f'<Template>{escape(self.antes)}%s{escape(self.depois)}<Parameter expression="{self.expr}" /></Template>')
        fontes = f'<Font family="{fam}" size="{self.tam}" color="{self.cor}"{esp}>{molde}</Font>'
        if self.unidade:
            u, ut, uc = self.unidade
            fontes += f'<Font family="{fam}" size="{ut}" color="{uc}">{escape(u)}</Font>'
        return (f'<PartText x="{self.x}" y="{self.y}" width="{self.w}" height="{self.h}">{SOME if self.some else ""}'
                f'<Text align="{self.alinhar}" maxLines="1">{fontes}</Text></PartText>')


class Arco:
    """Arco que enche conforme a leitura (de a0, varrendo `varre` graus no sentido horário)."""

    def __init__(self, cx, cy, r, a0, varre, esp, cor, frac, some=True):
        self.__dict__.update(locals())

    def svg(self, ox=0, oy=0):
        a1 = self.a0 + self.varre * self.frac
        return (f'<path d="{arco_d(self.r, self.a0, a1, ox + self.cx, oy + self.cy)}" fill="none" stroke="{self.cor}" '
                f'stroke-width="{self.esp}" stroke-linecap="round"/>')

    def xml(self, w, h):
        return (f'<PartDraw x="0" y="0" width="{w}" height="{h}">{SOME if self.some else ""}'
                f'<Arc centerX="{self.cx}" centerY="{self.cy}" width="{2 * self.r}" height="{2 * self.r}" '
                f'startAngle="{self.a0}" endAngle="{self.a0}">'
                f'<Transform target="endAngle" value="{self.a0} + {self.varre} * {RAZAO}" />'
                f'<Stroke color="{self.cor}" thickness="{self.esp}" cap="ROUND" /></Arc></PartDraw>')


class Girando:
    """Desenho que gira em volta de (cx, cy) conforme a leitura: agulha ou bolinha na ponta do arco.
    As formas são dadas numa caixa de 2R × 2R com o centro em (R, R), apontando para as 12 h."""

    def __init__(self, cx, cy, R, a0, varre, frac, formas, some=False):
        self.__dict__.update(locals())

    def svg(self, ox=0, oy=0):
        ang = self.a0 + self.varre * self.frac
        x, y = ox + self.cx - self.R, oy + self.cy - self.R
        return (f'<g transform="translate({x:.2f} {y:.2f}) rotate({ang:.2f} {self.R} {self.R})">'
                f'{"".join(f.svg() for f in self.formas)}</g>')

    def xml(self, w=None, h=None):
        R = self.R
        return (f'<PartDraw x="{self.cx - R}" y="{self.cy - R}" width="{2 * R}" height="{2 * R}" '
                f'pivotX="0.5" pivotY="0.5" angle="{self.a0}">{SOME if self.some else ""}'
                f'<Transform target="angle" value="{self.a0} + {self.varre} * {RAZAO}" />'
                f'{"".join(f.xml() for f in self.formas)}</PartDraw>')


def agulha(R, comp, cauda, cor, esp=2.2, cubo=4.0, cor_cubo="#111"):
    return [Linha(R, R + cauda, R, R - comp, cor, esp), Circulo(R, R, cubo, cor), Circulo(R, R, cubo * .45, cor_cubo)]


def bolinha(R, r_arco, cor, borda="#FFFFFF", raio=4.5):
    return [Circulo(R, R - r_arco, raio, "#000000", borda, 2.2), Circulo(R, R - r_arco, raio - 2.4, cor)]


class Slot:
    def __init__(self, sid, nome, provedor, tipo, x, y, w, h, camadas, vazio="--"):
        self.__dict__.update(locals())

    def svg(self):
        return "".join(c.svg(self.x, self.y) for c in self.camadas)

    def xml(self):
        w, h = self.w, self.h
        dentro = "".join(c.xml(w, h) for c in self.camadas)
        vazia = (f'<Complication type="EMPTY"><PartText x="0" y="0" width="{w}" height="{h}"><Text align="CENTER" maxLines="1">'
                 f'<Font family="{SGF}" size="12" color="#88989E">{self.vazio}</Font></Text></PartText></Complication>')
        return f"""
        <!-- {self.nome} -->
        <ComplicationSlot slotId="{self.sid}" name="{self.nome}" x="{self.x}" y="{self.y}" width="{w}" height="{h}" supportedTypes="{self.tipo} EMPTY">
            <DefaultProviderPolicy defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY"
                primaryProvider="{APP}{self.provedor}" primaryProviderType="{self.tipo}" />
            <BoundingBox x="0" y="0" width="{w}" height="{h}" />
            <Complication type="{self.tipo}">{dentro}</Complication>{vazia}
        </ComplicationSlot>"""


class HoraDigital:
    def __init__(self, x, y, w, h, tam, cor, fam="SG", amostra="10:10", some=False):
        self.__dict__.update(locals())

    def svg(self):
        return t_svg(self.x + self.w / 2, self.y + self.h / 2 + self.tam * .36, self.amostra, self.tam, self.cor,
                     "JB" if self.fam == "JB" else "SG")

    def xml(self):
        fam = JBF if self.fam == "JB" else SGF
        return (f'<DigitalClock x="{self.x}" y="{self.y}" width="{self.w}" height="{self.h}">{SOME if self.some else ""}'
                f'<TimeText format="hh:mm" hourFormat="SYNC_TO_DEVICE" align="CENTER" x="0" y="0" width="{self.w}" height="{self.h}">'
                f'<Font family="{fam}" size="{self.tam}" color="{self.cor}" /></TimeText></DigitalClock>')


class Data:
    def __init__(self, x, y, w, h, tam, cor, amostra="9", fam="SG"):
        self.__dict__.update(locals())

    def svg(self):
        return t_svg(self.x + self.w / 2, self.y + self.h / 2 + self.tam * .36, self.amostra, self.tam, self.cor,
                     "JB" if self.fam == "JB" else "SG")

    def xml(self):
        fam = JBF if self.fam == "JB" else SGF
        return (f'<PartText x="{self.x}" y="{self.y}" width="{self.w}" height="{self.h}">{SOME}'
                f'<Text align="CENTER" maxLines="1"><Font family="{fam}" size="{self.tam}" color="{self.cor}">'
                f'<Template>%s<Parameter expression="[DAY]" /></Template></Font></Text></PartText>')


class Fixo:
    """Formas paradas desenhadas por cima dos ponteiros (o pino do centro)."""

    def __init__(self, formas, some=False):
        self.formas, self.some = formas, some

    def svg(self):
        return "".join(f.svg() for f in self.formas)

    def xml(self):
        return (f'<PartDraw x="0" y="0" width="450" height="450">{SOME if self.some else ""}'
                f'{"".join(f.xml() for f in self.formas)}</PartDraw>')


class Ponteiro:
    """Ponteiro em imagem (PNG gerado do SVG), apontando para as 12 h; gira em (px, py)."""

    def __init__(self, recurso, w, h, py, desenho, defs=""):
        self.__dict__.update(locals())

    @property
    def x(self):
        return round(225 - self.w / 2)

    @property
    def y(self):
        return round(225 - self.py)

    def arquivo_svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}">'
                f'<defs>{DEFS_COMUNS}{self.defs}</defs>{self.desenho}</svg>')

    def svg_girado(self, ang):
        return (f'<g transform="translate({self.x} {self.y}) rotate({ang:.2f} {self.w / 2} {self.py})">'
                f'<defs>{self.defs}</defs>{self.desenho}</g>')

    def atributos(self):
        return (f'resource="{self.recurso}" x="{self.x}" y="{self.y}" width="{self.w}" height="{self.h}" '
                f'pivotX="0.5" pivotY="{self.py / self.h:.4f}"')


class Relogio:
    def __init__(self, hora, minuto, segundo, varrer=10):
        self.hora, self.minuto, self.segundo, self.varrer = hora, minuto, segundo, varrer

    def svg(self):
        h, m, s = HORA_PREVIA
        return (self.hora.svg_girado((h % 12 + m / 60) * 30) + self.minuto.svg_girado((m + s / 60) * 6)
                + self.segundo.svg_girado(s * 6))

    def xml(self):
        mov = f'<Sweep frequency="{self.varrer}" />' if self.varrer else '<Tick duration="0.15" strength="0.6" />'
        return (f'<AnalogClock x="0" y="0" width="450" height="450">'
                f'<HourHand {self.hora.atributos()} />'
                f'<MinuteHand {self.minuto.atributos()} />'
                f'<SecondHand {self.segundo.atributos()}>{SOME}{mov}</SecondHand></AnalogClock>')

    def ponteiros(self):
        return [self.hora, self.minuto, self.segundo]


class Mostrador:
    def __init__(self, chave, nome, descricao, defs, fundo, camadas, relogio=None, tipo_relogio="ANALOG"):
        self.__dict__.update(locals())

    def svg_fundo(self):
        return cabeca(self.defs) + self.fundo + RODAPE

    def svg_previa(self):
        corpo = "".join(c.svg() for c in self.camadas)
        if self.relogio:
            # ponteiros vão antes do pino do centro (último Fixo)
            fixos = [c for c in self.camadas if isinstance(c, Fixo)]
            resto = [c for c in self.camadas if not isinstance(c, Fixo)]
            corpo = "".join(c.svg() for c in resto) + self.relogio.svg() + "".join(c.svg() for c in fixos)
        return cabeca(self.defs) + self.fundo + corpo + RODAPE

    def xml(self):
        fixos = [c for c in self.camadas if isinstance(c, Fixo)]
        resto = [c for c in self.camadas if not isinstance(c, Fixo)]
        corpo = "\n".join(c.xml() for c in resto)
        if self.relogio:
            corpo += "\n        " + self.relogio.xml()
        corpo += "\n".join(c.xml() for c in fixos)
        h, m, s = HORA_PREVIA
        return f"""<?xml version="1.0" encoding="utf-8"?>
<!--
  Mostrador "{self.nome}" (Watch Face Format 2). GERADO por relogio/mostrador/colecao.py: mude lá.
  {self.descricao}
  O fundo (aro, números, rótulos) é a imagem fundo.png; aqui ficam só as camadas que mexem.
  No modo sempre ligado some o fundo e o ponteiro dos segundos; ficam as horas e as leituras.
-->
<WatchFace width="450" height="450">
    <Metadata key="CLOCK_TYPE" value="{self.tipo_relogio}" />
    <Metadata key="PREVIEW_TIME" value="{h:02d}:{m:02d}:{s:02d}" />
    <Scene backgroundColor="#FF000000">
        <PartImage x="0" y="0" width="450" height="450">{SOME}<Image resource="fundo" /></PartImage>
{corpo}
    </Scene>
</WatchFace>
"""


# ================================================================ mostradores
# Cores das leituras (iguais ao manifold: baixa azul, alta vermelha)
AZUL, VERMELHO, AMBAR, LILAS, VERDE = "#1E9BFF", "#FF3B3B", "#FFB020", "#B58CFF", "#46DA89"

LP = ("FonteBaixa", 0, 250)
HP = ("FonteAlta", 0, 600)
AMOSTRA = {"FonteBaixa": ("118", 118 / 250), "FonteAlta": ("336", 336 / 600), "FonteSa": ("5,4", 5.4 / 20),
           "FonteSr": ("5,3", 5.3 / 20), "FonteEv": ("4,1", 44.1 / 80), "FonteCo": ("43,3", 43.3 / 80),
           "FonteVacuo": ("1.250", .766), "FonteFluido": ("R410A", 0)}


def sub_agulha(sid, nome, prov, cx, cy, r, cor_agulha, cor_num, tam_num=13, num_y=None, varre=270, a0=-135, some_num=False):
    """Sub-mostrador com agulha (a escala fica no fundo) e o número pequeno embaixo."""
    amostra, frac = AMOSTRA[prov]
    R = r
    caixa = 2 * R
    ny = (num_y if num_y is not None else R + r * .42)
    return Slot(sid, nome, prov, "RANGED_VALUE", round(cx - R), round(cy - R), caixa, caixa, [
        Texto(0, round(ny - 9), caixa, 18, tam_num, cor_num, amostra, some=some_num),
        Girando(R, R, R, a0, varre, frac, agulha(R, r * .82, r * .2, cor_agulha, 2.0, 3.6)),
    ])


# ---------------------------------------------------------------- 1) Gelo: azul-gelo, ouro e aro preto
def gelo():
    defs = """
<radialGradient id="g_dial" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#E4F4F8"/><stop offset=".6" stop-color="#B9DDE7"/><stop offset="1" stop-color="#86BBCB"/></radialGradient>
<radialGradient id="g_sub" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#2A2B2D"/><stop offset="1" stop-color="#0C0C0D"/></radialGradient>
<radialGradient id="g_aro" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#26272A"/><stop offset="1" stop-color="#050506"/></radialGradient>
<linearGradient id="g_anel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E2A2"/><stop offset=".5" stop-color="#B8893A"/><stop offset="1" stop-color="#F1D58C"/></linearGradient>
"""
    OURO, OURO_T = "#D8B56A", "#E9CF8D"
    f = []
    f.append('<rect width="450" height="450" fill="#000"/>')
    # aro preto com a escala de pressão gravada em ouro
    f.append('<circle cx="225" cy="225" r="225" fill="url(#g_aro)"/>')
    escala = [(i * 360 / 18, str(v)) for i, v in enumerate((0, 25, 50, 75, 100, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650))]
    escala = [(a, s) for a, s in escala if 30 < a < 330]
    f.append(numeros_aro(205, escala, 13.5, OURO_T, peso=600))
    f.append(curvo(225, 225, 200, "PRESSÃO · PSI", 12, OURO_T, 2.4, peso=600))
    for i in range(72):
        a = i * 5
        if any(abs(((a - b + 180) % 360) - 180) < 9 for b, _ in escala) or -26 < ((a + 180) % 360) - 180 < 26:
            continue
        x0, y0 = pt(220, a); x1, y1 = pt(214, a)
        f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{OURO}" stroke-width="1" opacity=".7"/>')
    # anel de ouro entre o aro e o mostrador
    f.append('<circle cx="225" cy="225" r="186" fill="none" stroke="url(#g_anel)" stroke-width="6"/>')
    # mostrador azul-gelo com raios (sunburst)
    f.append('<circle cx="225" cy="225" r="183" fill="url(#g_dial)"/>')
    raios = "".join(f'<line x1="225" y1="225" x2="{pt(183, a / 2)[0]:.1f}" y2="{pt(183, a / 2)[1]:.1f}" stroke="#FFFFFF" stroke-width=".6" opacity="{.05 + .05 * (a % 3)}"/>' for a in range(0, 720, 3))
    f.append(f'<g>{raios}</g>')
    # trilho dos minutos
    f.append('<circle cx="225" cy="225" r="178" fill="none" stroke="#1B2A30" stroke-width=".7" opacity=".7"/>')
    f.append('<circle cx="225" cy="225" r="171" fill="none" stroke="#1B2A30" stroke-width=".7" opacity=".7"/>')
    f.append(tracos(178, 240, 4, "#1B2A30", .55, op=.6))
    f.append(tracos(178, 60, 7, "#1B2A30", 1.1, op=.85))
    # índices de ouro com luz (não nas 3, 6 e 9: sub-mostradores)
    for h in range(12):
        if h in (3, 6, 9):
            continue
        a = h * 30
        if h == 0:
            for d in (-3.2, 3.2):
                f.append(indice(a + d, 136, 166, 7, "url(#ouro)", "#6A4D18", "#F4F7F2"))
        else:
            f.append(indice(a, 140, 166, 7.5, "url(#ouro)", "#6A4D18", "#F4F7F2"))
    # textos (sem marca): emblema + nome do app
    f.append(floco(225, 104, 9, "#B8893A", 1.7))
    f.append(t_svg(225, 134, "REFRIGERAÇÃO", 13, "#17262C", peso=700, esp=1.6))
    f.append(t_svg(225, 148, "MANIFOLD · CRONÓGRAFO", 7.5, "#2A3B42", peso=600, esp=1.2))
    f.append(t_svg(225, 158, "PRESSÕES AO VIVO", 7.5, "#2A3B42", peso=600, esp=1.2))
    # sub-mostradores pretos com anel de ouro
    subs = ((140, 228, "PRESSÃO DE BAIXA", ("0", "125", "250")), (310, 228, "PRESSÃO DE ALTA", ("0", "300", "600")), (225, 312, "HORA", None))
    for cx, cy, rot, esc in subs:
        f.append(f'<circle cx="{cx}" cy="{cy}" r="50" fill="url(#g_sub)" stroke="url(#g_anel)" stroke-width="3" filter="url(#sombra)"/>')
        for k in range(1, 4):
            f.append(f'<circle cx="{cx}" cy="{cy}" r="{46 - k * 9}" fill="none" stroke="#FFFFFF" stroke-width=".5" opacity=".07"/>')
        if esc:
            f.append(escala_sub(cx, cy, 45, -135, 270, 20, 6, 3.5, "#EDEDED", .8, cada=5))
            for i, s in ((0, esc[0]), (2, esc[2])):
                x, y = pt(31, -135 + 135 * i, cx, cy)
                f.append(t_svg(x, y + 3, s, 7.5, "#D9D9D9", peso=500))
            f.append(curvo(cx, cy, 30, rot, 5.8, OURO_T, .6))
            f.append(t_svg(cx, cy + 18, "PSI", 7, OURO_T, peso=700, esp=1))
        else:
            f.append(t_svg(cx, cy - 15, rot, 8, OURO_T, peso=700, esp=1.6))
            f.append(escala_sub(cx, cy, 45, 0, 360, 60, 5, 2.5, "#EDEDED", .7, cada=5))
    f.append('<circle cx="225" cy="225" r="183" fill="url(#vidro)"/>')

    num_cor = "#F4F4F4"
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 90, 178, 100, 100, [
            Texto(20, 69, 60, 14, 10.5, num_cor, "118"),
            Girando(50, 50, 50, -135, 270, AMOSTRA["FonteBaixa"][1], agulha(50, 40, 9, "#F2D58F", 2.2, 3.8, "#6A4D18"))]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 260, 178, 100, 100, [
            Texto(20, 69, 60, 14, 10.5, num_cor, "336"),
            Girando(50, 50, 50, -135, 270, AMOSTRA["FonteAlta"][1], agulha(50, 40, 9, "#F2D58F", 2.2, 3.8, "#6A4D18"))]),
        HoraDigital(190, 300, 70, 26, 17, "#F4F4F4"),
        Slot(3, "Fluido", "FonteFluido", "SHORT_TEXT", 175, 162, 100, 14, [Texto(0, 0, 100, 14, 8, "#9A7531", "R410A", esp=.15)]),
        Fixo([Circulo(225, 225, 6.5, "#D8B56A", "#6A4D18", 1), Circulo(225, 225, 2.2, "#6A4D18")]),
    ]
    hora = Ponteiro("ponteiro_hora", 18, 128, 112, """
<path d="M9 2 L15 16 L14 104 L4 104 L3 16 Z" fill="url(#ouro)" stroke="#6A4D18" stroke-width=".8" filter="url(#sombra_forte)"/>
<path d="M9 9 L12 18 L11.4 96 L6.6 96 L6 18 Z" fill="#F4F7F2"/>
<circle cx="9" cy="112" r="8" fill="url(#ouro)" stroke="#6A4D18" stroke-width=".8"/>""")
    minuto = Ponteiro("ponteiro_minuto", 16, 186, 168, """
<path d="M8 2 L13 16 L12.4 158 L3.6 158 L3 16 Z" fill="url(#ouro)" stroke="#6A4D18" stroke-width=".8" filter="url(#sombra_forte)"/>
<path d="M8 9 L10.6 18 L10.2 150 L5.8 150 L5.4 18 Z" fill="#F4F7F2"/>
<circle cx="8" cy="168" r="7.5" fill="url(#ouro)" stroke="#6A4D18" stroke-width=".8"/>""")
    segundo = Ponteiro("ponteiro_segundo", 14, 232, 192, """
<g filter="url(#sombra)"><rect x="6" y="4" width="2" height="226" rx="1" fill="#E2C077"/>
<circle cx="7" cy="34" r="5" fill="#E2C077"/><circle cx="7" cy="34" r="3" fill="#F4F7F2"/>
<circle cx="7" cy="192" r="4.5" fill="#E2C077"/></g>""")
    return Mostrador("gelo", "Gelo e ouro", "Mostrador azul-gelo com aro preto e detalhes de ouro: baixa e alta em sub-mostradores de agulha e a hora digital embaixo.",
                     defs, "".join(f), camadas, Relogio(hora, minuto, segundo, 10))


# ---------------------------------------------------------------- 2) Aço: aro prateado e mostrador preto
def aco():
    defs = """
<radialGradient id="a_dial" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#23272B"/><stop offset="1" stop-color="#07090A"/></radialGradient>
<radialGradient id="a_sub" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#1D2125"/><stop offset="1" stop-color="#0A0C0E"/></radialGradient>
<linearGradient id="a_aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F5F6F7"/><stop offset=".35" stop-color="#B7BCC1"/><stop offset=".6" stop-color="#E9EBED"/><stop offset="1" stop-color="#8E959B"/></linearGradient>
"""
    f = ['<rect width="450" height="450" fill="#000"/>']
    f.append('<circle cx="225" cy="225" r="225" fill="url(#a_aro)"/>')
    f.append('<circle cx="225" cy="225" r="224" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity=".6"/>')
    nums = [(i * 30, str(v)) for i, v in enumerate((60, 65, 70, 80, 90, 100, 120, 150, 200, 250, 300, 400))]
    f.append(numeros_aro(206, [(a, s) for a, s in nums], 11.5, "#5E666D", peso=500))
    f.append(tracos(219, 120, 4, "#6E767D", .7, op=.8))
    f.append('<circle cx="225" cy="225" r="189" fill="none" stroke="#5B6168" stroke-width="2"/>')
    f.append('<circle cx="225" cy="225" r="188" fill="url(#a_dial)"/>')
    f.append(tracos(186, 300, 4, "#8A939B", .5, op=.6))
    f.append(tracos(186, 60, 8, "#C8CED3", 1, op=.9))
    for h in range(12):
        if h in (3, 6, 9):
            continue
        a = h * 30
        if h == 0:
            continue
        f.append(indice(a, 136, 172, 6.5, "url(#aco)", "#1A1D20"))
    # emblema quadrado no lugar do logo
    f.append('<rect x="214" y="58" width="22" height="22" rx="2" fill="#16191C" stroke="#9AA2A9" stroke-width="1.2"/>')
    f.append(floco(225, 69, 7, "#E9EDF0", 1.4))
    f.append(t_svg(225, 122, "REFRIGERAÇÃO", 14, "#F1F3F5", peso=600, esp=2.2))
    f.append(t_svg(225, 138, "MANIFOLD DIGITAL", 7.5, "#9AA2A9", peso=600, esp=2))
    subs = ((148, 232, "PRESSÃO DE BAIXA", ("0", "125", "250"), AZUL), (302, 232, "PRESSÃO DE ALTA", ("0", "300", "600"), "#D2543F"), (225, 314, "HORA", None, None))
    for cx, cy, rot, esc, cor in subs:
        f.append(f'<circle cx="{cx}" cy="{cy}" r="48" fill="url(#a_sub)" stroke="#3B4248" stroke-width="1.2"/>')
        for k in range(1, 6):
            f.append(f'<circle cx="{cx}" cy="{cy}" r="{48 - k * 7}" fill="none" stroke="#FFFFFF" stroke-width=".5" opacity=".06"/>')
        if esc:
            f.append(f'<path d="{arco_d(43, 60, 135, cx, cy)}" fill="none" stroke="{cor}" stroke-width="3" opacity=".9"/>')
            f.append(escala_sub(cx, cy, 44, -135, 270, 20, 6, 3, "#D5DADE", .8, cada=5))
            for i, s in ((0, esc[0]), (2, esc[2])):
                x, y = pt(31, -135 + 135 * i, cx, cy)
                f.append(t_svg(x, y + 3, s, 7.5, "#C5CBD0"))
            f.append(curvo(cx, cy, 30, rot, 5.6, "#C5CBD0", .5))
            f.append(t_svg(cx, cy + 19, "PSI", 7.5, "#E6EAED", peso=600, esp=1))
        else:
            f.append(t_svg(cx, cy - 15, rot, 8, "#C5CBD0", peso=600, esp=1.6))
    f.append('<circle cx="225" cy="225" r="188" fill="url(#vidro)"/>')
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 100, 184, 96, 96, [
            Texto(18, 68, 60, 14, 10.5, "#F1F3F5", "118"),
            Girando(48, 48, 48, -135, 270, AMOSTRA["FonteBaixa"][1], agulha(48, 38, 9, "#F1F3F5", 2, 3.6, "#2A2F34"))]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 254, 184, 96, 96, [
            Texto(18, 68, 60, 14, 10.5, "#F1F3F5", "336"),
            Girando(48, 48, 48, -135, 270, AMOSTRA["FonteAlta"][1], agulha(48, 38, 9, "#F1F3F5", 2, 3.6, "#2A2F34"))]),
        HoraDigital(190, 302, 70, 26, 17, "#F1F3F5"),
        Slot(3, "Fluido", "FonteFluido", "SHORT_TEXT", 175, 146, 100, 14, [Texto(0, 0, 100, 14, 8, "#7FB9E6", "R410A", esp=.15)]),
        Fixo([Circulo(225, 225, 6, "#D5DADE", "#2A2F34", 1), Circulo(225, 225, 2, "#2A2F34")]),
    ]
    hora = Ponteiro("ponteiro_hora", 16, 126, 110, """
<g filter="url(#sombra_forte)"><path d="M8 4 L13 14 L12 102 L4 102 L3 14 Z" fill="url(#aco)" stroke="#1A1D20" stroke-width=".7"/>
<rect x="6.6" y="18" width="2.8" height="76" fill="#1A1D20"/><circle cx="8" cy="110" r="7" fill="url(#aco)" stroke="#1A1D20" stroke-width=".7"/></g>""")
    minuto = Ponteiro("ponteiro_minuto", 14, 186, 168, """
<g filter="url(#sombra_forte)"><path d="M7 2 L12 14 L11 160 L3 160 L2 14 Z" fill="url(#aco)" stroke="#1A1D20" stroke-width=".7"/>
<rect x="5.8" y="18" width="2.4" height="134" fill="#1A1D20"/><circle cx="7" cy="168" r="6.5" fill="url(#aco)" stroke="#1A1D20" stroke-width=".7"/></g>""")
    segundo = Ponteiro("ponteiro_segundo", 12, 232, 192, """
<g filter="url(#sombra)"><rect x="5" y="4" width="2" height="226" rx="1" fill="#E6EAED"/>
<rect x="4" y="200" width="4" height="28" rx="2" fill="#E6EAED"/><circle cx="6" cy="192" r="4" fill="#E6EAED"/></g>""")
    return Mostrador("aco", "Aço", "Aro prateado e mostrador preto: baixa e alta em sub-mostradores de agulha e a hora digital embaixo.",
                     defs, "".join(f), camadas, Relogio(hora, minuto, segundo, 10))


# ---------------------------------------------------------------- 3) Corrida: preto e amarelo
def corrida():
    AM = "#FFD21A"
    defs = """
<radialGradient id="c_dial" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#1E1F21"/><stop offset="1" stop-color="#060607"/></radialGradient>
<radialGradient id="c_sub" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#18191B"/><stop offset="1" stop-color="#050506"/></radialGradient>
<radialGradient id="c_aro" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#2B2C2F"/><stop offset="1" stop-color="#08080A"/></radialGradient>
"""
    f = ['<rect width="450" height="450" fill="#000"/>', '<circle cx="225" cy="225" r="225" fill="url(#c_aro)"/>']
    nums = [(i * 360 / 16, str(v)) for i, v in enumerate((0, 400, 300, 240, 200, 170, 150, 135, 120, 110, 100, 90, 80, 75, 70, 65))]
    f.append(numeros_aro(206, [(a, s) for a, s in nums if a > 30 and a < 330], 13, "#EDEDED", peso=600))
    f.append(curvo(225, 225, 200, "REFRIGERAÇÃO", 14, AM, 3, peso=700))
    f.append('<path d="M219 4 L231 4 L225 14 Z" fill="' + AM + '"/>')
    f.append('<circle cx="225" cy="225" r="188" fill="none" stroke="#3A3B3E" stroke-width="2"/>')
    f.append('<circle cx="225" cy="225" r="187" fill="url(#c_dial)"/>')
    # textura de fibra
    linhas = "".join(f'<line x1="0" y1="{y}" x2="450" y2="{y - 450}" stroke="#FFFFFF" stroke-width=".6" opacity=".025"/>' for y in range(0, 900, 6))
    f.append(f'<g clip-path="url(#redondo)">{linhas}</g>')
    f.append(tracos(185, 300, 4, "#BDBDBD", .5, op=.55))
    f.append(tracos(185, 60, 9, AM, 1.3))
    for h in range(12):
        a = h * 30
        if h in (0, 3, 6, 9):
            continue
        f.append(indice(a, 140, 172, 7, AM, "#5E4E00"))
    f.append(indice(0, 176, 186, 10, AM, "#5E4E00"))
    # sub-mostradores
    f.append(f'<circle cx="225" cy="138" r="38" fill="url(#c_sub)" stroke="#3A3B3E" stroke-width="1.2"/>')
    f.append(escala_sub(225, 138, 35, -135, 270, 20, 6, 3, "#E6E6E6", .8, cada=5))
    for i, s in enumerate(("0", "10", "20")):
        x, y = pt(23, -135 + 135 * i, 225, 138)
        f.append(t_svg(x, y + 3, s, 7.5, "#E6E6E6"))
    f.append(t_svg(225, 168, "SA · K", 7, AM, peso=700, esp=1.2))
    for cx, cy, rot, esc, cor in ((140, 232, "PRESSÃO DE BAIXA", ("0", "125", "250"), AZUL), (310, 232, "PRESSÃO DE ALTA", ("0", "300", "600"), VERMELHO)):
        f.append(f'<circle cx="{cx}" cy="{cy}" r="48" fill="url(#c_sub)" stroke="#3A3B3E" stroke-width="1.2"/>')
        f.append(f'<path d="{arco_d(44, -135, 135, cx, cy)}" fill="none" stroke="{cor}" stroke-width="5" opacity=".25"/>')
        f.append(escala_sub(cx, cy, 40, -135, 270, 20, 6, 3, "#E6E6E6", .8, cada=5))
        for i, s in ((0, esc[0]), (2, esc[2])):
            x, y = pt(28, -135 + 135 * i, cx, cy)
            f.append(t_svg(x, y + 3, s, 7.5, "#E6E6E6"))
        f.append(curvo(cx, cy, 27, rot, 5.4, "#E6E6E6", .4))
        f.append(t_svg(cx, cy + 18, "PSI", 7.5, cor, peso=700, esp=1))
    # hora com anel verde e amarelo
    cx, cy = 225, 318
    f.append(f'<circle cx="{cx}" cy="{cy}" r="44" fill="url(#c_sub)" stroke="#3A3B3E" stroke-width="1.2"/>')
    for k in range(24):
        a0 = k * 15
        cor = "#14A44D" if k % 2 == 0 else AM
        f.append(f'<path d="{arco_d(39, a0, a0 + 15, cx, cy)}" fill="none" stroke="{cor}" stroke-width="6"/>')
    f.append(f'<circle cx="{cx}" cy="{cy}" r="35" fill="none" stroke="#1E5BD8" stroke-width="2"/>')
    f.append(t_svg(cx, cy - 13, "HORA", 8, "#E6E6E6", peso=700, esp=1.4))
    f.append('<circle cx="225" cy="225" r="187" fill="url(#vidro)"/>')
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 92, 184, 96, 96, [
            Arco(48, 48, 44, -135, 270, 5, AZUL, AMOSTRA["FonteBaixa"][1]),
            Texto(18, 69, 60, 14, 10.5, "#FFFFFF", "118"),
            Girando(48, 48, 48, -135, 270, AMOSTRA["FonteBaixa"][1], agulha(48, 36, 8, AM, 2, 3.6, "#111"))]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 262, 184, 96, 96, [
            Arco(48, 48, 44, -135, 270, 5, VERMELHO, AMOSTRA["FonteAlta"][1]),
            Texto(18, 69, 60, 14, 10.5, "#FFFFFF", "336"),
            Girando(48, 48, 48, -135, 270, AMOSTRA["FonteAlta"][1], agulha(48, 36, 8, AM, 2, 3.6, "#111"))]),
        Slot(3, "SA", "FonteSa", "RANGED_VALUE", 187, 100, 76, 76, [
            Girando(38, 38, 38, -135, 270, AMOSTRA["FonteSa"][1], agulha(38, 30, 7, AM, 2, 3.2, "#111"))]),
        HoraDigital(190, 308, 70, 24, 16, "#FFFFFF"),
        Fixo([Circulo(225, 225, 6.5, AM, "#5E4E00", 1), Circulo(225, 225, 2.2, "#111")]),
    ]
    hora = Ponteiro("ponteiro_hora", 18, 126, 110, """
<g filter="url(#sombra_forte)"><path d="M9 4 L15 16 L14 102 L4 102 L3 16 Z" fill="url(#aco)" stroke="#111" stroke-width=".8"/>
<path d="M9 8 L12.6 16 L12.4 40 L5.6 40 L5.4 16 Z" fill="#FFD21A"/><rect x="6" y="44" width="6" height="52" fill="#F2F2F2"/>
<circle cx="9" cy="110" r="7.5" fill="url(#aco)" stroke="#111" stroke-width=".8"/></g>""")
    minuto = Ponteiro("ponteiro_minuto", 16, 186, 168, """
<g filter="url(#sombra_forte)"><path d="M8 2 L13 14 L12.4 160 L3.6 160 L3 14 Z" fill="url(#aco)" stroke="#111" stroke-width=".8"/>
<path d="M8 6 L11 14 L10.8 46 L5.2 46 L5 14 Z" fill="#FFD21A"/><rect x="5.5" y="50" width="5" height="102" fill="#F2F2F2"/>
<circle cx="8" cy="168" r="7" fill="url(#aco)" stroke="#111" stroke-width=".8"/></g>""")
    segundo = Ponteiro("ponteiro_segundo", 12, 236, 194, """
<g filter="url(#sombra)"><rect x="5" y="4" width="2" height="228" rx="1" fill="#FFD21A"/>
<rect x="3.5" y="202" width="5" height="30" rx="2.5" fill="#FFD21A"/><circle cx="6" cy="194" r="4.5" fill="#FFD21A"/></g>""")
    return Mostrador("corrida", "Corrida", "Preto e amarelo de corrida: baixa (azul) e alta (vermelha) com agulha e arco, SA no alto e a hora num anel verde e amarelo.",
                     defs, "".join(f), camadas, Relogio(hora, minuto, segundo, 10))


# ---------------------------------------------------------------- 4) Cronógrafo claro com grade
def cronografo():
    defs = """
<radialGradient id="k_dial" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#E9EBEC"/><stop offset="1" stop-color="#BFC4C7"/></radialGradient>
<radialGradient id="k_aro" cx="50%" cy="25%" r="80%"><stop offset="0" stop-color="#2E3033"/><stop offset=".6" stop-color="#0B0C0D"/><stop offset="1" stop-color="#000"/></radialGradient>
<radialGradient id="k_sub" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#16181A"/><stop offset="1" stop-color="#000"/></radialGradient>
"""
    f = ['<rect width="450" height="450" fill="#000"/>', '<circle cx="225" cy="225" r="225" fill="url(#k_aro)"/>']
    f.append(numeros_aro(206, [(i * 30, str(i * 5)) for i in range(1, 12)], 17, "#D4D7DA", peso=500, esp=.5))
    for i in range(12):
        a = i * 30 + 15
        x0, y0 = pt(214, a); x1, y1 = pt(199, a)
        f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="#D4D7DA" stroke-width="2.2"/>')
    f.append('<path d="M216 12 L234 12 L225 26 Z" fill="none" stroke="#D4D7DA" stroke-width="1.8"/>')
    f.append('<circle cx="225" cy="225" r="190" fill="#050505"/>')
    f.append(tracos(189, 300, 5, "#C9CDD0", .6, op=.75))
    f.append(tracos(189, 60, 8, "#F0F2F3", 1.1))
    f.append('<circle cx="225" cy="225" r="176" fill="url(#k_dial)"/>')
    # grade fina com pontos
    grade = []
    for k in range(-6, 7):
        v = 225 + k * 30
        grade.append(f'<line x1="{v}" y1="40" x2="{v}" y2="410" stroke="#9AA1A6" stroke-width=".6" opacity=".55"/>')
        grade.append(f'<line x1="40" y1="{v}" x2="410" y2="{v}" stroke="#9AA1A6" stroke-width=".6" opacity=".55"/>')
        for j in range(-6, 7):
            grade.append(f'<rect x="{v - 1.4}" y="{225 + j * 30 - 1.4}" width="2.8" height="2.8" fill="#8E969B" opacity=".7"/>')
    f.append('<clipPath id="k_clip"><circle cx="225" cy="225" r="176"/></clipPath>')
    f.append(f'<g clip-path="url(#k_clip)">{"".join(grade)}</g>')
    for h in range(12):
        a = h * 30
        if h == 0:
            for d in (-2.6, 0, 2.6):
                f.append(indice(a + d, 150, 172, 5, "url(#aco)", "#2B2F33"))
        elif h != 6:
            f.append(indice(a, 150, 172, 8, "url(#aco)", "#2B2F33", "#1E2226"))
    f.append(t_svg(225, 122, "REFRIGERAÇÃO", 13, "#111315", peso=700, esp=2.6))
    f.append('<path d="M211 132 H239 V146 L225 154 L211 146 Z" fill="#111315"/>')
    f.append(floco(225, 142, 6.5, "#F1F3F4", 1.3))
    for cx, cy, rot, cor, rot2 in ((141, 225, "PRESSÃO DE BAIXA", AZUL, "BAIXA"), (309, 225, "PRESSÃO DE ALTA", VERMELHO, "ALTA")):
        f.append(f'<circle cx="{cx}" cy="{cy}" r="60" fill="#2A2D30" opacity=".35"/>')
        f.append(f'<circle cx="{cx}" cy="{cy}" r="58" fill="url(#k_sub)" stroke="#444A50" stroke-width="1.5"/>')
        f.append(f'<path d="{arco_d(50, -140, 140, cx, cy)}" fill="none" stroke="#2C3135" stroke-width="7" stroke-linecap="round"/>')
        f.append(curvo(cx, cy, 34, rot, 7.6, "#F1F3F4", .5, peso=600))
        f.append(t_svg(cx, cy + 21, "PSI", 10, cor, peso=700, esp=.6))
        f.append(t_svg(cx - 20, cy + 41, rot2, 6.8, cor, peso=700))
    # escala da alta no final do arco (como no seu desenho)
    for i in range(8):
        a = 112 + i * 4
        x0, y0 = pt(44, a, 309, 225); x1, y1 = pt(39, a, 309, 225)
        f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{VERMELHO}" stroke-width="1.2"/>')
    cx, cy = 225, 330
    f.append(f'<circle cx="{cx}" cy="{cy}" r="57" fill="#2A2D30" opacity=".35"/>')
    f.append(f'<circle cx="{cx}" cy="{cy}" r="55" fill="url(#k_sub)" stroke="#444A50" stroke-width="1.5"/>')
    f.append(f'<path d="{arco_d(47, -140, 140, cx, cy)}" fill="none" stroke="#2C3135" stroke-width="6" stroke-linecap="round"/>')
    f.append(t_svg(cx, cy - 22, "SA · K", 8, AMBAR, peso=700, esp=1.2))
    f.append('<rect x="300" y="300" width="28" height="28" rx="3" fill="#0B0C0D" stroke="#444A50"/>')
    f.append('<circle cx="225" cy="225" r="176" fill="url(#vidro)"/>')
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 83, 167, 116, 116, [
            Arco(58, 58, 50, -140, 280, 7, AZUL, AMOSTRA["FonteBaixa"][1], some=False),
            Girando(58, 58, 58, -140, 280, AMOSTRA["FonteBaixa"][1], bolinha(58, 50, AZUL), some=True),
            Texto(8, 42, 100, 32, 30, "#FFFFFF", "118")]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 251, 167, 116, 116, [
            Arco(58, 58, 50, -140, 280, 7, VERMELHO, AMOSTRA["FonteAlta"][1], some=False),
            Girando(58, 58, 58, -140, 280, AMOSTRA["FonteAlta"][1], bolinha(58, 50, VERMELHO), some=True),
            Texto(8, 42, 100, 32, 30, "#FFFFFF", "336")]),
        Slot(3, "SA", "FonteSa", "RANGED_VALUE", 170, 275, 110, 110, [
            Arco(55, 55, 47, -140, 280, 6, AMBAR, AMOSTRA["FonteSa"][1], some=False),
            Texto(5, 38, 100, 34, 32, "#FFFFFF", "5,4")]),
        Slot(4, "SR", "FonteSr", "SHORT_TEXT", 185, 352, 80, 14, [Texto(0, 0, 80, 14, 8.5, LILAS, "5,3", antes="SR ", depois=" K")]),
        Slot(5, "Fluido", "FonteFluido", "SHORT_TEXT", 106, 263, 70, 12, [Texto(0, 0, 70, 12, 7, "#C9CDD0", "R410A", depois=" / PSI")]),
        Data(300, 300, 28, 28, 15, "#FFFFFF"),
        Fixo([Circulo(225, 225, 6, "#E9EBEC", "#2B2F33", 1.2), Circulo(225, 225, 2, "#2B2F33")]),
    ]
    hora = Ponteiro("ponteiro_hora", 18, 120, 104, """
<g filter="url(#sombra_forte)"><path d="M9 2 L15 14 L14 98 L4 98 L3 14 Z" fill="url(#aco)" stroke="#2B2F33" stroke-width=".8"/>
<path d="M9 8 L12 16 L11.6 90 L6.4 90 L6 16 Z" fill="#F7F8F8"/><circle cx="9" cy="104" r="7" fill="url(#aco)" stroke="#2B2F33" stroke-width=".8"/></g>""")
    minuto = Ponteiro("ponteiro_minuto", 16, 184, 166, """
<g filter="url(#sombra_forte)"><path d="M8 2 L13 14 L12.4 160 L3.6 160 L3 14 Z" fill="url(#aco)" stroke="#2B2F33" stroke-width=".8"/>
<path d="M8 8 L10.6 16 L10.2 152 L5.8 152 L5.4 16 Z" fill="#F7F8F8"/><circle cx="8" cy="166" r="6.5" fill="url(#aco)" stroke="#2B2F33" stroke-width=".8"/></g>""")
    segundo = Ponteiro("ponteiro_segundo", 12, 236, 196, """
<g filter="url(#sombra)"><rect x="5.1" y="4" width="1.8" height="228" rx=".9" fill="#E9EBEC" stroke="#2B2F33" stroke-width=".4"/>
<rect x="3.5" y="204" width="5" height="28" rx="2.5" fill="#E9EBEC" stroke="#2B2F33" stroke-width=".4"/><circle cx="6" cy="196" r="4" fill="#E9EBEC"/></g>""")
    return Mostrador("cronografo", "Cronógrafo", "Mostrador claro com grade fina e aro preto: baixa (anel azul), alta (anel vermelho), SA e SR embaixo e a data.",
                     defs, "".join(f), camadas, Relogio(hora, minuto, segundo, 10))


# ---------------------------------------------------------------- 5) Manômetros (opção 2, digital)
def manometros():
    B, R_, T, M = "#00D0FC", "#FF7062", "#ECF3F5", "#88989E"
    LINE = "#3894A9B0"
    defs = """<radialGradient id="m_bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#0A1418"/><stop offset="1" stop-color="#000"/></radialGradient>"""
    f = ['<rect width="450" height="450" fill="url(#m_bg)"/>']
    for i in range(60):
        a = i * 6; maior = i % 5 == 0
        x0, y0 = pt(219, a); x1, y1 = pt(219 - (11 if maior else 5), a)
        cor = T if maior else (R_ if 0 < i < 30 else B)
        f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{cor}" stroke-width="{1.6 if maior else 1}" opacity="{.85 if maior else .45}" stroke-linecap="round"/>')
    f.append('<circle cx="156" cy="75" r="2.6" fill="#46DA89"/>')
    for cx, cor, rot, esc in ((140, B, "LP · BAIXA", ("0", "250")), (310, R_, "HP · ALTA", ("0", "600"))):
        cy = 168
        f.append(f'<path d="{arco_d(74, -135, 135, cx, cy)}" fill="none" stroke="#1E2A2E" stroke-width="7" stroke-linecap="round"/>')
        for i in range(28):
            a = -135 + 270 * i / 27; maior = i % 9 == 0
            x0, y0 = pt(65, a, cx, cy); x1, y1 = pt(59 if maior else 62, a, cx, cy)
            f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{T if maior else M}" stroke-width="{1.3 if maior else .8}" opacity="{.9 if maior else .5}"/>')
        for a, s in ((-135, esc[0]), (135, esc[1])):
            x, y = pt(50, a, cx, cy)
            f.append(t_svg(x, y + 3, s, 8, M, "JB"))
        f.append(t_svg(cx, cy - 14, rot, 11, cor, peso=600, esp=1.8))
        f.append(t_svg(cx, cy + 32, "psi", 10, M))
    rows = (("EV", "°C", B), ("CO", "°C", R_), ("SA", "K", "#FFBC36"), ("SR", "K", "#B58CFF"))
    for i, (k, u, cor) in enumerate(rows):
        cx = 162 if i % 2 == 0 else 288; y = 288 + (i // 2) * 34
        f.append(t_svg(cx - 50, y, k, 12, cor, peso=700, ancora="start", esp=1.2))
        f.append(f'<line x1="{cx - 50}" y1="{y + 10}" x2="{cx + 50}" y2="{y + 10}" stroke="{LINE[:7]}" stroke-opacity=".69"/>')
    f.append(f'<rect x="175" y="390" width="100" height="3" rx="1.5" fill="#46DA89" opacity=".18"/>')
    f.append(t_svg(225, 410, "VÁCUO · META 500", 8, M, "JB", esp=1))
    V = "#46DA89"

    def grande(sid, nome, prov, cx, cor):
        am, fr = AMOSTRA[prov]
        return Slot(sid, nome, prov, "RANGED_VALUE", cx - 80, 88, 160, 160, [
            Arco(80, 80, 74, -135, 270, 7, cor, fr, some=True),
            Texto(20, 64, 120, 40, 34, T, am)])

    def linha(sid, nome, prov, cx, y, u):
        am, _ = AMOSTRA[prov]
        return Slot(sid, nome, prov, "SHORT_TEXT", cx - 20, y - 16, 70, 22, [Texto(0, 0, 70, 22, 17, T, am, alinhar="END", depois=f" {u}")])

    camadas = [
        HoraDigital(165, 34, 120, 30, 26, T),
        Slot(1, "Fluido", "FonteFluido", "SHORT_TEXT", 163, 68, 140, 14, [Texto(0, 0, 140, 14, 10, M, "R410A", depois=" · AO VIVO", esp=.2, alinhar="START")]),
        grande(2, "Baixa", "FonteBaixa", 140, B),
        grande(3, "Alta", "FonteAlta", 310, R_),
        linha(4, "EV", "FonteEv", 162, 288, "°C"),
        linha(5, "CO", "FonteCo", 288, 288, "°C"),
        linha(6, "SA", "FonteSa", 162, 322, "K"),
        linha(7, "SR", "FonteSr", 288, 322, "K"),
        Slot(8, "Vacuo", "FonteVacuo", "RANGED_VALUE", 165, 352, 120, 44, [
            Texto(0, 0, 120, 30, 24, V, "1.250", unidade=(" µ", 11, M)),
            Barra(10, 38, 100, 3, V, AMOSTRA["FonteVacuo"][1])]),
    ]
    return Mostrador("manometros", "Manômetros", "Dois manômetros (baixa e alta) com arco e escala, EV, CO, SA e SR em linhas e o vácuo embaixo; hora digital no alto.",
                     defs, "".join(f), camadas, None, "DIGITAL")


class Barra:
    """Barra que enche conforme a leitura (o vácuo até a meta)."""

    def __init__(self, x, y, w, h, cor, frac):
        self.__dict__.update(locals())

    def svg(self, ox=0, oy=0):
        return (f'<rect x="{ox + self.x}" y="{oy + self.y}" width="{max(self.h, self.w * self.frac):.1f}" height="{self.h}" '
                f'rx="{self.h / 2}" fill="{self.cor}"/>')

    def xml(self, w, h):
        return (f'<PartDraw x="0" y="0" width="{w}" height="{h}">{SOME}'
                f'<RoundRectangle x="{self.x}" y="{self.y}" width="{self.h}" height="{self.h}" cornerRadiusX="{self.h / 2}" cornerRadiusY="{self.h / 2}">'
                f'<Transform target="width" value="{self.h} + {self.w - self.h} * {RAZAO}" /><Fill color="{self.cor}" /></RoundRectangle></PartDraw>')


COLECAO = [gelo, aco, corrida, cronografo, manometros]


def principal():
    renders = []
    for fazer in COLECAO:
        _curvas[0], _curvas[1] = 0, fazer.__name__   # ids únicos (a folha junta todos numa página)
        m = fazer()
        pasta_g = GERADO / m.chave
        pasta_g.mkdir(parents=True, exist_ok=True)
        res = AQUI / "src" / m.chave / "res"
        (res / "raw").mkdir(parents=True, exist_ok=True)
        (res / "values").mkdir(parents=True, exist_ok=True)
        (res / "drawable-nodpi").mkdir(parents=True, exist_ok=True)
        (res / "raw" / "watchface.xml").write_text(m.xml(), encoding="utf-8")
        (res / "values" / "strings.xml").write_text(
            f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="nome">Refrigeração · {escape(m.nome)}</string>\n</resources>\n',
            encoding="utf-8")
        (pasta_g / "fundo.svg").write_text(m.svg_fundo(), encoding="utf-8")
        (pasta_g / "previa.svg").write_text(m.svg_previa(), encoding="utf-8")
        renders.append({"svg": str(pasta_g / "fundo.svg"), "png": str(res / "drawable-nodpi/fundo.png"), "w": 450, "h": 450, "escala": 2, "transparente": False})
        renders.append({"svg": str(pasta_g / "previa.svg"), "png": str(res / "drawable-nodpi/preview.png"), "w": 450, "h": 450, "escala": 1, "transparente": False,
                        "nome": m.nome, "chave": m.chave})
        if m.relogio:
            for p in m.relogio.ponteiros():
                (pasta_g / f"{p.recurso}.svg").write_text(p.arquivo_svg(), encoding="utf-8")
                renders.append({"svg": str(pasta_g / f"{p.recurso}.svg"), "png": str(res / f"drawable-nodpi/{p.recurso}.png"),
                                "w": p.w, "h": p.h, "escala": 3, "transparente": True})
    (GERADO / "renders.json").write_text(json.dumps(renders, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(COLECAO)} mostradores gerados; agora: node relogio/mostrador/render.cjs [pasta-da-folha]")


if __name__ == "__main__":
    principal()
