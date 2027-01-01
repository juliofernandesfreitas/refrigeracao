#!/usr/bin/env python3
"""Monta o pacote 3 da sessão cega da F2-RB-3 (BCCT-16 §8). Os pacotes 1 e 2 continuam em ../f2-rb-3 e ../f2-rb-3-v2.

Uso, na raiz do repositório:
  python3 tools/bcct/sessao-cega/f2-rb-3-v3/montar.py --pdfs PASTA --saida PASTA --commit COMMIT_DESTES_ARQUIVOS
  python3 …/montar.py --sem-fontes --saida PASTA --commit HEAD     só para testar os scripts; não serve para a tarefa

PASTA dos PDFs: um arquivo por fonte, com o nome da ficha. O hash é conferido com o da ficha.
`sessao/` é o que a sessão vê na fase 1. `lacre/` é copiado para lá na fase 2, depois de o critério ser registrado.
"""
import argparse, csv, hashlib, io, json, re, subprocess, sys, zipfile
from pathlib import Path
import yaml

ENTREGA = '1b680c4bd42c3564459cb125ec44de8cc6599f4f'  # PR #175, tabela v1 e fichas
BASE = 'f5e45c6f3ee732986cc1b0540d2a97bb2556a4b3'     # bcct/r-integracao: contrato C3 e grandezas
AQUI = 'tools/bcct/sessao-cega/f2-rb-3-v3'
TABELA = 'tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml'
REVISAO = 'docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md'
CONTRATOS = 'tools/bcct/bancada/contratos'
NOME = 'F2-RB-3-sessao-cega-v3'


def faixas(*f):
    return {n for a, b in f for n in range(a, b + 1)}


# ficha: (diferença entre página do PDF e impressa, páginas do PDF que vão na fase 1)
# Fase 1: método, instrumentos, incerteza, regime permanente e operação sem falha.
# Fase 2: resumo, revisão bibliográfica, sentidos por falha, resultados com falha, conclusões e dados brutos.
FONTES = {
    'NIST-IR-7350-2006': (17, faixas((7, 17), (25, 45), (89, 93))),
    'NIST-SP-1087-2008': (12, faixas((6, 12), (20, 32), (40, 50), (63, 70))),
    'DU-DOMANSKI-PAYNE-2016': (0, faixas((5, 8))),
    'HU-YUILL-2021': (0, faixas((5, 8))),
    'NIST-SP-811-2008': (12, faixas((1, 90))),
    'JCGM-100-2008': (12, faixas((1, 134))),
}
GRANDEZAS = ['GRZ-0001', 'GRZ-0002', 'GRZ-0013', 'GRZ-0014', 'GRZ-0017', 'GRZ-0018', 'GRZ-0019', 'GRZ-0020', 'GRZ-0021']
# Da ficha vai só o que identifica a fonte. Avaliação, aplicabilidade e histórico foram escritos para este projeto:
# citam tarefas internas e, em alguns casos, adiantam a resposta.
DA_FICHA = ['id', 'tipo', 'titulo', 'edicao', 'autor_ou_editor', 'ano', 'identificadores', 'hash_original', 'situacao']
DA_GRANDEZA = ['id', 'titulo', 'simbolo', 'dimensao', 'unidade_si', 'unidades_aceitas', 'notas']
REMENDOS = {
    # Uma frase da ficha do NISTIR 7350 apontava para um registro interno. A observação sobre a p. 47 fica.
    'observacao': ' Registrado como pendência da CAU-0001.',
    'limitacao': 'Tabela construída de forma independente, sem leitura de ',
    'maquina': ' (contratos.md, seção Pendências de GRZ)',
}


def git(*a, bruto=False):
    r = subprocess.run(['git', *a], check=True, capture_output=True).stdout
    return r if bruto else r.decode('utf8')


def do_git(commit, caminho):
    return git('show', f'{commit}:{caminho}', bruto=True)


