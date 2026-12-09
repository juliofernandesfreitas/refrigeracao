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
SGF, JBF, INF = "space_grotesk_medium", "jetbrains_mono_medium", "inter_semibold"   # res/font do mostrador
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


def curvo(cx, cy, r, s, tam, cor, esp=1.0, baixo=False, fam="SG", peso=600, centro=0):
    """Texto em arco (em cima, lendo da esquerda para a direita; ou embaixo), centrado no ângulo `centro`."""
    _curvas[0] += 1
    i = f"{_curvas[1]}{_curvas[0]}"
    if baixo:
        x0, y0 = pt(r, 250, cx, cy)
        x1, y1 = pt(r, 110, cx, cy)
        d = f"M{x0:.2f} {y0:.2f} A{r} {r} 0 0 0 {x1:.2f} {y1:.2f}"
    else:
        d = arco_d(r, centro - 110, centro + 110, cx, cy)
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
        fam = {"JB": "JB", "IN": "Inter"}.get(self.fam, "SG")
        s = escape(f"{self.antes}{self.amostra}{self.depois}")
        if self.unidade:
            u, ut, uc = self.unidade
            s += f'<tspan font-size="{ut}" fill="{uc}">{escape(u)}</tspan>'
        return t_svg(x, y, s, self.tam, self.cor, fam, peso=600 if fam == "Inter" else 500, ancora=anc, esp=self.esp * self.tam)

    def xml(self, w=None, h=None):
        fam = {"JB": JBF, "IN": INF}.get(self.fam, SGF)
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


def agulha(R, comp, cauda, cor, esp=2.2, cubo=4.0, cor_cubo="#111111"):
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
        fam = {"JB": "JB", "IN": "Inter"}.get(self.fam, "SG")
        return t_svg(self.x + self.w / 2, self.y + self.h / 2 + self.tam * .36, self.amostra, self.tam, self.cor,
                     fam, peso=600 if fam == "Inter" else 500)

    def xml(self):
        fam = {"JB": JBF, "IN": INF}.get(self.fam, SGF)
        return (f'<DigitalClock x="{self.x}" y="{self.y}" width="{self.w}" height="{self.h}">{SOME if self.some else ""}'
                f'<TimeText format="hh:mm" hourFormat="SYNC_TO_DEVICE" align="CENTER" x="0" y="0" width="{self.w}" height="{self.h}">'
                f'<Font family="{fam}" size="{self.tam}" color="{self.cor}" /></TimeText></DigitalClock>')


class Data:
    def __init__(self, x, y, w, h, tam, cor, amostra="9", fam="SG"):
        self.__dict__.update(locals())

    def svg(self):
        fam = {"JB": "JB", "IN": "Inter"}.get(self.fam, "SG")
        return t_svg(self.x + self.w / 2, self.y + self.h / 2 + self.tam * .36, self.amostra, self.tam, self.cor,
                     fam, peso=600 if fam == "Inter" else 500)

    def xml(self):
        fam = {"JB": JBF, "IN": INF}.get(self.fam, SGF)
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


# ---------------------------------------------------------------- peças dos cronógrafos (iguais às fotos do Júlio)
TAQUI = (400, 300, 240, 200, 180, 160, 140, 130, 120, 110, 100, 90, 85, 80, 75, 70, 65, 60)


def ang_taqui(v):
    """Escala taquimétrica de verdade: v unidades por hora = 3600/v segundos no ponteiro."""
    return (21600 / v) % 360


def taquimetro(r, tam, cor, valores=TAQUI, fam="Inter", peso=600, esp=0, pular=()):
    return numeros_aro(r, [(ang_taqui(v), str(v)) for v in valores if v not in pular], tam, cor, fam, peso, esp)


def raios_sol(r, cor="#FFFFFF", forca=.06, n=360, cx=225, cy=225):
    """Acabamento "sunburst": fatias finas com brilho alternado."""
    out = []
    for i in range(n):
        a0, a1 = i * 360 / n, (i + 1) * 360 / n
        op = forca * (.35 + .65 * abs(math.sin(math.radians(i * 360 / n * 2 + 20))))
        x0, y0 = pt(r, a0, cx, cy)
        x1, y1 = pt(r, a1, cx, cy)
        out.append(f'<path d="M{cx} {cy} L{x0:.2f} {y0:.2f} L{x1:.2f} {y1:.2f} Z" fill="{cor}" opacity="{op:.3f}"/>')
    return f'<g>{"".join(out)}</g>'


