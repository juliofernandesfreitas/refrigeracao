# Pacote 2 da sessão cega · F2-RB-3

**Situação:** montado, à espera de conferência. **A sessão não foi iniciada**, e a tabela da PQ-03 não foi editada. Substitui o [pacote 1](../F2-RB-3/README.md), que fica guardado sem mudança. O que mudou e os testes estão no [relatório](RELATORIO.md).

| Item | Valor |
|---|---|
| Arquivo | `F2-RB-3-sessao-cega-v2.zip`, 8.750.191 bytes |
| SHA-256 do ZIP | `c4172532387aca2068f9c2a71f34a5a25b8ba290a040edff88150eaf77e18c81` |
| SHA-256 do `MANIFESTO.json` | `d8fad2a62f2cdc5bff4d6624a0f9a42a1196adbbefc6167e28145566e53cd100` |
| Arquivos | 464, mais o manifesto: 196 na fase 1, 265 no lacre da fase 2 e 3 de uso |

Lista completa, com hash e origem de cada arquivo, em [`MANIFESTO.json`](MANIFESTO.json). O ZIP não está no repositório, que é público: leva o PDF de artigo de editora.

## Commits de origem

| O quê | Commit |
|---|---|
| Tabela v1, máquina sem falha e fichas das fontes (PR #175) | `1b680c4bd42c3564459cb125ec44de8cc6599f4f` |
| Esquema e regras do contrato C3, grandezas | `f5e45c6f3ee732986cc1b0540d2a97bb2556a4b3` |
| Tarefas, instruções, scripts e montador | `ce95c5f4e755aeed2adfd7c97630a72a8152532a` |

## Arquivos de uso

| Arquivo | Origem | SHA-256 |
|---|---|---|
| `LEIA-ME.md` | cópia de `ce95c5f` · `tools/bcct/sessao-cega/f2-rb-3-v2/LEIA-ME.md` | `5bcad4f942c6f4816d4bd553fef7b58449194ff64ec3d8c40708445d9630aa07` |
| `devolver.ps1` | cópia de `ce95c5f` · `tools/bcct/sessao-cega/f2-rb-3-v2/devolver.ps1` | `8d486f70d933c1060af2402477ad16909311c521ad20530c04658eedf6f7abd0` |
| `iniciar.ps1` | cópia de `ce95c5f` · `tools/bcct/sessao-cega/f2-rb-3-v2/iniciar.ps1` | `24d10c1b2d28ade0ffc6954630541ee6e6a8610ccde32dc97962ccd43ff13c91` |

## Fase 1: o que a sessão vê ao definir o critério

| Arquivo | Origem | SHA-256 |
|---|---|---|
| `sessao/INDICE.md` | gerado por `montar.py` | `f3bb02af02039a4e13fe6d1177278aa796342cbd213522c6d4bade16397a8e00` |
| `sessao/TAREFA-1.md` | cópia de `ce95c5f` · `tools/bcct/sessao-cega/f2-rb-3-v2/TAREFA-1.md` | `1302935afd07c65feeee7ef64579a6ea5732df53c0daff7e949c4f2841235eeb` |
| `sessao/indicadores.json` | de `1b680c4` · `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`: só a lista de indicadores | `fa4adb296bbc55be593bb99d1f5b51deb698562248ea466395ce10c57c2c6402` |
| `sessao/regras/comum.schema.json` | de `f5e45c6` · `tools/bcct/bancada/contratos/comum.schema.json`: sem as descrições que falam do projeto; nenhuma regra muda | `9400755f19fbe0fc0349416b155502544f14be603c8ac157c9b1632a38b3c0ad` |
| `sessao/regras/definicoes.schema.json` | de `f5e45c6` · `bcct/esquemas/comum.schema.json`: só as definições usadas pelos outros dois esquemas | `ee0b1bf46e5959c086b2f43bf5ef3b1b8efa1b115293a78fbb848ccc21a1ca89` |
| `sessao/regras/fontes/DU-DOMANSKI-PAYNE-2016.yaml` | de `1b680c4` · `bcct/fontes/DU-DOMANSKI-PAYNE-2016.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `3b27daa9db9cb7a400aaf165980aa3b03ff770d6b9c424797e7b35aae1ef565a` |
| `sessao/regras/fontes/HU-YUILL-2021.yaml` | de `1b680c4` · `bcct/fontes/HU-YUILL-2021.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `61b9c3d416987979f0c0b4b4fa32d242fe969dffe6b91cda8cae18c96a583fc0` |
| `sessao/regras/fontes/NIST-IR-7350-2006.yaml` | de `1b680c4` · `bcct/fontes/NIST-IR-7350-2006.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `f434d082cd32d2e4e8cf59b2356441ff1ea95c1f39bd1baf1e682ca03fe5e6e4` |
| `sessao/regras/fontes/NIST-SP-1087-2008.yaml` | de `1b680c4` · `bcct/fontes/NIST-SP-1087-2008.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `7b52edc468d99b01c8eea7d270bd98a99b5c059631c9d76581a87bee8b8adb67` |
| `sessao/regras/fontes/NIST-SP-811-2008.yaml` | de `1b680c4` · `bcct/fontes/NIST-SP-811-2008.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `8e1a1c3ccc268e6a9dedc20c2b7b5aa26f9fa910a5943263d2b8fcb95777d780` |
| `sessao/regras/grandezas/GRZ-0001-pressao-absoluta.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0001-pressao-absoluta.yaml`: só definição, unidade e notas | `69349a5097f2303934737b9ea1d2ae8d1bf8583c168916b6a400e9f9dab0d24e` |
| `sessao/regras/grandezas/GRZ-0002-temperatura-termodinamica.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0002-temperatura-termodinamica.yaml`: só definição, unidade e notas | `1dae2edce2a06a08d17c0e8c2d9d6b2cd95e9545f7fd414e7ea3941a3542feeb` |
| `sessao/regras/grandezas/GRZ-0013-diferenca-de-temperatura.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0013-diferenca-de-temperatura.yaml`: só definição, unidade e notas | `ae146cca27c4e16a834ef943d7f3cd097a36fbb4f654ed065b50e3f51f5ee3a6` |
| `sessao/regras/grandezas/GRZ-0014-corrente-eletrica.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0014-corrente-eletrica.yaml`: só definição, unidade e notas | `403425139fbab8e82e133b0eeddedc0fb49d7cc535ee181a7766982b26410ad5` |
| `sessao/regras/grandezas/GRZ-0017-diferenca-de-pressao.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0017-diferenca-de-pressao.yaml`: só definição, unidade e notas | `1c9a6042ea103bf0c9419039199249138d893d465fe99029279cd4e04bdca495` |
| `sessao/regras/grandezas/GRZ-0018-potencia-eletrica-ativa.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0018-potencia-eletrica-ativa.yaml`: só definição, unidade e notas | `9598f8ccc4ff0b54c37a0ac400c94f624162e55dd08f0a4433c5567df997cb2f` |
| `sessao/regras/grandezas/GRZ-0019-capacidade-frigorifica.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0019-capacidade-frigorifica.yaml`: só definição, unidade e notas | `291c7c48cefba00166bf6ecce58a4efb453c29fd7aa0190bf8a80fd425ef19b4` |
| `sessao/regras/grandezas/GRZ-0020-vazao-massica.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0020-vazao-massica.yaml`: só definição, unidade e notas | `e46b9e6698dab8d0200586c7f19342657977d8b835bc1de5b1e4b3bdae4a8054` |
| `sessao/regras/grandezas/GRZ-0021-cop-de-resfriamento.yaml` | de `f5e45c6` · `bcct/grandezas/GRZ-0021-cop-de-resfriamento.yaml`: só definição, unidade e notas | `d0c7293f5870170fb9f5c43e4826c9ab91563e54f8967992055366cdd1f65354` |
| `sessao/regras/regras-c3.md` | de `f5e45c6` · `tools/bcct/bancada/contratos.ts`: trecho do contrato C3, sem alteração, com uma introdução | `5887d259758a7a371c7248542489efc3879ef74fad3456ed0cf8096d81d0ac36` |
| `sessao/regras/tabela-de-sentidos.schema.json` | de `f5e45c6` · `tools/bcct/bancada/contratos/tabela-de-sentidos.schema.json`: sem as descrições que falam do projeto; nenhuma regra muda | `167b57daa6df170d2d030cada8b37128dcb47cd81efd79fe303bcb16c11bb8c0` |
| `sessao/saida/LEIA.md` | gerado por `montar.py` | `55638f215489684b573acdc6a71ad02808167f0c78bdc092642cc4463f07d7cc` |

## Lacre: o que só entra depois de o critério ser registrado

| Arquivo | Origem | SHA-256 |
|---|---|---|
| `lacre/TAREFA-2.md` | cópia de `ce95c5f` · `tools/bcct/sessao-cega/f2-rb-3-v2/TAREFA-2.md` | `a3b9c628c30c5d768d48a4941651189eeb6a755a29c773256786fd44698a4ac6` |
| `lacre/dados/LEIA.md` | cópia de `ce95c5f` · `tools/bcct/sessao-cega/f2-rb-3-v2/DADOS.md` | `70ee0c35197c38deeabaf8a79748a4cc89ccd2d19c9aac8008769bca2137fd86` |
| `lacre/dados/ensaios.json` | gerado por `montar.py` | `21bda253c6d8ba23d62c4c2a775f5a1faa0779aa69404e7633e883be27b60f71` |
| `lacre/dados/maquina-sem-falha.yaml` | de `1b680c4` · `docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md`: bloco yaml, sem o comentário inicial, sem a limitação sobre o andamento do contrato e sem uma citação a documento interno; valores iguais | `48af9e753a8af3e2e27dfab66f2cef710914f8584f4e5257833324978d25e500` |
| `lacre/dados/tabela-v1-resumo.csv` | de `1b680c4` · `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`: resumo, uma linha por linha | `9e1b3b448faab2df8985170598aae57d4e2d74a681ead904b2da44d871f071d2` |
| `lacre/dados/tabela-v1.json` | de `1b680c4` · `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`: YAML para JSON, sem a limitação que listava arquivos internos; todo o resto igual | `b0ba84997ccfdd30b0b1733d0aaf5b694972b5223e6f13fb7a42c173793f09b1` |
| `lacre/fontes/DU-DOMANSKI-PAYNE-2016.pdf` | https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=918162 | `061d080ed2b20a6dfffb532b6f9829efc7cf4f7d4cd1f27330473d11474bb297` |
| `lacre/fontes/HU-YUILL-2021.pdf` | https://www.osti.gov/servlets/purl/1977081 | `8c879ea71b619d235548d14d96c71ec5d7c1200810fe7110925e9c4cd0b83679` |
| `lacre/fontes/NIST-IR-7350-2006.pdf` | https://nvlpubs.nist.gov/nistpubs/ir/2006/ir7350.pdf | `3449ad5d173057ad5592baffb2aa811ab1cb2eba7eeadfce2d49daa8606841a0` |
| `lacre/fontes/NIST-SP-1087-2008.pdf` | https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication1087.pdf | `7b44a4096a2a59e0930ef8be10236596b5625feb0d892302035f21659c9f1404` |
| `lacre/fontes/NIST-SP-811-2008.pdf` | https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication811e2008.pdf | `788dd8f0bcb0ec06e40c300690266742532a7e760a93be57764b77ed0ef3482f` |
| `lacre/regras/fontes/NIST-IR-7350-2006-observacao.yaml` | de `1b680c4` · `bcct/fontes/NIST-IR-7350-2006.yaml`: campo observacoes, sem a frase “Registrado como pendência da CAU-0001.” | `85c2b8cde62895555ecf989a87e6c6e28542b6a17a2c9640fd822069dc12d4cf` |

## Texto das páginas

Extraído dos PDFs com `pdftotext` 24.02.0. O hash é o da sequência dos hashes das páginas, em ordem.

| Pasta | Páginas | SHA-256 |
|---|---|---|
| `lacre/fontes/DU-DOMANSKI-PAYNE-2016/` | 33 | `cce7173c08e9916a8d2f3f9cdbfd5653dcddcbdc875ead36d4f9cc16aa9769c3` |
| `lacre/fontes/HU-YUILL-2021/` | 23 | `490bed86aba5e816ccad169be5252195dbd5deea80e6e18c85a964c87c3b6eee` |
| `lacre/fontes/NIST-IR-7350-2006/` | 138 | `e0e3fd464852427b15e1971508f7ca4f07d4e1db232e651b184067a09d4104c3` |
| `lacre/fontes/NIST-SP-1087-2008/` | 59 | `51b5d8cd2bf7ad3b377b7a7a710150e6990f75bd40d77da0f7a99dba822f6ef7` |
| `sessao/fontes/DU-DOMANSKI-PAYNE-2016/` | 4 | `91eecc8224cadf5c585353349befefe70411eb144747d8007cb2164c8a094701` |
| `sessao/fontes/HU-YUILL-2021/` | 4 | `b6e311580fc7810aeab0334ce99012047346275182fcbbacbb837e4cdb081a90` |
| `sessao/fontes/NIST-IR-7350-2006/` | 37 | `be3b0571e574ca37708158f9bab9d21d8478b10e142cd90c6e0bfd8d2b5ccfe9` |
| `sessao/fontes/NIST-SP-1087-2008/` | 39 | `3ec544f20c2d9cf09541a2d9d72b80041a06f149d6ee867c0e249a883240ee6d` |
| `sessao/fontes/NIST-SP-811-2008/` | 90 | `6479e57e548544a9b1f7a41469a77ce7582eb2f7f36daaf0badaf896e40978b6` |

## Referências internas que ficaram, e por quê

| Arquivo | Texto | Motivo |
|---|---|---|
| `lacre/TAREFA-2.md` | R-B | valor obrigatório do campo autor.frente |
| `lacre/dados/maquina-sem-falha.yaml` | Antigravity | campo autor.ferramenta |
| `lacre/dados/maquina-sem-falha.yaml` | R-B | campo autor.frente |
| `lacre/dados/tabela-v1.json` | Antigravity | campo autor.ferramenta da v1 |
| `lacre/dados/tabela-v1.json` | R-B | campo autor.frente da v1 |
| `lacre/dados/tabela-v1.json` | item 7 | nome da máquina sem falha, repetido em referencia_sem_falha |
| `sessao/regras/comum.schema.json` | bancada | endereço $id ou $ref do esquema |
| `sessao/regras/comum.schema.json` | bcct | endereço $id ou $ref do esquema |
| `sessao/regras/definicoes.schema.json` | bcct | endereço $id ou $ref do esquema |
| `sessao/regras/tabela-de-sentidos.schema.json` | bancada | endereço $id ou $ref do esquema |
| `sessao/regras/tabela-de-sentidos.schema.json` | bcct | endereço $id ou $ref do esquema |

## Como refazer

Com os cinco PDFs numa pasta, com o nome da ficha:

```bash
python3 tools/bcct/sessao-cega/f2-rb-3-v2/montar.py --pdfs PASTA_DOS_PDFS --saida PASTA --commit ce95c5f4e755aeed2adfd7c97630a72a8152532a
```

O hash do ZIP só coincide com a mesma versão do `pdftotext` e da `zlib`.
