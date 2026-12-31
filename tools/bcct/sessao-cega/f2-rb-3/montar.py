#!/usr/bin/env python3
"""Monta o pacote da sessão cega da F2-RB-3 (BCCT-16 §8). Mesmo commit e mesmos PDFs dão o mesmo ZIP.

Uso, na raiz do repositório:
  python3 tools/bcct/sessao-cega/f2-rb-3/montar.py --pdfs PASTA --saida PASTA --commit COMMIT_DESTES_ARQUIVOS

PASTA dos PDFs: um arquivo por fonte, com o nome da ficha (NIST-IR-7350-2006.pdf…). O hash é conferido com o da ficha.
Precisa de pdftotext (poppler) e PyYAML. Nada do repositório entra sem estar na lista abaixo.
"""
import argparse, csv, hashlib, io, json, re, subprocess, sys, zipfile
from pathlib import Path
import yaml

ENTREGA = '1b680c4bd42c3564459cb125ec44de8cc6599f4f'  # PR #175, tabela v1 e fichas
BASE = 'f5e45c6f3ee732986cc1b0540d2a97bb2556a4b3'     # bcct/r-integracao: contrato C3 e grandezas
AQUI = 'tools/bcct/sessao-cega/f2-rb-3'
TABELA = 'tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml'
REVISAO = 'docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md'
CONTRATOS = 'tools/bcct/bancada/contratos'
# ficha: (diferença entre página do PDF e página impressa, páginas impressas úteis)
FONTES = {
    'NIST-IR-7350-2006': (17, 'p. 8 a 19: máquina, instrumentos, falhas impostas e condições (Tabela 3.1, incertezas, p. 11; Tabela 3.3, p. 19); p. 72 a 75: instrumentos; p. 92 a 158: Apêndice D, dados dos ensaios (sem falha na #05, p. 94)'),
    'NIST-SP-1087-2008': (12, 'p. 11: incertezas; p. 15: variação em regime; p. 40 e 41: Tabelas 5.1 e 5.2, sentidos por configuração e zona; p. 52 a 58: limites de caso neutro (Tabela 5.8, p. 58); p. 76: falhas mal diagnosticadas'),
    'DU-DOMANSKI-PAYNE-2016': (0, 'p. 5 e 6: definição das falhas; p. 11 a 16: comparação entre sistemas; p. 23 a 25: Tabelas 1 a 4'),
    'HU-YUILL-2021': (0, 'p. 5 a 9: aparato, incertezas (Tabela 1), condições e intensidades (Tabelas 2 e 3); p. 16 a 22: resíduos por falha (§3.6, Tabela 5 e figuras)'),
    'NIST-SP-811-2008': (12, 'p. 45 a 69: Apêndice B, fatores de conversão'),
}
GRANDEZAS = ['GRZ-0001', 'GRZ-0002', 'GRZ-0013', 'GRZ-0014', 'GRZ-0017', 'GRZ-0018', 'GRZ-0019', 'GRZ-0020', 'GRZ-0021']

# Achado conhecido da conferência de vazamento, com o motivo de ficar.
EXPLICADOS_CHAVES = {('sessao/regras/fontes/NIST-IR-7350-2006.yaml', 'CAU-000')}
EXPLICADOS = 'A ficha do NISTIR 7350 cita o registro causal CAU-0001 ao apontar uma frase contraditória da p. 47 do próprio relatório. Não traz regra nem sentido do diagnóstico do app.'


def git(*a, bruto=False):
    r = subprocess.run(['git', *a], check=True, capture_output=True).stdout
    return r if bruto else r.decode('utf8')


def do_git(commit, caminho):
    return git('show', f'{commit}:{caminho}', bruto=True)


