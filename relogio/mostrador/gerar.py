"""Gera o mostrador "Refrigeração" (opção 1, HUD Manifold): res/raw/watchface.xml.

Desenho igual à tela Manifold do protótipo Refri Watch Pro (tema HUD Ciano). A prévia
(res/drawable-nodpi/preview.png) sai do mesmo desenho em SVG: opcoes/faces.py + opcoes/previa.cjs.
Rodar de novo depois de mudar:  python3 relogio/mostrador/gerar.py
O watchface.xml é conferido no GitHub pelo validador oficial do Watch Face Format.
"""
import math
from pathlib import Path

AQUI = Path(__file__).parent
APP = "app.refrigeracao.campo/app.refrigeracao.campo.relogio.complicacoes."
SG = "space_grotesk_medium"     # res/font do mostrador (mesmas fontes do app do relógio)
JB = "jetbrains_mono_medium"

B, R_, V, A, LILAS = "#00D0FC", "#FF7062", "#46DA89", "#FFBC36", "#B58CFF"
T, M = "#ECF3F5", "#88989E"
LINHA = "#3894A9B0"
RAZAO = ("(([COMPLICATION.RANGED_VALUE_VALUE] - [COMPLICATION.RANGED_VALUE_MIN]) / "
         "([COMPLICATION.RANGED_VALUE_MAX] - [COMPLICATION.RANGED_VALUE_MIN]))")


def alfa(cor, a):
    return f"#{a:02X}{cor[1:]}"


SOME = '<Variant mode="AMBIENT" target="alpha" value="0" />'


def fonte(tam, cor, conteudo, familia=SG, espaco=None, brilho=None):
    esp = f' letterSpacing="{espaco}"' if espaco else ""
    if brilho:
        conteudo = f'<OutGlow color="{brilho}" radius="10">{conteudo}</OutGlow>'
    return f'<Font family="{familia}" size="{tam}" color="{cor}"{esp}>{conteudo}</Font>'


def molde(expr, antes="", depois=""):
    return f'<Template>{antes}%s{depois}<Parameter expression="{expr}" /></Template>'


def texto(x, y, w, h, *fontes, alinhar="CENTER", some=False):
    return (f'<PartText x="{x}" y="{y}" width="{w}" height="{h}">{SOME if some else ""}'
            f'<Text align="{alinhar}" maxLines="1">{"".join(fontes)}</Text></PartText>')


def slot(sid, nome, q, tipo, provedor, conteudo, vazio=True):
    x, y, w, h = q
    tipos = f"{tipo} EMPTY" if vazio else tipo
    vazia = (f'<Complication type="EMPTY">{texto(0, 0, w, h, fonte(12, M, "--"))}</Complication>' if vazio else "")
    return f"""
        <!-- {nome} -->
        <ComplicationSlot slotId="{sid}" name="{nome}" x="{x}" y="{y}" width="{w}" height="{h}" supportedTypes="{tipos}">
            <DefaultProviderPolicy defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY"
                primaryProvider="{APP}{provedor}" primaryProviderType="{tipo}" />
            <BoundingBox x="0" y="0" width="{w}" height="{h}" />
            <Complication type="{tipo}">{conteudo}</Complication>{vazia}
        </ComplicationSlot>"""


def ponto(r, a):
    t = math.radians(a)
    return 225 + r * math.sin(t), 225 - r * math.cos(t)


def marcas():
    """60 marcas no aro; as menores ficam azuis do lado da baixa e vermelhas do lado da alta."""
    out = []
    for i in range(60):
        a = i * 6
        maior = i % 5 == 0
        x0, y0 = ponto(219, a)
        x1, y1 = ponto(219 - (11 if maior else 5), a)
        cor = T if maior else (R_ if 0 < i < 30 else B if i > 30 else M)
        out.append(f'<Line startX="{x0:.1f}" startY="{y0:.1f}" endX="{x1:.1f}" endY="{y1:.1f}">'
                   f'<Stroke color="{alfa(cor, 0xD9 if maior else 0x73)}" thickness="{1.6 if maior else 1}" cap="ROUND" /></Line>')
    return "\n            ".join(out)


def pressao(sid, nome, x, provedor, cor, rotulo):
    w = 140
    c = (texto(0, 0, w, 18, fonte(11.5, cor, rotulo, espaco="0.17"))
         + f'<PartDraw x="0" y="0" width="{w}" height="22"><Line startX="12" startY="19" endX="{w - 12}" endY="19">'
           f'<Stroke color="{alfa(cor, 0x59)}" thickness="1" /></Line></PartDraw>'
         + texto(0, 26, w, 66, fonte(72, cor, molde("[COMPLICATION.TEXT]"), espaco="-0.03", brilho=alfa(cor, 0x99)))
         + texto(0, 94, w, 16, fonte(12, M, "psi")))
    return slot(sid, nome, (x, 92, w, 112), "SHORT_TEXT", provedor, c)


