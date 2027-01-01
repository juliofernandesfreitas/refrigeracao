"""Deriva o pacote 3.1 da sessão cega da F2-RB-3 do ZIP do pacote 3, trocando só os arquivos operacionais.

Os demais saem do ZIP original, byte a byte: o conteúdo científico não é montado de novo.
Uso: python3 tools/bcct/sessao-cega/f2-rb-3-v3.1/derivar.py --base F2-RB-3-sessao-cega-v3.zip --saida PASTA --commit SHA [--teste]
"""
import argparse
import hashlib
import io
import json
import subprocess
import sys
import zipfile
from pathlib import Path

AQUI = 'tools/bcct/sessao-cega/f2-rb-3-v3.1'
NOME = 'F2-RB-3-sessao-cega-v3.1'
SHA_DO_3 = '2a57406e5beea9c30de53b225231993ba05eb9656cf15fa7b094951c436fb80d'
TROCADOS = ['LEIA-ME.md', 'comum.ps1', 'devolver.ps1', 'iniciar.ps1']


def git(*a):
    return subprocess.run(['git', *a], check=True, capture_output=True).stdout


def sha(b):
    return hashlib.sha256(b).hexdigest()


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--base', type=Path, required=True)
    p.add_argument('--saida', type=Path, required=True)
    p.add_argument('--commit', required=True)
    p.add_argument('--teste', action='store_true', help='aceita um pacote 3 montado sem as fontes')
    o = p.parse_args()
    base = o.base.read_bytes()
    if sha(base) != SHA_DO_3 and not o.teste:
        sys.exit('a base não é o pacote 3 original')
    commit = git('rev-parse', o.commit).decode().strip()
    with zipfile.ZipFile(io.BytesIO(base)) as z:
        arq = {n.split('/', 1)[1]: z.read(n) for n in z.namelist()}
    manifesto = json.loads(arq.pop('MANIFESTO.json'))
    for a in manifesto['arquivos']:
        if sha(arq[a['caminho']]) != a['sha256']:
            sys.exit(f"{a['caminho']} não confere com o manifesto do pacote 3")
    mudancas = []
    for a in manifesto['arquivos']:
        if a['caminho'] not in TROCADOS:
            continue
        novo = git('show', f"{commit}:{AQUI}/{a['caminho']}")
        mudancas.append({'caminho': a['caminho'], 'sha256_no_pacote_3': a['sha256'], 'sha256': sha(novo)})
        arq[a['caminho']] = novo
        a.update(bytes=len(novo), sha256=sha(novo), origem={'tipo': 'cópia', 'commit': commit, 'arquivo': f"{AQUI}/{a['caminho']}"})
    if [m['caminho'] for m in mudancas] != sorted(TROCADOS) or any(m['sha256'] == m['sha256_no_pacote_3'] for m in mudancas):
        sys.exit('a lista de arquivos trocados não confere')
    # A mesma conferência de vazamento do montador do pacote 3, no conjunto final.
    fonte = Path(__file__).parents[1] / 'f2-rb-3-v3' / 'montar.py'
    texto = fonte.read_text('utf8')
    corte = texto.rindex('\nmain()')
    modulo = {'__name__': 'montador_do_pacote_3', '__file__': str(fonte)}
    exec(compile(texto[:corte], str(fonte), 'exec'), modulo)
    manifesto['pacote'] = NOME + (' (TESTE, sem fontes)' if o.teste else '')
    manifesto['anteriores']['F2-RB-3-sessao-cega-v3.zip'] = sha(base)
    manifesto['commits_de_origem']['ajuste_operacional'] = commit
    manifesto['ajuste_operacional'] = {'o_que': 'modelo e esforço fixados, valores em comum.ps1', 'arquivos_trocados': mudancas}
    manifesto['conferencias'] = modulo['conferir'](arq)
    texto = (json.dumps(manifesto, ensure_ascii=False, indent=1) + '\n').encode('utf8')
    o.saida.mkdir(parents=True, exist_ok=True)
    (o.saida / 'MANIFESTO.json').write_bytes(texto)
    destino = o.saida / (NOME + ('-teste' if o.teste else '') + '.zip')
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for c, dados in sorted({**arq, 'MANIFESTO.json': texto}.items()):
            i = zipfile.ZipInfo(f'F2-RB-3-cego-v3.1/{c}', (2026, 1, 1, 0, 0, 0))
            i.create_system, i.compress_type, i.external_attr = 3, zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(i, dados)
    print(f'{len(arq)} arquivos, {len(mudancas)} trocados')
    print(sha(destino.read_bytes()), destino.name, destino.stat().st_size)


main()
