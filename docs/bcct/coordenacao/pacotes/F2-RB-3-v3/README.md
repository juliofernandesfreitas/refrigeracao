# Pacote 3 da sessão cega · F2-RB-3

**Situação:** montado, à espera da nova conferência da Coordenação e da **autorização expressa do Júlio**. A sessão não foi iniciada, e a tabela da PQ-03 não foi editada. Os pacotes [1](../F2-RB-3/README.md) e [2](../F2-RB-3-v2/README.md) ficam guardados sem mudança. O que mudou, os testes e os limites estão no [relatório](RELATORIO.md).

| Item | Valor |
|---|---|
| Arquivo | `F2-RB-3-sessao-cega-v3.zip`, 10.739.568 bytes |
| SHA-256 do ZIP | `2a57406e5beea9c30de53b225231993ba05eb9656cf15fa7b094951c436fb80d` |
| SHA-256 do `MANIFESTO.json` | `def2ec929c1cebe3c1d9c67aeb4ed27cf57b66abec68eb6f5e17bd7a041e3f85` |
| Arquivos | 602, mais o manifesto: 331 na fase 1, 266 no lacre da fase 2 e 5 de uso |

Lista completa, com hash e origem de cada arquivo, em [`MANIFESTO.json`](MANIFESTO.json). O ZIP não está no repositório, que é público: leva o PDF de artigo de editora.

## Commits de origem