def coluna(sid, nome, cx, provedor, cor, rotulo, unidade, tam=21):
    w = 80
    c = (texto(0, 0, w, 14, fonte(10, cor, rotulo, espaco="0.16"))
         + texto(0, 16, w, 28, fonte(tam, T, molde("[COMPLICATION.TEXT]")), fonte(10, M, f" {unidade}")))
    return slot(sid, nome, (cx - w // 2, 326, w, 44), "SHORT_TEXT", provedor, c)


def barra_vacuo(sid):
    w, h, bx, bl = 120, 30, 10, 100
    c = (f'<PartDraw x="0" y="0" width="{w}" height="{h}">{SOME}'
         f'<RoundRectangle x="{bx}" y="4" width="{bl}" height="3" cornerRadiusX="1.5" cornerRadiusY="1.5"><Fill color="{alfa(V, 0x2E)}" /></RoundRectangle>'
         f'<RoundRectangle x="{bx}" y="1" width="3" height="9" cornerRadiusX="4.5" cornerRadiusY="4.5"><Transform target="width" value="3 + {bl - 3} * {RAZAO}" /><Fill color="{alfa(V, 0x40)}" /></RoundRectangle>'
         f'<RoundRectangle x="{bx}" y="4" width="3" height="3" cornerRadiusX="1.5" cornerRadiusY="1.5"><Transform target="width" value="3 + {bl - 3} * {RAZAO}" /><Fill color="{V}" /></RoundRectangle>'
         f'</PartDraw>'
         + texto(0, 13, w, 14, fonte(8, M, "META 500 µ", familia=JB, espaco="0.12"), some=True))
    return slot(sid, "Vacuo meta", (165, 382, w, h), "RANGED_VALUE", "FonteVacuo", c, vazio=True)


def watchface():
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!--
  Mostrador "Refrigeração" (Watch Face Format 2). GERADO por relogio/mostrador/gerar.py: mude lá.
  Opção 1 "HUD Manifold", igual à tela Manifold do protótipo Refri Watch Pro: baixa (azul) e alta
  (vermelha) grandes, gráfico das pressões dos últimos 10 minutos, SA, SR e vácuo embaixo e a hora
  pequena no topo. Cada leitura é uma complicação do app do relógio. No modo sempre ligado ficam
  só a hora e os números.
-->
<WatchFace width="450" height="450">
    <Metadata key="CLOCK_TYPE" value="DIGITAL" />
    <Metadata key="PREVIEW_TIME" value="10:08:00" />
    <Scene backgroundColor="#FF000000">

        <!-- Fundo: escuro com um leve azul no centro -->
        <PartDraw x="0" y="0" width="450" height="450">{SOME}
            <Ellipse x="0" y="0" width="450" height="450">
                <Fill color="#FF000000"><RadialGradient centerX="225" centerY="202" radius="270" colors="#FF0A1418 #FF000000" positions="0 1" /></Fill>
            </Ellipse>
        </PartDraw>

        <!-- Aro com 60 marcas -->
        <PartDraw x="0" y="0" width="450" height="450">{SOME}
            {marcas()}
        </PartDraw>

        <!-- Luz verde "ao vivo", hora pequena -->
        <PartDraw x="183" y="36" width="16" height="16">{SOME}
            <Ellipse x="1" y="1" width="14" height="14"><Fill color="{alfa(V, 0x33)}" /></Ellipse>
            <Ellipse x="5" y="5" width="6" height="6"><Fill color="{V}" /></Ellipse>
        </PartDraw>
        <DigitalClock x="196" y="32" width="72" height="24">
            <TimeText format="hh:mm" hourFormat="SYNC_TO_DEVICE" align="CENTER" x="0" y="0" width="72" height="24">
                <Font family="{JB}" size="20" color="{T}" />
            </TimeText>
        </DigitalClock>
{slot(1, "Fluido", (95, 62, 260, 16), "SHORT_TEXT", "FonteFluido", texto(0, 0, 260, 16, fonte(11, M, molde("[COMPLICATION.TEXT]", "MANIFOLD · "), espaco="0.2")))}
{pressao(2, "Baixa", 70, "FonteBaixa", B, "LP · BAIXA")}
{pressao(3, "Alta", 240, "FonteAlta", R_, "HP · ALTA")}

        <!-- Divisória entre baixa e alta -->
        <PartDraw x="224" y="112" width="2" height="78">
            <Line startX="1" startY="0" endX="1" endY="78"><Stroke color="{LINHA}" thickness="1" /></Line>
        </PartDraw>
        {texto(215, 145, 20, 14, fonte(11, M, "Δ"))}

        <!-- Legenda do gráfico -->
        <PartDraw x="250" y="208" width="40" height="10">{SOME}
            <Ellipse x="2" y="2" width="6" height="6"><Fill color="{B}" /></Ellipse>
            <Ellipse x="26" y="2" width="6" height="6"><Fill color="{R_}" /></Ellipse>
        </PartDraw>
        {texto(260, 206, 16, 13, fonte(8.5, M, "LP", familia=JB), alinhar="START", some=True)}
        {texto(284, 206, 74, 13, fonte(8.5, M, "HP · LIVE", familia=JB), alinhar="START", some=True)}
{slot(4, "Grafico", (70, 216, 300, 96), "PHOTO_IMAGE", "FonteGrafico", f'<PartImage x="0" y="0" width="300" height="96">{SOME}<Image resource="[COMPLICATION.PHOTO_IMAGE]" /></PartImage>')}

        <!-- Divisórias da linha de baixo -->
        <PartDraw x="187" y="326" width="77" height="40">
            <Line startX="1" startY="0" endX="1" endY="40"><Stroke color="{LINHA}" thickness="1" /></Line>
            <Line startX="75" startY="0" endX="75" endY="40"><Stroke color="{LINHA}" thickness="1" /></Line>
        </PartDraw>
{coluna(5, "SA", 150, "FonteSa", A, "SA", "K")}
{coluna(6, "SR", 225, "FonteSr", LILAS, "SR", "K")}
{coluna(7, "Vacuo", 300, "FonteVacuo", V, "VÁCUO", "µ", tam=20)}
{barra_vacuo(8)}
    </Scene>
</WatchFace>
"""


if __name__ == "__main__":
    (AQUI / "src/main/res/raw/watchface.xml").write_text(watchface(), encoding="utf-8")
    print("watchface.xml gerado; a prévia sai de: node relogio/mostrador/opcoes/previa.cjs")
