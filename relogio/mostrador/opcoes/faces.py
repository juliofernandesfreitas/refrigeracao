"""Opções de desenho do mostrador (SVG). Gera face-a/b/c.svg aqui; previa.cjs transforma em PNG."""
import math, random
from pathlib import Path
B, R_, V, A, T, M = "#00D0FC", "#FF7062", "#46DA89", "#FFBC36", "#ECF3F5", "#88989E"
LINE = "rgba(148,169,176,0.22)"
def pt(r, a, cx=225, cy=225):  # a: degrees clockwise from 12
    t = math.radians(a); return cx + r*math.sin(t), cy - r*math.cos(t)
def arc(r, a0, a1, cx=225, cy=225):
    x0,y0 = pt(r,a0,cx,cy); x1,y1 = pt(r,a1,cx,cy)
    large = 1 if (a1-a0) % 360 > 180 else 0
    return f"M{x0:.2f} {y0:.2f} A{r} {r} 0 {large} 1 {x1:.2f} {y1:.2f}"
def txt(x,y,s,size,fill,fam="g",w=500,anchor="middle",ls=0,op=1):
    f = "SG" if fam=="g" else "JB"
    return f'<text x="{x}" y="{y}" font-family="{f}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}" letter-spacing="{ls}" opacity="{op}">{s}</text>'
HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" width="450" height="450" viewBox="0 0 450 450">
<defs>
<radialGradient id="bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#0A1418"/><stop offset="1" stop-color="#000"/></radialGradient>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="fb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00D0FC" stop-opacity=".35"/><stop offset="1" stop-color="#00D0FC" stop-opacity="0"/></linearGradient>
<linearGradient id="fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7062" stop-opacity=".35"/><stop offset="1" stop-color="#FF7062" stop-opacity="0"/></linearGradient>
<clipPath id="c"><circle cx="225" cy="225" r="225"/></clipPath>
</defs><g clip-path="url(#c)"><rect width="450" height="450" fill="url(#bg)"/>'''
TAIL = '</g></svg>'

def ticks(sides=True, r1=219, nums=False):
    o = []
    for i in range(60):
        a = i*6; major = i%5==0
        x0,y0 = pt(r1,a); x1,y1 = pt(r1-(11 if major else 5),a)
        col = T if major else M
        if sides and 0 < i < 30 and not major: col = R_
        if sides and i > 30 and not major: col = B
        op = .85 if major else .45
        o.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{col}" stroke-width="{1.6 if major else 1}" opacity="{op}" stroke-linecap="round"/>')
    return "".join(o)

def serie(n, base, amp, seed):
    random.seed(seed); v=[]; x=base
    for i in range(n):
        x = base + amp*math.sin(i/7.0+seed) + amp*.35*math.sin(i/2.3) ; v.append(x)
    return v

def chart(x,y,w,h, labels=True):
    o = [f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y+h}" stroke="{LINE}" />', f'<line x1="{x}" y1="{y+h}" x2="{x+w}" y2="{y+h}" stroke="{LINE}"/>']
    for k in range(1,4):
        yy = y + h*k/4; o.append(f'<line x1="{x}" y1="{yy}" x2="{x+w}" y2="{yy}" stroke="{LINE}" stroke-dasharray="2 4" opacity=".7"/>')
    for k in range(1,5):
        xx = x + w*k/5; o.append(f'<line x1="{xx}" y1="{y}" x2="{xx}" y2="{y+h}" stroke="{LINE}" stroke-dasharray="2 4" opacity=".5"/>')
    for vals, col, top, bot, gid in ((serie(60,336,6,1), R_, .08, .45, "fr"), (serie(60,118,3,2), B, .55, .92, "fb")):
        lo, hi = min(vals)-1, max(vals)+1
        pts = [(x + w*i/(len(vals)-1), y + h*(bot - (v-lo)/(hi-lo)*(bot-top))) for i,v in enumerate(vals)]
        d = "M" + " L".join(f"{a:.1f} {b:.1f}" for a,b in pts)
        o.append(f'<path d="{d} L{x+w} {y+h} L{x} {y+h} Z" fill="url(#{gid})" opacity=".55"/>')
        o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2" stroke-linejoin="round" filter="url(#glow)"/>')
        ex,ey = pts[-1]
        o.append(f'<circle cx="{ex}" cy="{ey}" r="3.6" fill="{col}" stroke="{T}" stroke-width="1.4" filter="url(#glow)"/>')
    if labels:
        o.append(txt(x-4, y+7, "353", 8.5, M, "m", 500, "end"))
        o.append(txt(x-4, y+h, "100", 8.5, M, "m", 500, "end"))
        o.append(txt(x+w/2, y+h+12, "−10 min", 8.5, M, "m", 500))
        o.append(txt(x+w, y+h+12, "AGORA", 8.5, M, "m", 500, "end"))
    return "".join(o)

# ---------------- A: HUD Manifold ----------------
def face_a():
    o=[HEAD, ticks()]
    o.append(f'<circle cx="191" cy="44" r="3" fill="{V}" filter="url(#glow)"/>')
    o.append(txt(232, 50, "10:08", 20, T, "m", 500))
    o.append(txt(225, 74, "MANIFOLD · R410A", 11, M, "g", 500, ls=2.2))
    for cx, col, k, v in ((140, B, "LP · BAIXA", "118"), (310, R_, "HP · ALTA", "336")):
        o.append(txt(cx, 104, k, 11.5, col, "g", 600, ls=2))
        o.append(f'<line x1="{cx-58}" y1="111" x2="{cx+58}" y2="111" stroke="{col}" opacity=".35"/>')
        o.append(f'<g filter="url(#glow)">{txt(cx, 176, v, 72, col, "g", 500, ls=-2)}</g>')
        o.append(txt(cx, 198, "psi", 12, M, "g", 500))
    o.append(f'<line x1="225" y1="112" x2="225" y2="190" stroke="{LINE}"/>')
    o.append(txt(225, 154, "Δ", 11, M, "g", 500))
    o.append(chart(96, 222, 262, 74))
    o.append(txt(358, 216, '<tspan fill="#00D0FC">●</tspan> LP  <tspan fill="#FF7062">●</tspan> HP · LIVE', 8.5, M, "m", 500, "end"))
    for cx, k, v, u, col in ((150, "SA", "5,4", "K", A), (225, "SR", "5,3", "K", "#B58CFF"), (300, "VÁCUO", "1.250", "µ", V)):
        o.append(txt(cx, 338, k, 10, col, "g", 600, ls=1.6))
        o.append(txt(cx, 362, f'{v}<tspan font-size="10" fill="{M}"> {u}</tspan>', 21, T, "g", 500))
    o.append(f'<line x1="188" y1="326" x2="188" y2="366" stroke="{LINE}"/><line x1="262" y1="326" x2="262" y2="366" stroke="{LINE}"/>')
    # barra do vácuo
    o.append(f'<rect x="175" y="386" width="100" height="3" rx="1.5" fill="{V}" opacity=".18"/><rect x="175" y="386" width="77" height="3" rx="1.5" fill="{V}" filter="url(#glow)"/>')
    o.append(txt(225, 404, "META 500 µ", 8, M, "m", 500, ls=1))
    o.append(TAIL); return "".join(o)

# ---------------- B: Manômetros (arcos com escala) ----------------
def gauge_arc(cx, cy, r, val, vmax, col, label, num, unit="psi", a0=-135, sweep=270, scale=None):
    o=[]
    o.append(f'<path d="{arc(r, a0, a0+sweep, cx, cy)}" fill="none" stroke="#1E2A2E" stroke-width="7" stroke-linecap="round"/>')
    frac = val/vmax
    o.append(f'<path d="{arc(r, a0, a0+sweep*frac, cx, cy)}" fill="none" stroke="{col}" stroke-width="7" stroke-linecap="round" filter="url(#glow)"/>')
    for i in range(0, 28):
        a = a0 + sweep*i/27; major = i % 9 == 0
        x0,y0 = pt(r-9, a, cx, cy); x1,y1 = pt(r-(15 if major else 12), a, cx, cy)
        o.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{T if major else M}" stroke-width="{1.3 if major else .8}" opacity="{.9 if major else .5}"/>')
    if scale:
        for i, s in enumerate(scale):
            a = a0 + sweep*i/(len(scale)-1); x,y = pt(r-24, a, cx, cy)
            o.append(txt(f"{x:.1f}", f"{y+3:.1f}", s, 8, M, "m", 500))
    o.append(txt(cx, cy-14, label, 11, col, "g", 600, ls=1.8))
    o.append(txt(cx, cy+16, num, 34, T, "g", 500, ls=-1))
    o.append(txt(cx, cy+32, unit, 10, M, "g", 500))
    return "".join(o)

def face_b():
    o=[HEAD, ticks(sides=True)]
    o.append(txt(225, 56, "10:08", 26, T, "g", 500))
    o.append(txt(225, 76, "R410A · AO VIVO", 10, M, "g", 500, ls=2))
    o.append(f'<circle cx="161" cy="72.5" r="2.6" fill="{V}" filter="url(#glow)"/>')
    o.append(gauge_arc(140, 168, 74, 118, 250, B, "LP · BAIXA", "118", scale=["0","","","250"]))
    o.append(gauge_arc(310, 168, 74, 336, 600, R_, "HP · ALTA", "336", scale=["0","","","600"]))
    rows = (("EV", "4,1 °C", B), ("CO", "43,3 °C", R_), ("SA", "5,4 K", A), ("SR", "5,3 K", "#B58CFF"))
    for i,(k,v,col) in enumerate(rows):
        cx = 162 if i%2==0 else 288; y = 288 + (i//2)*34
        o.append(txt(cx-50, y, k, 12, col, "g", 700, "start", 1.2))
        o.append(txt(cx+50, y, v, 17, T, "g", 500, "end"))
        o.append(f'<line x1="{cx-50}" y1="{y+10}" x2="{cx+50}" y2="{y+10}" stroke="{LINE}"/>')
    o.append(txt(225, 378, f'1.250<tspan font-size="11" fill="{M}"> µ</tspan>', 24, V, "g", 500))
    o.append(f'<rect x="175" y="390" width="100" height="3" rx="1.5" fill="{V}" opacity=".18"/><rect x="175" y="390" width="77" height="3" rx="1.5" fill="{V}" filter="url(#glow)"/>')
    o.append(txt(225, 410, "VÁCUO · META 500", 8, M, "m", 500, ls=1))
    o.append(TAIL); return "".join(o)

# ---------------- C: Manifold analógico (ponteiros) ----------------
def gauge_needle(cx, cy, r, val, vmax, col, label, num, scale, ring_col):
    o=[]
    a0, sweep = -135, 270
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r+6}" fill="#05090B" stroke="{ring_col}" stroke-width="2.2" opacity="1"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r+6}" fill="none" stroke="{ring_col}" stroke-width="6" opacity=".12"/>')
    for i in range(0, 41):
        a = a0 + sweep*i/40; major = i % 8 == 0; mid = i % 4 == 0
        x0,y0 = pt(r-1, a, cx, cy); x1,y1 = pt(r-(10 if major else 7 if mid else 4), a, cx, cy)
        o.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{T if major else M}" stroke-width="{1.4 if major else .8}" opacity="{.95 if major else .6}"/>')
    for i, s in enumerate(scale):
        a = a0 + sweep*i/(len(scale)-1); x,y = pt(r-20, a, cx, cy)
        o.append(txt(f"{x:.1f}", f"{y+3:.1f}", s, 8, M, "m", 500))
    o.append(f'<path d="{arc(r+1, a0, a0+sweep*val/vmax, cx, cy)}" fill="none" stroke="{col}" stroke-width="3" stroke-linecap="round" filter="url(#glow)"/>')
    a = a0 + sweep*val/vmax
    nx,ny = pt(r-6, a, cx, cy); bx,by = pt(10, a+180, cx, cy)
    o.append(f'<line x1="{bx:.1f}" y1="{by:.1f}" x2="{nx:.1f}" y2="{ny:.1f}" stroke="{col}" stroke-width="2.6" stroke-linecap="round" filter="url(#glow)"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="5" fill="#0B1316" stroke="{col}" stroke-width="2"/>')
    o.append(txt(cx, cy+r*0.40, label, 8.5, col, "g", 700, ls=1.6))
    o.append(txt(cx, cy+r*0.68, num, 22, T, "g", 500))
    return "".join(o)

def face_c():
    o=[HEAD, ticks(sides=False)]
    o.append(txt(225, 54, "10:08", 22, T, "m", 500))
    o.append(txt(225, 72, "R410A", 10, B, "g", 600, ls=2.4))
    o.append(gauge_needle(138, 178, 70, 118, 250, B, "LP · psi", "118", ["0","","125","","250"], B))
    o.append(gauge_needle(312, 178, 70, 336, 600, R_, "HP · psi", "336", ["0","","300","","600"], R_))
    o.append(chart(110, 272, 230, 52, labels=False))
    for cx, k, v, u, col in ((150, "SA", "5,4", "K", A), (225, "VÁCUO", "1.250", "µ", V), (300, "SR", "5,3", "K", "#B58CFF")):
        o.append(txt(cx, 352, k, 9.5, col, "g", 600, ls=1.6))
        o.append(txt(cx, 375, f'{v}<tspan font-size="10" fill="{M}"> {u}</tspan>', 20, T, "g", 500))
    o.append(TAIL); return "".join(o)

for nome, f in (("a", face_a), ("b", face_b), ("c", face_c)):
    (Path(__file__).parent / f"face-{nome}.svg").write_text(f(), encoding="utf-8")
