# Pacote 3.1 da sessão cega · F2-RB-3

**Situação:** montado. O Júlio autorizou **só a fase 1**, com o modelo `claude-opus-5-6` e esforço máximo `high`. A fase 2 da sessão não está liberada. A sessão não foi iniciada, e a tabela da PQ-03 não foi editada.

É um ajuste só operacional do [pacote 3](../F2-RB-3-v3/README.md), que continua guardado sem mudança.

| Item | Valor |
|---|---|
| Arquivo | `F2-RB-3-sessao-cega-v3.1.zip`, 10.743.922 bytes |
| SHA-256 do ZIP | `b700f069539cd7579376e233e067bc2fff3bcc2fcac68cb3949bf0bb647a104f` |
| SHA-256 do `MANIFESTO.json` | `d95c67fb6e52409f367fe35416de8f8fad81e58e024d633f8b275414d94596eb` |
| Base | ZIP do pacote 3, `2a57406e5beea9c30de53b225231993ba05eb9656cf15fa7b094951c436fb80d` |
| Commit dos arquivos trocados | `a6419c9fef365aff582c50ec50bcff0eeb3a4cfb` |
| Arquivos | 602, mais o manifesto: 4 trocados e 598 iguais aos do pacote 3 |

## Arquivos trocados

| Arquivo | SHA-256 no pacote 3 | SHA-256 no pacote 3.1 |
|---|---|---|
| `LEIA-ME.md` | `40811f909059162407833abbb55e91211c9ce4a9dd8b752b9f98b582ea8ba82e` | `a2ad157122c6a4911372bead0277cb3c1059e6665d59e28bc0a77e5e3ec99fa5` |
| `comum.ps1` | `c7d99df17ecfbd2d05648240b7a21a254701ae6ba8ade7bcc2202458716eec86` | `8cc26772ab571185039d21fdd54daff5d441ee6c8960e8e0cb0b5f7c34ca6def` |
| `devolver.ps1` | `ce3ad1b6af0f67986a642fce8af210af7db51c9d3c6da68680709ba5fa4bed00` | `efcec1729e8cbe0269a421565770560af5e92e1060754fcbe41e88f81dc06dd7` |
| `iniciar.ps1` | `8125be38f7da02fd3b7bd745c69b551101b1769135483d0945db38460806f1b4` | `e78f4cb4123df307b6674e13b73cd8173625c6e8a9bd30d4fc1e89347ecc5276` |

O `MANIFESTO.json` também muda, por listar os novos hashes. Ficam iguais, byte a byte, os 331 arquivos da fase 1, os 266 do lacre e o `preteste.ps1` (`43621bd104e4b61b2fbe455dbf582d7c8c3499d99396d0849d7b9db90fcdaf69`). Lista completa em [`MANIFESTO.json`](MANIFESTO.json). O ZIP não está no repositório, que é público: leva o PDF de artigo de editora.

## Como foi gerado

O [`derivar.py`](../../../../../tools/bcct/sessao-cega/f2-rb-3-v3.1/derivar.py) confere o hash do ZIP do pacote 3 e o de cada arquivo dele, troca os quatro arquivos e repete a busca por vazamento no conjunto final. Nada do conteúdo científico é montado de novo. Duas execuções deram o mesmo hash.

```bash
python3 tools/bcct/sessao-cega/f2-rb-3-v3.1/derivar.py --base F2-RB-3-sessao-cega-v3.zip --saida PASTA --commit a6419c9fef365aff582c50ec50bcff0eeb3a4cfb
```

O que mudou, os testes e os limites estão no [relatório](RELATORIO.md).