def azurage(cx, cy, r, passo=2.2, op=.07, cor="#FFFFFF"):
    """Anéis finos dos sub-mostradores."""
    out = []
    k = r - passo
    while k > 4:
        out.append(f'<circle cx="{cx}" cy="{cy}" r="{k:.1f}" fill="none" stroke="{cor}" stroke-width=".45" opacity="{op}"/>')
        k -= passo
    return "".join(out)


def tri(r, a, tam, cor, para_dentro=True):
    x, y = pt(r, a)
    d = tam if para_dentro else -tam
    return (f'<g transform="translate({x:.2f} {y:.2f}) rotate({a:.2f})">'
            f'<path d="M{-tam * .6:.2f} {-d / 2:.2f} L{tam * .6:.2f} {-d / 2:.2f} L0 {d / 2:.2f} Z" fill="{cor}"/></g>')


def escudo(cx, cy, w, cor_fundo, cor_borda, cor_floco):
    """Escudinho com o floco de neve (no lugar do logo)."""
    h = w * 1.05
    x0, y0 = cx - w / 2, cy - h / 2
    d = f"M{x0:.1f} {y0:.1f} H{x0 + w:.1f} V{y0 + h * .68:.1f} L{cx:.1f} {y0 + h:.1f} L{x0:.1f} {y0 + h * .68:.1f} Z"
    return f'<path d="{d}" fill="{cor_fundo}" stroke="{cor_borda}" stroke-width="1"/>' + floco(cx, cy - h * .06, w * .3, cor_floco, 1.1)


def ponteiro_faceta(w, h, py, ponta, base, cor_claro, cor_escuro, borda, lume=None, lume_ini=None, lume_fim=None, cubo=None, cor_cubo=None):
    """Ponteiro em bastão com duas facetas (metade clara, metade escura) e luz no meio."""
    c = w / 2
    lado = w * .5
    s = [f'<g filter="url(#sombra_forte)">',
         f'<path d="M{c} {ponta} L{c + lado} {ponta + w} L{c + lado * .85} {base} L{c} {base} Z" fill="{cor_escuro}"/>',
         f'<path d="M{c} {ponta} L{c - lado} {ponta + w} L{c - lado * .85} {base} L{c} {base} Z" fill="{cor_claro}"/>',
         f'<path d="M{c} {ponta} L{c + lado} {ponta + w} L{c + lado * .85} {base} L{c - lado * .85} {base} L{c - lado} {ponta + w} Z" fill="none" stroke="{borda}" stroke-width=".7"/>']
    if lume:
        li, lf = lume_ini, lume_fim
        s.append(f'<path d="M{c} {li} L{c + lado * .5} {li + w * .6} L{c + lado * .45} {lf} L{c - lado * .45} {lf} L{c - lado * .5} {li + w * .6} Z" fill="{lume}"/>')
    r = cubo or w * .55
    s.append(f'<circle cx="{c}" cy="{py}" r="{r}" fill="{cor_cubo or cor_claro}" stroke="{borda}" stroke-width=".7"/>')
    s.append('</g>')
    return "".join(s)


