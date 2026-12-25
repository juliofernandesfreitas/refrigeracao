"""Gera as saídas de um equipamento a partir da geometria OCCT.

uso: python gerar.py malhas <vista> <theta> [pasta]     (entrada do Blender)
     python gerar.py interferencias [passo_graus]       (verificação sobre um giro)
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nucleo
from compressor import mtz80

SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'saida')

# Uniões por construção (peças que se atravessam porque uma é fixada dentro da outra).
FIXACOES = ()


def malhas(vista, theta, pasta=SAIDA):
    os.makedirs(pasta, exist_ok=True)
    m = mtz80.montar()
    anc = {k: (p.x, p.y, p.z) for k, p in mtz80.ancoras(m, theta).items()}
    extra = {'vista': vista, 'theta': theta, 'ancoras': anc, 'setores': mtz80.SETORES, 'trajetos': m.trajetos, 'juntas': m.juntas,
             'parametros': {k: {'valor': v[0], 'origem': v[1], 'nota': v[2]} for k, v in m.parametros.items()}}
    nome = os.path.join(pasta, f'{vista}_{int(theta):03d}')
    lista = nucleo.exportar_malhas(m, mtz80.poses(m, theta), mtz80.cortes_da_vista(m, vista), nome, extra)
    print('malhas', nome, len(lista), 'pecas')


def interferencias(passo=15):
    m = mtz80.montar()
    invalidos = [p.id for p in m.pecas.values() if not p.solido.isValid()]
    print('solidos:', len(m.pecas), 'invalidos:', invalidos)
    achados = nucleo.interferencias(m, lambda t: mtz80.poses(m, t), range(0, 360, passo), FIXACOES)
    for (a, b), (vol, th) in sorted(achados.items(), key=lambda x: -x[1][0]):
        print(f'{vol:10.1f} mm3  theta={th:3d}  {a}  x  {b}')
    print('pares com volume comum:', len(achados))


if __name__ == '__main__':
    t0 = time.time()
    if sys.argv[1] == 'malhas':
        malhas(sys.argv[2], float(sys.argv[3]), *sys.argv[4:5])
    else:
        interferencias(int(sys.argv[2]) if len(sys.argv) > 2 else 15)
    print(f'{time.time() - t0:.0f} s')