def em_yaml(o):
    return yaml.safe_dump(o, allow_unicode=True, sort_keys=False, width=110)


def unica(texto, pedaco):
    if texto.count(pedaco) != 1:
        sys.exit(f'esperava uma vez, achei {texto.count(pedaco)}: {pedaco}')
    return pedaco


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


def sem_comentarios_internos(esquema):
    """Tira do esquema as descrições que falam do projeto; as regras não mudam."""
    def limpar(o):
        if isinstance(o, dict):
            return {k: limpar(v) for k, v in o.items() if not (k in ('title', 'description') and isinstance(v, str) and INTERNOS.search(v))}
        return [limpar(v) for v in o] if isinstance(o, list) else o
    return json.dumps(limpar(json.loads(esquema)), ensure_ascii=False, indent=2) + '\n'


# Referência interna: registro, tarefa, documento ou pasta do projeto, e quem trabalhou nele.
INTERNOS = re.compile(
    r'\b(?:CAU|RIN|CV|EQ|MOD|PRP|CPT|OPO|EXP|FUN|CST|ACH|LAC|PQ|VAL|RSV|DIA|TER|CIC|SIM|CTE|PB|TX|BCCT)-\d'
    r'|\bF\d-R[AB]\b|\bR-[AB]\b|\bBCCT\b|(?<![\w/])(?:src|docs|tests|tools|bcct)/|\b(?:bancada|motor|app)\b|contratos\.(?:ts|md)|DONOS'
    r'|Antigravity|Codex|ChatGPT|Júlio|integradora|etapa [JKLR]\b|\bitem \d', re.I)
# O que fica, com o motivo.
INTERNOS_ACEITOS = {
    **{(f'sessao/regras/{n}.schema.json', t): 'endereço $id ou $ref do esquema' for n in ('comum', 'tabela-de-sentidos', 'definicoes') for t in ('bcct', 'bancada')},
    ('lacre/TAREFA-2.md', 'R-B'): 'valor obrigatório do campo autor.frente',
    ('lacre/dados/tabela-v1.json', 'R-B'): 'campo autor.frente da v1',
    ('lacre/dados/tabela-v1.json', 'Antigravity'): 'campo autor.ferramenta da v1',
    ('lacre/dados/tabela-v1.json', 'item 7'): 'nome da máquina sem falha, repetido em referencia_sem_falha',
    ('lacre/dados/maquina-sem-falha.yaml', 'R-B'): 'campo autor.frente',
    ('lacre/dados/maquina-sem-falha.yaml', 'Antigravity'): 'campo autor.ferramenta',
}
# Pista da resposta, só nos textos escritos para a sessão: linhas, números e origens que ela precisa achar sozinha.
PISTAS = re.compile(
    r'orif[ií]cio|\bFXO\b|\bCVL\b|\bLL\b|Breuker|Braun|Domanski|Yuill|sobrecarga|subcarga|condens|evapora|suc[çc][ãa]o|descarga|restri[çc][ãa]o|compressor|pot[êe]ncia'
    r'|\b(?:16|17|28|48|dezesseis|dezessete|vinte e oito|quarenta e oito)\b|Tabela \d|p\. ?\d|\d ?%|satura[çc]|capacidade|\bCOP\b|\bDTD\b|\bCTOA\b|#0\d', re.I)
DE_USO = ['LEIA-ME.md', 'comum.ps1', 'preteste.ps1', 'iniciar.ps1', 'devolver.ps1']
DA_TAREFA = ['sessao/TAREFA-1.md', 'sessao/INDICE.md', 'sessao/saida/LEIA.md', 'sessao/regras/regras-c3.md', 'lacre/TAREFA-2.md', 'lacre/dados/LEIA.md', *DE_USO]
# A seção de método da fase 1 fala de saturação e de mistura em geral; as demais pistas continuam proibidas nela.
SO_NO_METODO = re.compile(r'satura[çc]', re.I)