| O quê | Commit |
|---|---|
| Tabela v1, máquina sem falha e fichas das fontes (PR #175) | `1b680c4bd42c3564459cb125ec44de8cc6599f4f` |
| Esquema e regras do contrato C3, grandezas | `f5e45c6f3ee732986cc1b0540d2a97bb2556a4b3` |
| Tarefas, instruções, scripts e montador | `723cd559f99db85d1798252bed8610cd7c6a95f2` |

## Arquivos de uso

| Arquivo | Origem | SHA-256 |
|---|---|---|
| `LEIA-ME.md` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/LEIA-ME.md` | `40811f909059162407833abbb55e91211c9ce4a9dd8b752b9f98b582ea8ba82e` |
| `comum.ps1` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/comum.ps1` | `c7d99df17ecfbd2d05648240b7a21a254701ae6ba8ade7bcc2202458716eec86` |
| `devolver.ps1` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/devolver.ps1` | `ce3ad1b6af0f67986a642fce8af210af7db51c9d3c6da68680709ba5fa4bed00` |
| `iniciar.ps1` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/iniciar.ps1` | `8125be38f7da02fd3b7bd745c69b551101b1769135483d0945db38460806f1b4` |
| `preteste.ps1` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/preteste.ps1` | `43621bd104e4b61b2fbe455dbf582d7c8c3499d99396d0849d7b9db90fcdaf69` |

## Fase 1: o que a sessão vê ao definir o critério

| Arquivo | Origem | SHA-256 |
|---|---|---|
| `sessao/INDICE.md` | gerado por `montar.py` | `fac321eb56b700b13000f9bcd07602b6771f6948bb522240e94cc448ce118c9f` |
| `sessao/TAREFA-1.md` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/TAREFA-1.md` | `4a12b696582998f8b1287d62887682e1fa8dfbb14ade35b9c19a8aba7263d558` |
| `sessao/indicadores.json` | de `1b680c4` · `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`: só a lista de indicadores | `fa4adb296bbc55be593bb99d1f5b51deb698562248ea466395ce10c57c2c6402` |
| `sessao/regras/comum.schema.json` | de `f5e45c6` · `tools/bcct/bancada/contratos/comum.schema.json`: sem as descrições que falam do projeto; nenhuma regra muda | `9400755f19fbe0fc0349416b155502544f14be603c8ac157c9b1632a38b3c0ad` |
| `sessao/regras/definicoes.schema.json` | de `f5e45c6` · `bcct/esquemas/comum.schema.json`: só as definições usadas pelos outros dois esquemas | `ee0b1bf46e5959c086b2f43bf5ef3b1b8efa1b115293a78fbb848ccc21a1ca89` |
| `sessao/regras/fontes/DU-DOMANSKI-PAYNE-2016.yaml` | de `1b680c4` · `bcct/fontes/DU-DOMANSKI-PAYNE-2016.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `3b27daa9db9cb7a400aaf165980aa3b03ff770d6b9c424797e7b35aae1ef565a` |
| `sessao/regras/fontes/HU-YUILL-2021.yaml` | de `1b680c4` · `bcct/fontes/HU-YUILL-2021.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `61b9c3d416987979f0c0b4b4fa32d242fe969dffe6b91cda8cae18c96a583fc0` |
| `sessao/regras/fontes/JCGM-100-2008.yaml` | de `1b680c4` · `bcct/fontes/JCGM-100-2008.yaml`: só os campos que identificam a fonte: id, tipo, titulo, edicao, autor_ou_editor, ano, identificadores, hash_original, situacao | `a51ae4500dd81a9085c67565ddde1efeeb960508321cb94f9666e51d65e0cd95` |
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
| `lacre/TAREFA-2.md` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/TAREFA-2.md` | `f27728907eb115a53acd0f43ac28295deb179f78ec8eeaa382a055c4b6f998ee` |
| `lacre/dados/LEIA.md` | cópia de `723cd55` · `tools/bcct/sessao-cega/f2-rb-3-v3/DADOS.md` | `70ee0c35197c38deeabaf8a79748a4cc89ccd2d19c9aac8008769bca2137fd86` |
| `lacre/dados/ensaios.json` | tools/bcct/sessao-cega/f2-rb-3-v3/montar.py, ['lacre/fontes/NIST-IR-7350-2006.pdf, Apêndice D'] | `21bda253c6d8ba23d62c4c2a775f5a1faa0779aa69404e7633e883be27b60f71` |
| `lacre/dados/maquina-sem-falha.yaml` | de `1b680c4` · `docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md`: bloco yaml, sem o comentário inicial, sem a limitação sobre o andamento do contrato e sem uma citação a documento interno; valores iguais | `48af9e753a8af3e2e27dfab66f2cef710914f8584f4e5257833324978d25e500` |
| `lacre/dados/tabela-v1-resumo.csv` | de `1b680c4` · `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`: resumo, uma linha por linha | `9e1b3b448faab2df8985170598aae57d4e2d74a681ead904b2da44d871f071d2` |
| `lacre/dados/tabela-v1.json` | de `1b680c4` · `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`: YAML para JSON, sem a limitação que listava arquivos internos; todo o resto igual | `b0ba84997ccfdd30b0b1733d0aaf5b694972b5223e6f13fb7a42c173793f09b1` |
| `lacre/fontes/DU-DOMANSKI-PAYNE-2016.pdf` | https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=918162 | `061d080ed2b20a6dfffb532b6f9829efc7cf4f7d4cd1f27330473d11474bb297` |
| `lacre/fontes/HU-YUILL-2021.pdf` | https://www.osti.gov/servlets/purl/1977081 | `8c879ea71b619d235548d14d96c71ec5d7c1200810fe7110925e9c4cd0b83679` |
| `lacre/fontes/JCGM-100-2008.pdf` | https://www.bipm.org/documents/20126/2071204/JCGM_100_2008_E.pdf | `41bbf068fbc0d7986c98691b2d1af6680cb3044f6a1a89b3560933ed9ef9626c` |
| `lacre/fontes/NIST-IR-7350-2006.pdf` | https://nvlpubs.nist.gov/nistpubs/ir/2006/ir7350.pdf | `3449ad5d173057ad5592baffb2aa811ab1cb2eba7eeadfce2d49daa8606841a0` |
| `lacre/fontes/NIST-SP-1087-2008.pdf` | https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication1087.pdf | `7b44a4096a2a59e0930ef8be10236596b5625feb0d892302035f21659c9f1404` |
| `lacre/fontes/NIST-SP-811-2008.pdf` | https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication811e2008.pdf | `788dd8f0bcb0ec06e40c300690266742532a7e760a93be57764b77ed0ef3482f` |
| `lacre/regras/fontes/NIST-IR-7350-2006-observacao.yaml` | de `1b680c4` · `bcct/fontes/NIST-IR-7350-2006.yaml`: campo observacoes, sem a frase “Registrado como pendência da CAU-0001.” | `85c2b8cde62895555ecf989a87e6c6e28542b6a17a2c9640fd822069dc12d4cf` |

## Texto das páginas

Extraído dos PDFs com `pdftotext`. O hash é o da sequência dos hashes das páginas, em ordem.

| Pasta | Páginas | SHA-256 |
|---|---|---|
| `lacre/fontes/DU-DOMANSKI-PAYNE-2016/` | 33 | `cce7173c08e9916a8d2f3f9cdbfd5653dcddcbdc875ead36d4f9cc16aa9769c3` |
| `lacre/fontes/HU-YUILL-2021/` | 23 | `490bed86aba5e816ccad169be5252195dbd5deea80e6e18c85a964c87c3b6eee` |
| `lacre/fontes/NIST-IR-7350-2006/` | 138 | `e0e3fd464852427b15e1971508f7ca4f07d4e1db232e651b184067a09d4104c3` |
| `lacre/fontes/NIST-SP-1087-2008/` | 59 | `51b5d8cd2bf7ad3b377b7a7a710150e6990f75bd40d77da0f7a99dba822f6ef7` |
| `sessao/fontes/DU-DOMANSKI-PAYNE-2016/` | 4 | `91eecc8224cadf5c585353349befefe70411eb144747d8007cb2164c8a094701` |
| `sessao/fontes/HU-YUILL-2021/` | 4 | `b6e311580fc7810aeab0334ce99012047346275182fcbbacbb837e4cdb081a90` |
| `sessao/fontes/JCGM-100-2008/` | 134 | `e88ada4f957f0c473b3ecba9ccf8e30a39a23215a98afbe1282a419cac97bb1b` |
| `sessao/fontes/NIST-IR-7350-2006/` | 37 | `be3b0571e574ca37708158f9bab9d21d8478b10e142cd90c6e0bfd8d2b5ccfe9` |
| `sessao/fontes/NIST-SP-1087-2008/` | 39 | `3ec544f20c2d9cf09541a2d9d72b80041a06f149d6ee867c0e249a883240ee6d` |
| `sessao/fontes/NIST-SP-811-2008/` | 90 | `6479e57e548544a9b1f7a41469a77ce7582eb2f7f36daaf0badaf896e40978b6` |

## Referências internas que ficaram, e por quê

São as mesmas do [pacote 2](../F2-RB-3-v2/README.md), todas campos obrigatórios ou endereços de esquema. Nenhuma cita causa, ressalva ou achado do projeto.

## Fora do ZIP, só no repositório

| Pasta | Para quê |
|---|---|
| `tools/bcct/sessao-cega/f2-rb-3-v3/teste/` | Testes dos scripts e do recebimento |
| `tools/bcct/sessao-cega/f2-rb-3-v3/retorno/` | Inspeção e execução isolada do JavaScript devolvido, para a integradora |

## Como refazer

Com os seis PDFs numa pasta, com o nome da ficha:

```bash
python3 tools/bcct/sessao-cega/f2-rb-3-v3/montar.py --pdfs PASTA_DOS_PDFS --saida PASTA --commit 723cd559f99db85d1798252bed8610cd7c6a95f2
```

O hash do ZIP só coincide com a mesma versão do `pdftotext` e da `zlib`.
