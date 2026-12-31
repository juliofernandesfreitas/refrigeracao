# Pacote da sessão cega · F2-RB-3

**Situação:** montado, à espera de conferência. **A sessão não foi iniciada**, e a tabela da PQ-03 não foi editada.

| Item | Valor |
|---|---|
| Arquivo | `F2-RB-3-sessao-cega.zip`, 8.751.198 bytes |
| SHA-256 do ZIP | `fbd854a208a0caa187d0250bf556773d54bc6e69949bc4835599532181da96fa` |
| SHA-256 do `MANIFESTO.json` | `3d6a8e52823b581426af23b254bad735a5d51c13f204a89e772d3db5ace5d487` |
| Arquivos | 460, mais o manifesto. Lista completa, com hash e origem de cada um, em [`MANIFESTO.json`](MANIFESTO.json) |

O ZIP não está no repositório, que é público: leva o PDF de artigo de editora. Qualquer um o refaz com o montador e compara o hash.

## Commits de origem

| O quê | Commit |
|---|---|
| Tabela v1, máquina sem falha e fichas das fontes (PR #175) | `1b680c4bd42c3564459cb125ec44de8cc6599f4f` |
| Esquema e regras do contrato C3, grandezas | `f5e45c6f3ee732986cc1b0540d2a97bb2556a4b3` |
| Tarefa, instruções, scripts e montador | `4e4c465902aeaebf576a3e34af085f0b06c6ef89` |

## Arquivos

| No pacote | Origem | SHA-256 |
|---|---|---|
| `LEIA-ME.md` | `4e4c465` · `tools/bcct/sessao-cega/f2-rb-3/LEIA-ME.md` | `55a35278a736d3fb7420d7ef103a2f6d1c7d2a6211990868e96f113fd50caa75` |
| `devolver.ps1` | `4e4c465` · `tools/bcct/sessao-cega/f2-rb-3/devolver.ps1` | `13fdf0cf7675d9945743bd592382246622415c5843f3ca5b301f316b0099c85e` |
| `iniciar.ps1` | `4e4c465` · `tools/bcct/sessao-cega/f2-rb-3/iniciar.ps1` | `3c862727e2fe74c7700175922425bdfc02bd406dd3a7aa843856309481c3811c` |
| `sessao/INDICE.md` | gerado por `montar.py` | `b642f03c1ee0e8ba1a9b8ae94552b30adefee07eab1a5c8ee7240c087d1c4d18` |
| `sessao/TAREFA.md` | `4e4c465` · `tools/bcct/sessao-cega/f2-rb-3/TAREFA.md` | `24ad4396f0251145211913a1dde74cab4c3b2da83d42fd24a5ffd07e0f42195b` |
| `sessao/dados/LEIA.md` | `4e4c465` · `tools/bcct/sessao-cega/f2-rb-3/DADOS.md` | `cf681516060c89770fa59198bd19c63c33dc4930c39106f04897ca78076b4a84` |
| `sessao/dados/ensaios.json` | gerado por `montar.py` de `sessao/fontes/NIST-IR-7350-2006.pdf, Apêndice D` | `21bda253c6d8ba23d62c4c2a775f5a1faa0779aa69404e7633e883be27b60f71` |
| `sessao/dados/maquina-sem-falha.yaml` | gerado por `montar.py` de `1b680c4:docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md, bloco yaml do item 7` | `ccae8cdd6211d9136c9a250983cfdef29bf237512cf888f1d4fe62a81edfd10e` |
| `sessao/dados/tabela-v1-resumo.csv` | gerado por `montar.py` de `1b680c4:tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml` | `9e1b3b448faab2df8985170598aae57d4e2d74a681ead904b2da44d871f071d2` |
| `sessao/dados/tabela-v1.json` | gerado por `montar.py` de `1b680c4:tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml` | `de2c8186f53df3957d1e478e24bc2ac2c48aceb74f64539727089cedf0cc5345` |
| `sessao/fontes/DU-DOMANSKI-PAYNE-2016.pdf` | https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=918162 | `061d080ed2b20a6dfffb532b6f9829efc7cf4f7d4cd1f27330473d11474bb297` |
| `sessao/fontes/HU-YUILL-2021.pdf` | https://www.osti.gov/servlets/purl/1977081 | `8c879ea71b619d235548d14d96c71ec5d7c1200810fe7110925e9c4cd0b83679` |
| `sessao/fontes/NIST-IR-7350-2006.pdf` | https://nvlpubs.nist.gov/nistpubs/ir/2006/ir7350.pdf | `3449ad5d173057ad5592baffb2aa811ab1cb2eba7eeadfce2d49daa8606841a0` |
| `sessao/fontes/NIST-SP-1087-2008.pdf` | https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication1087.pdf | `7b44a4096a2a59e0930ef8be10236596b5625feb0d892302035f21659c9f1404` |
| `sessao/fontes/NIST-SP-811-2008.pdf` | https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication811e2008.pdf | `788dd8f0bcb0ec06e40c300690266742532a7e760a93be57764b77ed0ef3482f` |
| `sessao/regras/comum.schema.json` | `f5e45c6` · `tools/bcct/bancada/contratos/comum.schema.json` | `b52109572fc0993625e4749cefa6287c7ba141adf3a7b94adce1645af95f22c7` |
| `sessao/regras/fontes/DU-DOMANSKI-PAYNE-2016.yaml` | `1b680c4` · `bcct/fontes/DU-DOMANSKI-PAYNE-2016.yaml` | `e728681540c0a18edffb233f491459bc48289f352f3d221bce29877900d04d5d` |
| `sessao/regras/fontes/HU-YUILL-2021.yaml` | `1b680c4` · `bcct/fontes/HU-YUILL-2021.yaml` | `69064af3c5b5c2c5b1c4dfa43596e9cafb8aeb5e6aa38e2435aa3c973be59d3a` |
| `sessao/regras/fontes/NIST-IR-7350-2006.yaml` | `1b680c4` · `bcct/fontes/NIST-IR-7350-2006.yaml` | `72e14f62338a2facecf376496835addb1ab74539b310668d2e01b11e9e4c8848` |
| `sessao/regras/fontes/NIST-SP-1087-2008.yaml` | `1b680c4` · `bcct/fontes/NIST-SP-1087-2008.yaml` | `c74c27ca70ffcd035bfb86d612122e0b42a68a02a6aa3d6e53a1f7c588674383` |
| `sessao/regras/fontes/NIST-SP-811-2008.yaml` | `1b680c4` · `bcct/fontes/NIST-SP-811-2008.yaml` | `5bf96c11f944537caeb5a8f40d601a81940b566ff531f165519da981c6af7fde` |
| `sessao/regras/grandezas/GRZ-0001-pressao-absoluta.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0001-pressao-absoluta.yaml` | `e9199f728dd2e7a3fa3b1733b41c38040e6c0a05d47cb8db56f8b2c4217902e4` |
| `sessao/regras/grandezas/GRZ-0002-temperatura-termodinamica.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0002-temperatura-termodinamica.yaml` | `113b4319631e1d83e3ad86c0925417b854ae4b8d7760b40601d573e61e97bf5a` |
| `sessao/regras/grandezas/GRZ-0013-diferenca-de-temperatura.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0013-diferenca-de-temperatura.yaml` | `0502f178a01f87588536f8829baa7d216bb82e18a67337b7206a67b159d485e2` |
| `sessao/regras/grandezas/GRZ-0014-corrente-eletrica.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0014-corrente-eletrica.yaml` | `30c177cf490a3ab709e3b70fa154f8ae8fa74a045f46d689f15785b44ca6ff1d` |
| `sessao/regras/grandezas/GRZ-0017-diferenca-de-pressao.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0017-diferenca-de-pressao.yaml` | `faceca41c5cad56fbfeef63b165c9b3180d6909c45443e2e277309505b03bc54` |
| `sessao/regras/grandezas/GRZ-0018-potencia-eletrica-ativa.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0018-potencia-eletrica-ativa.yaml` | `3dbfe21bec1252f6390ec043062605861d02e7e5802ad4606fc445da960a0765` |
| `sessao/regras/grandezas/GRZ-0019-capacidade-frigorifica.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0019-capacidade-frigorifica.yaml` | `e7bb3d3d4aeee78f7f8064fe1a1f76cd2ac31b61e6fd6327fcdfe496b204aab2` |
| `sessao/regras/grandezas/GRZ-0020-vazao-massica.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0020-vazao-massica.yaml` | `1e83ce35d3fd6aa0be02710fcfd82724c89e18f367bc6169848274cee10f9b57` |
| `sessao/regras/grandezas/GRZ-0021-cop-de-resfriamento.yaml` | `f5e45c6` · `bcct/grandezas/GRZ-0021-cop-de-resfriamento.yaml` | `621bd452418357b0e4ce47316052d36aeaf2a3661c159229e5a6288af1cdcffb` |
| `sessao/regras/regras-c3.md` | gerado por `montar.py` de `f5e45c6:tools/bcct/bancada/contratos.ts` | `db54d1197ec083aa77f5f0249acaef275b9a6e574c285864f790ece108179705` |
| `sessao/regras/tabela-de-sentidos.schema.json` | `f5e45c6` · `tools/bcct/bancada/contratos/tabela-de-sentidos.schema.json` | `37e95d2120b334f098af14148317a09a2af265397b6ea4bfbc1d7c3b3b2c873b` |
| `sessao/saida/LEIA.md` | gerado por `montar.py` | `41d8927dbce0c8f6b4a1a034e60ceeaca24b8114452e159300136f1e2e1b9bad` |

Texto das páginas, extraído dos PDFs com `pdftotext` 24.02.0. O hash é o da sequência dos hashes das páginas, em ordem:

| Pasta | Páginas | SHA-256 |
|---|---|---|
| `sessao/fontes/DU-DOMANSKI-PAYNE-2016/` | 37 | `f7af6be7ce1f57ca506e369ac02d4c1c0fa379e1ab84ed31e1dc194924d3dacf` |
| `sessao/fontes/HU-YUILL-2021/` | 27 | `6fef246c9dfa317a66ed007bfa1a5924a2ef46584ab105d352c28bbabf8542ae` |
| `sessao/fontes/NIST-IR-7350-2006/` | 175 | `d7b528a77c11ecf4076cba4b9f3fd051c34261a2150b16072c3aa9c42d5e02b5` |
| `sessao/fontes/NIST-SP-1087-2008/` | 98 | `94cb31b29fbcc89f59fa414b2677f0e73863fa285358e9a6f7c118b333f3586a` |
| `sessao/fontes/NIST-SP-811-2008/` | 90 | `6479e57e548544a9b1f7a41469a77ce7582eb2f7f36daaf0badaf896e40978b6` |

## O que ficou de fora, de propósito

`src/`, os testes do app, `docs/teoria/`, BCCT-01, 02, 04, 07 e 08, `bcct/causais/`, `bcct/regras/`, o Quadro de Ressalvas, o `ESTADO.md`, as revisões e qualquer texto da sessão integradora. O montador só copia o que está na lista dele.

**Conferência automática de vazamento:** 94 termos próprios do diagnóstico do app (identificadores, nomes de falha e frases) foram procurados em tudo o que não é fonte de terceiros. Achado: 1. A ficha do NISTIR 7350 cita o registro causal CAU-0001 ao apontar uma frase contraditória da p. 47 do próprio relatório. Não traz regra nem sentido do diagnóstico do app. A busca é por termos: não pega paráfrase. Por isso a tarefa precisa ser lida por quem confere.

## Como o isolamento é feito

1. **Pasta própria**, fora de qualquer projeto. O script recusa se achar `.git`, `CLAUDE.md`, `AGENTS.md`, `.claude` ou `src` na pasta ou acima dela.
2. **Configuração vazia** (`CLAUDE_CONFIG_DIR`): sem histórico, memória, conectores nem instruções do usuário. Pede login uma vez.
3. **Só três ferramentas:** ler, escrever e editar, limitadas à pasta (`--restricted`, `--tools`). Sem terminal, internet nem subagentes.
4. **Teste antes de abrir:** confere a lista de ferramentas e de conectores, e manda ler um segredo fora da pasta. Se ler, para.
5. **Registro completo** da sessão na devolução, para conferir cada arquivo lido.
6. **O histórico da integradora** está na nuvem, em outra conversa, e não existe no pacote.

## Como conferir

1. Ler [`TAREFA.md`](../../../../../tools/bcct/sessao-cega/f2-rb-3/TAREFA.md): é tudo o que a sessão recebe de instrução. Procurar pista do diagnóstico ou da resposta esperada.
2. Ler `LEIA-ME.md`, `DADOS.md`, `iniciar.ps1`, `devolver.ps1` e `montar.py`, na mesma pasta.
3. Refazer, com os cinco PDFs numa pasta, com o nome da ficha:

```bash
python3 tools/bcct/sessao-cega/f2-rb-3/montar.py --pdfs PASTA_DOS_PDFS --saida PASTA --commit 4e4c465902aeaebf576a3e34af085f0b06c6ef89
```

O hash do ZIP só coincide com a mesma versão do `pdftotext` e da `zlib`; os dos arquivos copiados e dos PDFs não dependem disso.

## O que foi testado, e o que não foi

- Testado: duas montagens com o mesmo hash; os scripts no PowerShell 7.5, com um `claude` simulado, abrindo quando devem e parando em oito situações (ferramenta a mais, conector ligado, segredo lido, teste não feito, erro, arquivo alterado, arquivo a mais, pasta dentro de projeto); as 192 magnitudes da v1 refeitas com os dados do pacote; o caminho de volta, com um programa de ensaio executado sem rede e aceito pelo validador.
- **Não testado:** o Windows PowerShell 5.1 e uma sessão real do Claude Code, que daqui não se autentica. É o que o teste de isolamento confere no computador do Júlio, antes de abrir a tarefa.

## Limites

- A tarefa foi escrita pela integradora, que leu o diagnóstico. Ela só descreve problemas achados na comparação da tabela com as fontes, e está pública para auditoria.
- O cegamento não apaga o que o modelo aprendeu no treinamento sobre refrigeração em geral.
- A sessão cega e a integradora são da mesma ferramenta. A revisão independente é a do Codex, e nenhuma delas é validação científica.