def termos_do_app():
    """Termos próprios do diagnóstico. Lê o diagnóstico aqui, e nada dele vai para o pacote."""
    motor = do_git(BASE, 'src/core/diagnostico.ts').decode('utf8')
    t = {x for x in re.findall(r"'([a-z]+(?:_[a-z]+)+)'", motor)}
    t |= {x for x in re.findall(r"(?:nome|titulo|texto|causa|teste): '([^']+)'", motor) if len(x.split()) >= 2}
    t |= {x for x in re.findall(r'\b[a-zA-Z]+\b', motor) if len(x) >= 5 and re.search('[a-z][A-Z]', x)}
    t |= {x for x in re.findall(r"'([^'\n]{25,})'", motor)}
    return t | {'pBaixa', 'pAlta', 'diagnostico.ts', 'regras-em-uso'}


def conferir(arq):
    nossos = {c: d.decode('utf8') for c, d in arq.items() if not re.match(r'(?:sessao|lacre)/fontes/', c)}
    visiveis = {c: t for c, t in nossos.items() if c.startswith(('sessao/', 'lacre/'))}
    termos = termos_do_app()
    app = sorted((c, t) for c, x in visiveis.items() for t in termos if re.search(rf'(?<!\w){re.escape(t)}', x, 0 if re.search('[a-z][A-Z]', t) else re.I))
    internos = sorted({(c, m[0]) for c, x in visiveis.items() for m in INTERNOS.finditer(x)})
    pistas = sorted({(c, m[0]) for c in DA_TAREFA for m in PISTAS.finditer(re.sub(r'(?m)^\|.*$', '', nossos[c]) if c.endswith('INDICE.md') else nossos[c]) if not (c == 'sessao/TAREFA-1.md' and SO_NO_METODO.match(m[0]))})
    sobra = [i for i in internos if i not in INTERNOS_ACEITOS]
    if app or sobra or pistas:
        sys.exit(f'pacote recusado\n termos do app: {app}\n referências internas: {sobra}\n pistas da resposta: {pistas}')
    return {
        'termos_do_diagnostico_do_app': {'procurados': len(termos), 'encontrados': 0},
        'referencias_internas': {'encontradas_sem_explicacao': 0, 'aceitas': [{'arquivo': a, 'texto': b, 'motivo': INTERNOS_ACEITOS[a, b]} for a, b in internos]},
        'pistas_da_resposta_nos_textos_da_tarefa': {'arquivos_conferidos': DA_TAREFA, 'encontradas': 0},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pdfs', type=Path)
    ap.add_argument('--sem-fontes', action='store_true')
    ap.add_argument('--saida', required=True, type=Path)
    ap.add_argument('--commit', required=True)
    o = ap.parse_args()
    if bool(o.pdfs) == o.sem_fontes:
        sys.exit('use --pdfs ou --sem-fontes')
    commit = git('rev-parse', '--verify', f'{o.commit}^{{commit}}').strip()
    arq, origem, mudancas = {}, {}, []

    def por(destino, dados, de):
        arq[destino] = dados if isinstance(dados, bytes) else dados.encode('utf8')
        origem[destino] = de

    def copia(destino, c, caminho):
        por(destino, do_git(c, caminho), {'tipo': 'cópia', 'commit': c, 'arquivo': caminho})

    def transformado(destino, dados, c, caminho, mudanca):
        por(destino, dados, {'tipo': 'transformado', 'commit': c, 'arquivo': caminho, 'mudanca': mudanca})

    for nome in DE_USO:
        copia(nome, commit, f'{AQUI}/{nome}')
    copia('sessao/TAREFA-1.md', commit, f'{AQUI}/TAREFA-1.md')
    copia('lacre/TAREFA-2.md', commit, f'{AQUI}/TAREFA-2.md')
    copia('lacre/dados/LEIA.md', commit, f'{AQUI}/DADOS.md')
    gerado = {'tipo': 'gerado', 'por': f'{AQUI}/montar.py', 'commit': commit}

    # Fontes.
    indice = ['# Páginas das fontes', '', 'Texto em `fontes/<fonte>/pNNN.txt`, com o número da página **do PDF**. Cite sempre a página **impressa**.', '',
              'Na fase 1 estão as páginas de método, instrumentos, incerteza, regime permanente e operação sem falha. Resumo, revisão bibliográfica, sentidos por falha, resultados, conclusões, dados brutos e os PDFs chegam na fase 2.', '',
              '| Fonte | Página impressa | Páginas do PDF na fase 1 | Total |', '|---|---|---|---|']
    for ficha, (salto, fase1) in FONTES.items():
        f = yaml.safe_load(do_git(ENTREGA, f'bcct/fontes/{ficha}.yaml'))
        transformado(f'sessao/regras/fontes/{ficha}.yaml', em_yaml({k: f[k] for k in DA_FICHA if k in f}), ENTREGA, f'bcct/fontes/{ficha}.yaml', 'só os campos que identificam a fonte: ' + ', '.join(k for k in DA_FICHA if k in f))
        if f.get('observacoes'):
            texto = f['observacoes'].replace(unica(f['observacoes'], REMENDOS['observacao']), '')
            transformado(f'lacre/regras/fontes/{ficha}-observacao.yaml', em_yaml({'id': ficha, 'observacoes': texto}), ENTREGA, f'bcct/fontes/{ficha}.yaml', f'campo observacoes, sem a frase “{REMENDOS["observacao"].strip()}”')
        if o.sem_fontes:
            continue
        pdf = o.pdfs / f'{ficha}.pdf'
        bruto = pdf.read_bytes()
        if hashlib.sha256(bruto).hexdigest() != f['hash_original']:
            sys.exit(f'{pdf}: hash diferente do da ficha')
        por(f'lacre/fontes/{ficha}.pdf', bruto, {'tipo': 'fonte', 'url': f['identificadores']['url']})
        paginas = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], check=True, capture_output=True).stdout.decode('utf8', 'replace').split('\f')
        paginas = paginas[:-1] if not paginas[-1].strip() else paginas
        if max(fase1) > len(paginas):
            sys.exit(f'{ficha}: a fase 1 pede página que não existe')
        for i, t in enumerate(paginas):
            pasta = 'sessao' if i + 1 in fase1 else 'lacre'
            por(f'{pasta}/fontes/{ficha}/p{i + 1:03d}.txt', t, {'tipo': 'texto extraído', 'de': f'lacre/fontes/{ficha}.pdf', 'pagina_do_pdf': i + 1})
        if ficha == 'NIST-IR-7350-2006':
            e = ensaios(paginas)
            por('lacre/dados/ensaios.json', json.dumps(e, ensure_ascii=False, indent=1) + '\n', {**gerado, 'de': ['lacre/fontes/NIST-IR-7350-2006.pdf, Apêndice D']})
        seq, ini = [], None
        for n in sorted(fase1) + [None]:
            if ini is None:
                ini = ult = n
            elif n != ult + 1 if n else True:
                seq.append(f'{ini} a {ult}')
                ini = ult = n
            else:
                ult = n
        indice.append(f'| {ficha} | a do PDF' + (f' menos {salto}' if salto else '') + f' | {", ".join(seq)} | {len(paginas)} |')
    por('sessao/INDICE.md', '\n'.join(indice) + '\n', gerado)

    # Regras.
    for n in ('tabela-de-sentidos', 'comum'):
        c = f'{CONTRATOS}/{n}.schema.json'
        transformado(f'sessao/regras/{n}.schema.json', sem_comentarios_internos(do_git(BASE, c)), BASE, c, 'sem as descrições que falam do projeto; nenhuma regra muda')
    # Os dois esquemas acima apontam para algumas definições de um terceiro: vão só as usadas.
    geral = json.loads(do_git(BASE, 'bcct/esquemas/comum.schema.json'))
    usadas = sorted({m for n in ('tabela-de-sentidos', 'comum') for m in re.findall(r'esquemas/comum\.schema\.json#/\$defs/(\w+)', do_git(BASE, f'{CONTRATOS}/{n}.schema.json').decode('utf8'))})
    falta = list(usadas)
    while falta:
        novas = set(re.findall(r'"#/\$defs/(\w+)"', json.dumps(geral['$defs'][falta.pop()]))) - set(usadas)
        usadas += sorted(novas)
        falta += sorted(novas)
    parte = json.dumps({'$id': geral['$id'], '$defs': {k: geral['$defs'][k] for k in sorted(usadas)}}, ensure_ascii=False)
    transformado('sessao/regras/definicoes.schema.json', sem_comentarios_internos(parte), BASE, 'bcct/esquemas/comum.schema.json', 'só as definições usadas pelos outros dois esquemas')
    codigo = do_git(BASE, 'tools/bcct/bancada/contratos.ts').decode('utf8')
    a = codigo.index(unica(codigo, '/** Forma comparável'))
    transformado('sessao/regras/regras-c3.md', f"""# Regras do validador para a tabela

Além do esquema, o validador executa o trecho abaixo. `x.fontes` confere se cada `ref` é uma fonte registrada. As de `regras/fontes/` são as que você pode citar; se precisar de outra, registre em `saida/`.

- Versão 2 exige `substitui` com a versão 1 e o motivo.
- `ferramenta` e `modelo` preenchidos quando o autor é IA; sem saber o modelo, “não exposto pelo ambiente”.
- `unidade` da magnitude igual à do indicador, com base absoluta; “1”, com base relativa.

```ts
{codigo[a:codigo.index('// -----', a)].rstrip()}
```
""", BASE, 'tools/bcct/bancada/contratos.ts', 'trecho do contrato C3, sem alteração, com uma introdução')
    nomes = git('ls-tree', '--name-only', BASE, 'bcct/grandezas/').split('\n')
    for g in GRANDEZAS:
        caminho = next(l for l in nomes if g in l)
        d = yaml.safe_load(do_git(BASE, caminho))
        d = {k: d[k] for k in DA_GRANDEZA if k in d}
        for u in d.get('unidades_aceitas', []):
            if INTERNOS.search(u.get('nota', '')):
                del u['nota']
        transformado(f'sessao/regras/grandezas/{Path(caminho).name}', em_yaml(d), BASE, caminho, 'só definição, unidade e notas')

    # Dados da fase 2, e a lista de indicadores, que vai na fase 1.
    tabela = yaml.load(do_git(ENTREGA, TABELA), Loader=yaml.BaseLoader)
    tabela['versao'], tabela['ficticio'], tabela['substitui'] = int(tabela['versao']), tabela['ficticio'] == 'true', None
    for l in tabela['linhas']:
        if l['magnitude'] in ('null', '', '~'):
            l['magnitude'] = None
    if tabela != json.loads(json.dumps(yaml.safe_load(do_git(ENTREGA, TABELA)), default=str)):
        sys.exit('a tabela v1 mudou na conversão para JSON')
    fora = [x for x in tabela['limitacoes'] if x.startswith(REMENDOS['limitacao'])]
    if len(fora) != 1:
        sys.exit('limitação de processo não encontrada')
    tabela['limitacoes'].remove(fora[0])
    transformado('lacre/dados/tabela-v1.json', json.dumps(tabela, ensure_ascii=False, indent=1) + '\n', ENTREGA, TABELA, 'YAML para JSON, sem a limitação que listava arquivos internos; todo o resto igual')
    transformado('sessao/indicadores.json', json.dumps(tabela['indicadores'], ensure_ascii=False, indent=1) + '\n', ENTREGA, TABELA, 'só a lista de indicadores')
    t = io.StringIO()
    w = csv.writer(t, delimiter=';', lineterminator='\n')
    w.writerow(['linha', 'falha', 'expansao', 'severidade', 'indicador', 'sentido', 'magnitude', 'unidade', 'tolerancia', 'fontes', 'busca_contraria', 'nota_contraria'])
    for i, l in enumerate(tabela['linhas']):
        m = l['magnitude'] or {}
        w.writerow([i, l['falha'], l['condicoes']['expansao'], l['condicoes']['severidade'], l['indicador'], l['sentido'], m.get('valor', ''), m.get('unidade', ''), (m.get('tolerancia') or {}).get('valor', ''),
                    ' | '.join(f"{f['ref']}: {f['local']}" for f in l['fontes']), l['evidencia_contraria']['busca'], l['evidencia_contraria'].get('nota', '')])
    transformado('lacre/dados/tabela-v1-resumo.csv', t.getvalue(), ENTREGA, TABELA, 'resumo, uma linha por linha')
    maquina = re.search(r'```yaml\n(.*?)```', do_git(ENTREGA, REVISAO).decode('utf8'), re.S)[1]
    limpa = ''.join(x for x in maquina.splitlines(True) if not x.startswith('#'))
    limpa = limpa.replace(unica(limpa, REMENDOS['maquina']), '')
    limpa, n = re.subn(r'  - "Contrato C8 ainda em proposta.*?"\n', '', limpa, flags=re.S)
    if n != 1 or not isinstance(yaml.safe_load(limpa)['indicadores'], list):
        sys.exit('máquina sem falha: a limpeza não funcionou')
    transformado('lacre/dados/maquina-sem-falha.yaml', limpa, ENTREGA, REVISAO, 'bloco yaml, sem o comentário inicial, sem a limitação sobre o andamento do contrato e sem uma citação a documento interno; valores iguais')
    por('sessao/saida/LEIA.md', 'Escreva nesta pasta os arquivos pedidos na tarefa.\n', gerado)

    manifesto = {
        'pacote': NOME + (' (TESTE, sem fontes)' if o.sem_fontes else ''), 'anteriores': {'F2-RB-3-sessao-cega.zip': 'fbd854a208a0caa187d0250bf556773d54bc6e69949bc4835599532181da96fa', 'F2-RB-3-sessao-cega-v2.zip': 'c4172532387aca2068f9c2a71f34a5a25b8ba290a040edff88150eaf77e18c81'},
        'commits_de_origem': {'entrega_da_tabela_v1': ENTREGA, 'contrato_e_grandezas': BASE, 'tarefa_scripts_e_montador': commit},
        'conferencias': conferir(arq),
        'arquivos': [{'caminho': c, 'bytes': len(arq[c]), 'sha256': hashlib.sha256(arq[c]).hexdigest(), 'origem': origem[c]} for c in sorted(arq)],
    }
    o.saida.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(manifesto, ensure_ascii=False, indent=1) + '\n'
    (o.saida / 'MANIFESTO.json').write_bytes(texto.encode('utf8'))
    destino = o.saida / (NOME + ('-teste' if o.sem_fontes else '') + '.zip')
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for c, dados in sorted({**arq, 'MANIFESTO.json': texto.encode('utf8')}.items()):
            i = zipfile.ZipInfo(f'F2-RB-3-cego-v3/{c}', (2026, 1, 1, 0, 0, 0))
            i.create_system, i.compress_type, i.external_attr = 3, zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(i, dados)
    print(f'{len(arq)} arquivos: {sum(c.startswith("sessao/") for c in arq)} na fase 1, {sum(c.startswith("lacre/") for c in arq)} no lacre')
    print(json.dumps({k: {a: b for a, b in v.items() if a not in ("aceitas", "arquivos_conferidos")} for k, v in manifesto['conferencias'].items()}, ensure_ascii=False))
    print(hashlib.sha256(destino.read_bytes()).hexdigest(), destino.name, destino.stat().st_size)


main()