# ---------------------------------------------------------------- 1) Gelo e ouro (como a foto 1, sem marca)
def gelo():
    defs = """
<radialGradient id="g_dial" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#D8F1F7"/><stop offset=".55" stop-color="#AEDCE8"/><stop offset="1" stop-color="#7DB7C8"/></radialGradient>
<radialGradient id="g_sub" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#2B2C2E"/><stop offset="1" stop-color="#060607"/></radialGradient>
<linearGradient id="g_aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A2B2E"/><stop offset=".45" stop-color="#0A0A0B"/><stop offset=".7" stop-color="#18191B"/><stop offset="1" stop-color="#030303"/></linearGradient>
<linearGradient id="g_caixa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE7AA"/><stop offset=".3" stop-color="#B98A35"/><stop offset=".55" stop-color="#F4D78F"/><stop offset=".8" stop-color="#8E6522"/><stop offset="1" stop-color="#E9C878"/></linearGradient>
<linearGradient id="g_prata" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2F4F5"/><stop offset=".5" stop-color="#8E959A"/><stop offset="1" stop-color="#DADFE2"/></linearGradient>
"""
    OURO_T = "#E7C579"
    f = ['<rect width="450" height="450" fill="#000"/>']
    # caixa de ouro e aro preto com a escala taquimétrica em ouro
    f.append('<circle cx="225" cy="225" r="225" fill="url(#g_caixa)"/>')
    f.append('<circle cx="225" cy="225" r="219" fill="url(#g_aro)"/>')
    f.append('<circle cx="225" cy="225" r="218.5" fill="none" stroke="#FFFFFF" stroke-width=".8" opacity=".18"/>')
    f.append(taquimetro(203, 15.5, OURO_T, fam="Inter", peso=700, pular=(60,)))
    f.append(t_svg(*pt(203, 0), "60", 15.5, OURO_T, "Inter", 700, extra='dy="5.5"'))
    f.append(curvo(225, 225, 199, "UNIDADES POR HORA", 11.5, OURO_T, 1.6, fam="Inter", peso=700, centro=27))
    for v in TAQUI:
        f.append(tri(189, ang_taqui(v), 5, OURO_T))
    for i in range(0, 55, 2):   # escadinha fina do 60 ao 400
        x0, y0 = pt(189, i); x1, y1 = pt(185.5, i)
        f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{OURO_T}" stroke-width=".7" opacity=".8"/>')
    # anel de ouro e mostrador azul-gelo com raios de sol
    f.append('<circle cx="225" cy="225" r="184" fill="url(#g_caixa)"/>')
    f.append('<circle cx="225" cy="225" r="179" fill="url(#g_dial)"/>')
    f.append(raios_sol(179, "#FFFFFF", .10))
    # trilho dos minutos
    f.append(tracos(178, 300, 4, "#24353B", .5, op=.55))
    f.append(tracos(178, 60, 7, "#24353B", 1.1, op=.85))
    # índices de ouro com luz
    for h in range(1, 12):
        f.append(indice(h * 30, 138, 168, 7, "url(#ouro)", "#6A4D18", "#F7FAF6"))
    f.append(indice(0, 152, 168, 9, "url(#ouro)", "#6A4D18", "#F7FAF6"))
    # nome no lugar da marca
    f.append(floco(225, 86, 10, "#B8893A", 2))
    f.append(t_svg(225, 116, "REFRIGERAÇÃO", 15, "#1A2226", "Caladea", 700, esp=.6))
    for i, linha in enumerate(("MANIFOLD DIGITAL", "PRESSÕES AO VIVO", "CRONÓGRAFO DE CAMPO")):
        f.append(t_svg(225, 129 + i * 9, linha, 6.6, "#1A2226", "Inter", 600, esp=.6))
    # sub-mostradores: baixa, alta e hora
    for cx, cy, rot, esc, anel in ((137, 220, "PRESSÃO DE BAIXA", ("0", "250"), "url(#g_prata)"),
                                   (313, 220, "PRESSÃO DE ALTA", ("0", "600"), "#5A1E22"),
                                   (225, 314, None, None, "url(#g_caixa)")):
        f.append(f'<circle cx="{cx}" cy="{cy}" r="49" fill="#0D0D0E" opacity=".35"/>')
        f.append(f'<circle cx="{cx}" cy="{cy}" r="47" fill="url(#g_sub)" stroke="{anel}" stroke-width="3"/>')
        f.append(azurage(cx, cy, 44, 2.0, .06))
        if rot:
            f.append(escala_sub(cx, cy, 44, -135, 270, 24, 6, 3, "#F2F2F2", .8, cada=6))
            f.append(curvo(cx, cy, 31, rot, 6.6, "#F2F2F2", .4, fam="Inter", peso=700))
            for a, sx in ((-135, esc[0]), (135, esc[1])):
                x, y = pt(32, a, cx, cy)
                f.append(t_svg(x, y + 3, sx, 7.5, "#E9E9E9", "Inter", 600))
        else:
            f.append(escala_sub(cx, cy, 44, 0, 360, 60, 5, 2.5, "#F2F2F2", .7, cada=5))
            for a, sx in ((0, "60"), (120, "20"), (240, "40")):
                x, y = pt(33, a, cx, cy)
                f.append(t_svg(x, y + 3, sx, 7.5, "#E9E9E9", "Inter", 600))
            f.append(t_svg(cx, cy - 8, "HORA", 10, "#F2F2F2", "Inter", 700, esp=.5))
    f.append('<circle cx="225" cy="225" r="179" fill="url(#vidro)"/>')
    agulha_ouro = lambda R: agulha(R, 38, 9, "#EBC679", 2.2, 3.8, "#6A4D18")
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 87, 170, 100, 100, [
            Texto(10, 55, 80, 14, 9.5, "#FFFFFF", "118", depois=" PSI", fam="IN"),
            Girando(50, 50, 50, -135, 270, AMOSTRA["FonteBaixa"][1], agulha_ouro(50))]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 263, 170, 100, 100, [
            Texto(10, 55, 80, 14, 9.5, "#FFFFFF", "336", depois=" PSI", fam="IN"),
            Girando(50, 50, 50, -135, 270, AMOSTRA["FonteAlta"][1], agulha_ouro(50))]),
        HoraDigital(185, 310, 80, 26, 19, "#FFFFFF", fam="IN"),
        Fixo([Circulo(225, 225, 7, "#E2BE6E", "#6A4D18", 1), Circulo(225, 225, 2.4, "#6A4D18")]),
    ]
    hora = Ponteiro("ponteiro_hora", 20, 128, 112,
                    ponteiro_faceta(20, 128, 112, 4, 112, "#F6DE9C", "#B88A36", "#6A4D18", "#F7FAF6", 16, 98, 8, "#D8B56A"))
    minuto = Ponteiro("ponteiro_minuto", 18, 186, 168,
                      ponteiro_faceta(18, 186, 168, 2, 168, "#F6DE9C", "#B88A36", "#6A4D18", "#F7FAF6", 14, 152, 7, "#D8B56A"))
    segundo = Ponteiro("ponteiro_segundo", 14, 240, 196, """
<g filter="url(#sombra)"><rect x="6.1" y="4" width="1.8" height="232" rx=".9" fill="#E2BE6E"/>
<circle cx="7" cy="40" r="4.6" fill="#E2BE6E"/><circle cx="7" cy="40" r="2.8" fill="#F7FAF6"/>
<circle cx="7" cy="196" r="4.5" fill="#E2BE6E"/></g>""")
    return Mostrador("gelo", "Gelo e ouro", "Como a foto 1 do Júlio, sem marca: mostrador azul-gelo, aro preto com escala taquimétrica em ouro, baixa e alta em sub-mostradores de agulha e a hora digital embaixo.",
                     defs, "".join(f), camadas, Relogio(hora, minuto, segundo, 10))