def ensaios(paginas):
    """Os ensaios do Apêndice D: dois por página, em colunas."""
    achados = []
    for i, pagina in enumerate(paginas):
        n = len(re.findall('FAULT TEST SUMMARY', pagina))
        if not n:
            continue
        colunas, secao = [{} for _ in range(n)], ''
        tipo = re.findall(r'FAULT TYPE: (.*?)(?:\s{3,}|\n)', pagina)
        cond = re.findall(r'CONDITION #: (\d+)', pagina)
        nivel = re.findall(r'FAULT LEVEL \[%\]:\s*([-\d.]+)', pagina)
        if not len(tipo) == len(cond) == len(nivel) == n:
            sys.exit(f'página {i + 1}: cabeçalho incompleto')
        for linha in pagina.split('\n'):
            m = re.match(r'\s*\((INDOOR UNIT|OUTDOOR UNIT|OVERALL PERFORMANCE|EVAPORATOR|CONDENSER|LIQUID LINE AND TXV|COMPRESSOR)\)', linha)
            if m:
                secao = m[1]
                continue
            if linha.strip().startswith('RUNNING'):
                secao = 'RUNNING CONDITIONS'
            for k, (nome, valor) in enumerate(re.findall(r'([A-Za-z][^:]*?\([^:]*?\)):\s*(-?[\d.]+)', linha)[:n]):
                colunas[k][f"{secao} | {re.sub(r' +', ' ', nome.split('  ')[-1].strip())}"] = valor
        for k in range(n):
            achados.append({'pagina': i + 1 - 17, 'pagina_do_pdf': i + 1, 'tipo': tipo[k].strip(), 'condicao': cond[k], 'nivel_percentual': nivel[k], 'campos': colunas[k]})
    return achados


def trecho(codigo, inicio, fim):
    a = codigo.index(inicio)
    return codigo[a:codigo.index(fim, a)].rstrip()