# ---------------------------------------------------------------- 2) Aço (como a foto 4, sem marca)
def aco():
    defs = """
<radialGradient id="a_dial" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#1E2124"/><stop offset="1" stop-color="#050607"/></radialGradient>
<radialGradient id="a_sub" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#2A2E32"/><stop offset="1" stop-color="#0B0D0F"/></radialGradient>
<linearGradient id="a_aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FAFBFB"/><stop offset=".3" stop-color="#C3C8CC"/><stop offset=".5" stop-color="#EEF0F1"/><stop offset=".75" stop-color="#9AA1A6"/><stop offset="1" stop-color="#E4E7E9"/></linearGradient>
<linearGradient id="a_caixa" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9ECEE"/><stop offset=".5" stop-color="#7E868C"/><stop offset="1" stop-color="#D4D8DB"/></linearGradient>
"""
    f = ['<rect width="450" height="450" fill="#000"/>']
    f.append('<circle cx="225" cy="225" r="225" fill="url(#a_caixa)"/>')
    f.append('<circle cx="225" cy="225" r="221" fill="url(#a_aro)"/>')
    f.append(taquimetro(204, 13, "#7E868D", fam="Inter", peso=500, pular=(60,)))
    f.append(t_svg(*pt(204, 0), "60", 13, "#7E868D", "Inter", 500, extra='dy="4.7"'))
    f.append(tracos(219, 240, 3, "#8B9399", .5, op=.7))
    f.append(tracos(219, 48, 5, "#8B9399", .9, op=.9))
    f.append('<circle cx="225" cy="225" r="187" fill="#3A3F44"/>')
    f.append('<circle cx="225" cy="225" r="185" fill="url(#a_dial)"/>')
    f.append(raios_sol(185, "#FFFFFF", .05))
    f.append(tracos(184, 300, 4, "#C9CED2", .5, op=.55))
    f.append(tracos(184, 60, 7, "#E9ECEE", 1, op=.9))
    for h in range(1, 12):
        f.append(indice(h * 30, 152, 172, 5.5, "url(#aco)", "#15181A"))
    # emblema quadrado e nome no lugar da marca
    f.append('<rect x="213" y="64" width="24" height="24" rx="2" fill="#121518" stroke="#AEB5BA" stroke-width="1.3"/>')
    f.append(floco(225, 76, 7.5, "#E9EDF0", 1.4))
    f.append(t_svg(225, 121, "REFRIGERAÇÃO", 14.5, "#F2F4F5", "Inter", 600, esp=1.4))
    f.append(escudo(225, 140, 19, "#F2F4F5", "#F2F4F5", "#121518"))
    for cx, cy, rot, esc, cor, a0, a1 in ((140, 218, "PRESSÃO DE BAIXA", ("0", "250"), "#3F8FD8", 200, 310),
                                          (310, 218, "PRESSÃO DE ALTA", ("0", "600"), "#B5533A", 50, 160)):
        f.append(f'<circle cx="{cx}" cy="{cy}" r="47" fill="url(#a_sub)" stroke="#5A6168" stroke-width="1.2"/>')
        f.append(raios_sol(46, "#FFFFFF", .05, 180, cx, cy))
        f.append(f'<path d="{arco_d(44, a0, a1, cx, cy)}" fill="none" stroke="{cor}" stroke-width="3.2"/>')
        f.append(escala_sub(cx, cy, 41, -135, 270, 24, 6, 3, "#E6E9EB", .8, cada=6))
        f.append(curvo(cx, cy, 28, rot, 6.2, "#E6E9EB", .3, fam="Inter", peso=600))
        for a, sx in ((-135, esc[0]), (135, esc[1])):
            x, y = pt(30, a, cx, cy)
            f.append(t_svg(x, y + 3, sx, 7.5, "#D7DBDE", "Inter", 500))
    cx, cy = 225, 306
    f.append(f'<circle cx="{cx}" cy="{cy}" r="45" fill="#050607" stroke="#3C4248" stroke-width="1.2"/>')
    f.append(escala_sub(cx, cy, 42, 0, 360, 12, 5, 5, "#D7DBDE", .8, cada=1))
    f.append(t_svg(cx, cy - 11, "HORA", 10, "#E6E9EB", "Inter", 600, esp=.4))
    f.append('<circle cx="225" cy="225" r="185" fill="url(#vidro)"/>')
    agulha_aco = lambda R: agulha(R, 35, 8, "#F2F4F5", 2, 3.6, "#2A2F34")
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 93, 171, 94, 94, [
            Texto(7, 52, 80, 14, 9.5, "#FFFFFF", "118", depois=" PSI", fam="IN"),
            Girando(47, 47, 47, -135, 270, AMOSTRA["FonteBaixa"][1], agulha_aco(47))]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 263, 171, 94, 94, [
            Texto(7, 52, 80, 14, 9.5, "#FFFFFF", "336", depois=" PSI", fam="IN"),
            Girando(47, 47, 47, -135, 270, AMOSTRA["FonteAlta"][1], agulha_aco(47))]),
        HoraDigital(185, 304, 80, 26, 19, "#FFFFFF", fam="IN"),
        Fixo([Circulo(225, 225, 6.5, "#E9ECEE", "#2A2F34", 1), Circulo(225, 225, 2.2, "#2A2F34")]),
    ]
    hora = Ponteiro("ponteiro_hora", 18, 126, 110,
                    ponteiro_faceta(18, 126, 110, 4, 110, "#FFFFFF", "#9AA2A9", "#2A2F34", None, cubo=7.5))
    minuto = Ponteiro("ponteiro_minuto", 16, 190, 172,
                      ponteiro_faceta(16, 190, 172, 2, 172, "#FFFFFF", "#9AA2A9", "#2A2F34", None, cubo=7))
    segundo = Ponteiro("ponteiro_segundo", 12, 240, 198, """
<g filter="url(#sombra)"><rect x="5.2" y="4" width="1.6" height="234" rx=".8" fill="#ECEFF1"/>
<rect x="4" y="206" width="4" height="30" rx="2" fill="#ECEFF1"/><circle cx="6" cy="198" r="4" fill="#ECEFF1"/></g>""")
    return Mostrador("aco", "Aço", "Como a foto 4 do Júlio, sem marca: aro de aço polido com escala taquimétrica, mostrador preto, baixa e alta em sub-mostradores de agulha e a hora digital embaixo.",
                     defs, "".join(f), camadas, Relogio(hora, minuto, segundo, 10))


# ---------------------------------------------------------------- 3) Corrida preto e amarelo (como a foto 6, sem marca)
def corrida():
    AM = "#FFD21A"
    defs = """
<radialGradient id="c_dial" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#1B1C1E"/><stop offset="1" stop-color="#050506"/></radialGradient>
<radialGradient id="c_sub" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#1A1B1D"/><stop offset="1" stop-color="#040405"/></radialGradient>
<linearGradient id="c_aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2E2F32"/><stop offset=".5" stop-color="#0D0D0F"/><stop offset="1" stop-color="#1C1D1F"/></linearGradient>
<linearGradient id="c_caixa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A4C50"/><stop offset=".5" stop-color="#141416"/><stop offset="1" stop-color="#3A3C40"/></linearGradient>
<clipPath id="c_capacete"><circle cx="225" cy="318" r="43"/></clipPath>
"""
    f = ['<rect width="450" height="450" fill="#000"/>']
    f.append('<circle cx="225" cy="225" r="225" fill="url(#c_caixa)"/>')
    f.append('<circle cx="225" cy="225" r="220" fill="url(#c_aro)"/>')
    f.append(taquimetro(203, 15, "#F0F0F0", valores=(400, 300, 240, 200, 170, 150, 135, 120, 110, 100, 90, 85, 80, 75, 70, 65), fam="Inter", peso=700))
    for i in range(0, 360, 3):
        if any(abs(((i - ang_taqui(v) + 180) % 360) - 180) < 6 for v in (400, 300, 240, 200, 170, 150, 135, 120, 110, 100, 90, 85, 80, 75, 70, 65)) or i < 54:
            continue
        x0, y0 = pt(190, i); x1, y1 = pt(186, i)
        f.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="#F0F0F0" stroke-width=".8" opacity=".8"/>')
    f.append(curvo(225, 225, 199, "REFRIGERAÇÃO", 17, AM, 1.5, fam="Inter", peso=800, centro=26))
    f.append(floco(*pt(203, 356), 6, AM, 1.6))
    f.append('<circle cx="225" cy="225" r="185" fill="#2A2B2E"/>')
    f.append('<circle cx="225" cy="225" r="184" fill="url(#c_dial)"/>')
    # trilho de fora com os números dos minutos
    f.append(tracos(184, 300, 5, "#E6E6E6", .55, op=.7))
    f.append(tracos(184, 60, 8, AM, 1.5))
    for m in range(5, 60, 5):
        x, y = pt(170, m * 6)
        f.append(t_svg(x, y + 2.6, f"{m:02d}", 7, "#DADADA", "Inter", 600))
    # índices amarelos com moldura
    for h in (1, 2, 4, 5, 7, 8, 10, 11):
        f.append(indice(h * 30, 130, 160, 8, AM, "#2B2B2B"))
    f.append(indice(0, 152, 162, 8, AM, "#2B2B2B"))
    f.append(indice(90, 145, 160, 8, AM, "#2B2B2B"))
    # alto: alta (girando a volta toda, como o contador de 30 minutos)
    cx, cy = 225, 132
    f.append(f'<circle cx="{cx}" cy="{cy}" r="40" fill="url(#c_sub)" stroke="#3A3B3E" stroke-width="1.2"/>')
    f.append(azurage(cx, cy, 38, 2.0, .05))
    f.append(escala_sub(cx, cy, 37, 0, 360, 60, 5, 2.5, "#E6E6E6", .8, cada=10))
    for i, sx in enumerate(("0", "100", "200", "300", "400", "500")):
        x, y = pt(25, i * 60, cx, cy)
        f.append(t_svg(x, y + 3.5, sx, 8.5 if i else 10, "#F0F0F0", "Inter", 700))
    f.append(t_svg(cx, cy + 14, "PSI", 6, AM, "Inter", 700, esp=.4))
    # esquerda: baixa com anel azul
    cx, cy = 140, 225
    f.append(f'<circle cx="{cx}" cy="{cy}" r="44" fill="#1F6FE0"/>')
    f.append(f'<circle cx="{cx}" cy="{cy}" r="44" fill="none" stroke="#7FB6FF" stroke-width="1" opacity=".6"/>')
    f.append(f'<circle cx="{cx}" cy="{cy}" r="36" fill="url(#c_sub)"/>')
    f.append(escala_sub(cx, cy, 35, -135, 270, 20, 5, 2.5, "#E6E6E6", .8, cada=5))
    f.append(curvo(cx, cy, 25, "PRESSÃO DE BAIXA", 6, "#F0F0F0", .2, fam="Inter", peso=700))
    for a, sx in ((-135, "0"), (135, "250")):
        x, y = pt(26, a, cx, cy)
        f.append(t_svg(x, y + 3, sx, 7, "#E6E6E6", "Inter", 600))
    # direita: nome, escudo, data e "AUTOMÁTICO" no lugar da marca
    f.append(t_svg(300, 205, "REFRIGERAÇÃO", 8.4, "#F0F0F0", "Inter", 700, esp=.5))
    f.append(escudo(300, 225, 17, "#F0F0F0", "#F0F0F0", "#111111"))
    f.append(t_svg(300, 248, "AUTOMÁTICO", 7.4, "#E6E6E6", "Inter", 600, esp=.6))
    f.append('<rect x="320" y="215" width="20" height="20" rx="1.5" fill="#F4F4F4" stroke="#2B2B2B"/>')
    # embaixo: hora num anel de faixas verde, amarelo e azul
    cx, cy = 225, 318
    faixas = [AM] + ["#13A14B", AM, "#1E56C8", AM, "#13A14B"]
    f.append(f'<g clip-path="url(#c_capacete)"><rect x="180" y="274" width="90" height="90" fill="{AM}"/>')
    for i, (y0, h, cor) in enumerate(((274, 20, "#13A14B"), (296, 5, "#1E56C8"), (332, 6, "#1E56C8"), (340, 30, "#13A14B"))):
        f.append(f'<rect x="180" y="{y0}" width="90" height="{h}" fill="{cor}"/>')
    f.append('</g>')
    f.append(f'<circle cx="{cx}" cy="{cy}" r="43" fill="none" stroke="#111111" stroke-width="1.5"/>')
    f.append(f'<rect x="{cx - 32}" y="{cy - 22}" width="64" height="44" rx="10" fill="#0A0A0B" stroke="#F0F0F0" stroke-width="1.4"/>')
    f.append(t_svg(cx, cy - 9, "HORA", 9, "#F0F0F0", "Inter", 700, esp=.4))
    f.append('<circle cx="225" cy="225" r="184" fill="url(#vidro)"/>')
    camadas = [
        Slot(1, "Baixa", "FonteBaixa", "RANGED_VALUE", 96, 181, 88, 88, [
            Texto(4, 48, 80, 12, 8, "#FFFFFF", "118", depois=" PSI", fam="IN"),
            Girando(44, 44, 44, -135, 270, AMOSTRA["FonteBaixa"][1], agulha(44, 31, 7, AM, 2, 3.4, "#111111"))]),
        Slot(2, "Alta", "FonteAlta", "RANGED_VALUE", 185, 92, 80, 80, [
            Girando(40, 40, 40, 0, 360, AMOSTRA["FonteAlta"][1], agulha(40, 32, 7, AM, 2.2, 3.6, "#111111"))]),
        Data(320, 215, 20, 20, 12, "#111111", "8", fam="IN"),
        HoraDigital(193, 314, 64, 22, 16, "#FFFFFF", fam="IN"),
        Fixo([Circulo(225, 225, 7, AM, "#5E4E00", 1), Circulo(225, 225, 2.4, "#111111")]),
    ]
    hora = Ponteiro("ponteiro_hora", 20, 128, 112,
                    ponteiro_faceta(20, 128, 112, 4, 112, "#5A5D61", "#2A2C2F", "#0C0C0D", AM, 18, 98, 8, "#3A3C40"))
    minuto = Ponteiro("ponteiro_minuto", 18, 190, 172,
                      ponteiro_faceta(18, 190, 172, 2, 172, "#5A5D61", "#2A2C2F", "#0C0C0D", AM, 14, 156, 7, "#3A3C40"))
    segundo = Ponteiro("ponteiro_segundo", 12, 240, 198, f"""
<g filter="url(#sombra)"><rect x="5.1" y="4" width="1.8" height="234" rx=".9" fill="{AM}"/>
<rect x="3.6" y="206" width="4.8" height="30" rx="2.4" fill="{AM}"/><circle cx="6" cy="198" r="4.5" fill="{AM}"/></g>""")
    return Mostrador("corrida", "Corrida", "Como a foto 6 do Júlio, sem marca: preto e amarelo, aro taquimétrico, baixa no anel azul, alta no contador de cima, hora no anel de faixas e a data.",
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