def vazamentos(arquivos):
    """Termos do diagnóstico do app nos textos do pacote. Lê o diagnóstico aqui, e nada dele vai para o pacote."""
    motor = do_git(BASE, 'src/core/diagnostico.ts').decode('utf8')
    # Só termos próprios do app: palavra comum da área (“compressor”, “falha”) aparece em qualquer texto técnico.
    termos = {t for t in re.findall(r"'([a-z]+(?:_[a-z]+)+)'", motor)}
    termos |= {t for t in re.findall(r"(?:nome|titulo|texto|causa|teste): '([^']+)'", motor) if len(t.split()) >= 2}
    termos |= {t for t in re.findall(r'\b[a-zA-Z]+\b', motor) if len(t) >= 5 and re.search('[a-z][A-Z]', t)}
    termos |= {t for t in re.findall(r"'([^'\n]{25,})'", motor)}
    termos |= {'pBaixa', 'pAlta', 'diagnostico.ts', 'ACH-01', 'DIA-00', 'regras-em-uso', 'F-001', 'RIN-0001', 'CAU-000'}
    achados = []
    for caminho, dados in arquivos.items():
        # Texto e PDF das fontes são de terceiros e não conhecem o app.
        if caminho.startswith('sessao/fontes/') or not caminho.startswith('sessao/'):
            continue
        texto = dados.decode('utf8')
        achados += [(caminho, t) for t in sorted(termos) if re.search(rf'(?<!\w){re.escape(t)}', texto, 0 if re.search('[a-z][A-Z]', t) else re.I)]
    return len(termos), achados


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pdfs', required=True, type=Path)
    ap.add_argument('--saida', required=True, type=Path)
    ap.add_argument('--commit', required=True)
    o = ap.parse_args()
    commit = git('rev-parse', '--verify', f'{o.commit}^{{commit}}').strip()
    arq, origem = {}, {}

    def por(destino, dados, de):
        arq[destino] = dados if isinstance(dados, bytes) else dados.encode('utf8')
        origem[destino] = de

    def copia(destino, c, caminho):
        por(destino, do_git(c, caminho), {'tipo': 'cópia', 'commit': c, 'arquivo': caminho})

    for nome in ('LEIA-ME.md', 'iniciar.ps1', 'devolver.ps1'):
        copia(nome, commit, f'{AQUI}/{nome}')
    copia('sessao/TAREFA.md', commit, f'{AQUI}/TAREFA.md')

    # Fontes: PDF conferido com o hash da ficha, e o texto de cada página.
    indice = ['# Páginas úteis de cada fonte', '', 'Texto em `fontes/<ficha>/pNNN.txt`, com o número da página **do PDF**. Cite sempre a página **impressa**.', '']
    paginas_7350 = None
    for ficha, (salto, uteis) in FONTES.items():
        copia(f'sessao/regras/fontes/{ficha}.yaml', ENTREGA, f'bcct/fontes/{ficha}.yaml')
        dados = yaml.safe_load(arq[f'sessao/regras/fontes/{ficha}.yaml'])
        pdf = o.pdfs / f'{ficha}.pdf'
        bruto = pdf.read_bytes()
        if hashlib.sha256(bruto).hexdigest() != dados['hash_original']:
            sys.exit(f'{pdf}: hash diferente do da ficha')
        de = {'tipo': 'fonte', 'url': dados['identificadores']['url']}
        por(f'sessao/fontes/{ficha}.pdf', bruto, de)
        paginas = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], check=True, capture_output=True).stdout.decode('utf8', 'replace').split('\f')
        paginas = paginas[:-1] if not paginas[-1].strip() else paginas
        if ficha == 'NIST-IR-7350-2006':
            paginas_7350 = paginas
        for i, t in enumerate(paginas):
            por(f'sessao/fontes/{ficha}/p{i + 1:03d}.txt', t, {'tipo': 'texto extraído', 'de': f'sessao/fontes/{ficha}.pdf', 'pagina_do_pdf': i + 1})
        indice += [f'## {ficha}', '', f'- {len(paginas)} páginas. Página impressa = página do PDF' + (f' − {salto}.' if salto else '.'), f'- {uteis}.', '']
    gerado = {'tipo': 'gerado', 'por': f'{AQUI}/montar.py', 'commit': commit}
    por('sessao/INDICE.md', '\n'.join(indice), gerado)

    # Regras: esquema, trechos do validador e grandezas.
    copia('sessao/regras/tabela-de-sentidos.schema.json', BASE, f'{CONTRATOS}/tabela-de-sentidos.schema.json')
    copia('sessao/regras/comum.schema.json', BASE, f'{CONTRATOS}/comum.schema.json')
    codigo = do_git(BASE, 'tools/bcct/bancada/contratos.ts').decode('utf8')
    regra = trecho(codigo, '/** Forma comparável', '// -----')
    por('sessao/regras/regras-c3.md', f"""# Regras do validador para a tabela (contrato C3)

Além do esquema, o validador executa o trecho abaixo. `x.fontes` confere se cada `ref` tem ficha em `regras/fontes/`. As fichas daqui são as que você pode citar; se precisar de outra, registre em `saida/ajustes-f2-rb-3.md`.

- Versão 2 exige `substitui` com a versão 1 e o motivo.
- `ferramenta` e `modelo` preenchidos quando o autor é IA; sem saber o modelo, “não exposto pelo ambiente”.
- `unidade` da magnitude igual à do indicador, com base absoluta; “1”, com base relativa.

```ts
{regra}
```
""", {**gerado, 'de': [f'{BASE}:tools/bcct/bancada/contratos.ts']})
    for g in GRANDEZAS:
        caminho = next(l for l in git('ls-tree', '--name-only', BASE, 'bcct/grandezas/').split('\n') if g in l)
        copia(f'sessao/regras/grandezas/{Path(caminho).name}', BASE, caminho)

    # Dados: tabela v1, resumo, máquina sem falha e ensaios.
    tabela = yaml.load(do_git(ENTREGA, TABELA), Loader=yaml.BaseLoader)
    de_tabela = {**gerado, 'de': [f'{ENTREGA}:{TABELA}']}
    # BaseLoader lê tudo como texto; só estes campos são de outro tipo no esquema.
    tabela['versao'], tabela['ficticio'], tabela['substitui'] = int(tabela['versao']), tabela['ficticio'] == 'true', None
    for l in tabela['linhas']:
        if l['magnitude'] in ('null', '', '~'):
            l['magnitude'] = None
    if tabela != json.loads(json.dumps(yaml.safe_load(do_git(ENTREGA, TABELA)), default=str)):
        sys.exit('a tabela v1 mudou na conversão para JSON')
    por('sessao/dados/tabela-v1.json', json.dumps(tabela, ensure_ascii=False, indent=1) + '\n', de_tabela)
    t = io.StringIO()
    w = csv.writer(t, delimiter=';', lineterminator='\n')
    w.writerow(['linha', 'falha', 'expansao', 'severidade', 'indicador', 'sentido', 'magnitude', 'unidade', 'tolerancia', 'fontes', 'busca_contraria', 'nota_contraria'])
    for i, l in enumerate(tabela['linhas']):
        m = l['magnitude'] or {}
        w.writerow([i, l['falha'], l['condicoes']['expansao'], l['condicoes']['severidade'], l['indicador'], l['sentido'], m.get('valor', ''), m.get('unidade', ''), (m.get('tolerancia') or {}).get('valor', ''),
                    ' | '.join(f"{f['ref']}: {f['local']}" for f in l['fontes']), l['evidencia_contraria']['busca'], l['evidencia_contraria'].get('nota', '')])
    por('sessao/dados/tabela-v1-resumo.csv', t.getvalue(), de_tabela)
    maquina = re.search(r'```yaml\n(.*?)```', do_git(ENTREGA, REVISAO).decode('utf8'), re.S)[1]
    por('sessao/dados/maquina-sem-falha.yaml', maquina, {**gerado, 'de': [f'{ENTREGA}:{REVISAO}, bloco yaml do item 7']})
    e = ensaios(paginas_7350)
    por('sessao/dados/ensaios.json', json.dumps(e, ensure_ascii=False, indent=1) + '\n', {**gerado, 'de': ['sessao/fontes/NIST-IR-7350-2006.pdf, Apêndice D']})
    copia('sessao/dados/LEIA.md', commit, f'{AQUI}/DADOS.md')
    por('sessao/saida/LEIA.md', 'Escreva aqui os três arquivos pedidos em `TAREFA.md`.\n', gerado)

    n, achados = vazamentos(arq)
    manifesto = {
        'pacote': 'F2-RB-3, sessão cega', 'commits_de_origem': {'entrega_da_tabela_v1': ENTREGA, 'contrato_e_grandezas': BASE, 'tarefa_scripts_e_montador': commit},
        'conferencia_de_vazamento': {'termos_do_diagnostico_procurados': n, 'encontrados': [{'arquivo': a, 'termo': b} for a, b in achados], 'explicacao': EXPLICADOS},
        'arquivos': [{'caminho': c, 'bytes': len(arq[c]), 'sha256': hashlib.sha256(arq[c]).hexdigest(), 'origem': origem[c]} for c in sorted(arq)],
    }
    if {tuple(a) for a in achados} - set(EXPLICADOS_CHAVES):
        sys.exit(f'termo do diagnóstico no pacote: {achados}')
    o.saida.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(manifesto, ensure_ascii=False, indent=1) + '\n'
    (o.saida / 'MANIFESTO.json').write_text(texto, encoding='utf8')
    destino = o.saida / 'F2-RB-3-sessao-cega.zip'
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for c, dados in sorted({**arq, 'MANIFESTO.json': texto.encode('utf8')}.items()):
            i = zipfile.ZipInfo(f'F2-RB-3-cego/{c}', (2026, 1, 1, 0, 0, 0))
            i.compress_type, i.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(i, dados)
    print(f'{len(arq)} arquivos, {len(e)} ensaios, {len(tabela["linhas"])} linhas na v1')
    print(f'termos procurados: {n}; encontrados: {achados or "nenhum"}')
    print(hashlib.sha256(destino.read_bytes()).hexdigest(), destino.name, destino.stat().st_size)


main()
