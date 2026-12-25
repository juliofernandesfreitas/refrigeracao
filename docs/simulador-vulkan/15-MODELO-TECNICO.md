# 15 — Modelo técnico compartilhado (V0.2 2B.1)

Descreve **o que existe** no circuito, **como se liga** e **o estado** de cada parte, sem ciência, movimento ou desenho. É a base que o 2D em Vulkan e o futuro 3D vão ler. Decisão em ADR-019 ([`05`](./05-DECISOES-TECNICAS.md)).

Código: [`src/modelo-tecnico/`](../../src/modelo-tecnico/). Contrato oficial, independente de linguagem: [`modelo-tecnico.schema.json`](../../src/modelo-tecnico/modelo-tecnico.schema.json). **Ainda não é usado pelo app** (nenhuma tela mudou).

## 1. Onde fica cada responsabilidade

| Responsabilidade | Onde | Pode depender de |
|---|---|---|
| Ciência (BCCT) | `src/core/`, `src/data/` | — |
| Estado do circuito (cenário e leituras) | `src/core/simulador/` | ciência |
| **Modelo técnico e estado técnico** | `src/modelo-tecnico/` | só os **tipos** do estado do circuito (conferido por teste) |
| Mecanismos (movimento) | `src/mecanismos/` (2B.2, [`16`](./16-CENA-VULKAN.md)) | modelo técnico |
| Renderização | `src/ui/simulador/`, `native/` | os de cima |

## 2. Duas saídas

| Função | Entra | Sai | Muda com o cenário |
|---|---|---|---|
| `montarModeloTecnico(estado, acessorios, opcoes?)` | montagem e acessórios | peças, portas, ligações, percursos, pontos de medição | não |
| `montarEstadoTecnico(modelo, estado)` | modelo e estado do circuito | alerta, geada, padrão de fluxo e grandezas por identificador | sim |

`validarModelo(modelo)` devolve a lista de incoerências que o esquema não alcança (porta inexistente, meio trocado, ramal que não volta ao compressor, identificador repetido).

## 3. Identificadores

- Minúsculas sem acento; o **ponto é hierarquia** (`compressor.motor.rotor` pertence a `compressor.motor`); o `_` separa palavras; o número final indica instância (`circuito_2`).
- Ligação: `peça:porta>peça:porta`, ex.: `compressor:descarga>condensador:entrada`. Na sucção ou na descarga, um acessório a mais muda os extremos e, portanto, o identificador daquele trecho; a **linha** (`linha_succao`, etc.) continua a mesma.
- Linhas: `linha_descarga`, `linha_liquido`, `linha_bifasica`, `linha_succao`.
- Medição: `medicao.sc`, `medicao.sh`, `medicao.dt_filtro`, `medicao.pressao_alta`, `medicao.pressao_baixa`.
- **Identificador publicado não se renomeia.** Peça nova é mudança compatível; renomear ou remover sobe `VERSAO_MODELO`. Um teste congela os da câmara de resfriados.
- O que se toca no Canvas é convertido em [`alvosDoModelo.ts`](../../src/ui/simulador/canvas/alvosDoModelo.ts); um alvo novo sem identificador não passa no `tsc`.
- A ordem das listas não tem significado, salvo a das ligações de um percurso.

## 4. Ramificações, equalização e óleo

- Cada trocador tem `entrada` e `saida` próprias, ligadas por dentro aos circuitos. Com `opcoes.circuitos` maior que 1, entram `distribuidor` e `coletor` **sem mudar as ligações de fora**. O padrão é 1, que é o que o simulador mostra.
- Equalização **externa**: `juncao_equalizador` na sucção e tubo de `tomada_pressao` até `expansao:equalizacao`. **Interna**: passagem `saida → equalizacao` dentro da válvula.
- Bulbo: `capilar_sensor`, meio `fluido_do_bulbo`. Sensor S2 da VEE: meio `sinal_eletrico`. Os dois ficam `apoiadaEm` um trecho da sucção.
- Percursos: `refrigerante.principal`; `oleo.arraste` (as mesmas ligações: o óleo segue com o refrigerante); `oleo.retorno` (só com separador, do separador a `compressor:retorno_oleo`).

## 5. Fidelidade e origem dos dados

São coisas separadas.

| Nível de fidelidade | O que afirma | Exigido pelo esquema |
|---|---|---|
| `ilustrativo` | o fenômeno existe e onde | — |
| `cinematico` | o movimento obedece à geometria declarada | — |
| `fisico_simplificado` | segue equação com fonte e hipóteses | `fonte` e `hipoteses` |
| `quantitativo_validado` | conferido contra referência, com erro conhecido | `fonte` e `validacao {referencia, erro}` |

**Na 2B.1 tudo é `ilustrativo`.** Nada no simulador é quantitativamente validado.

| Origem de uma grandeza | Significado |
|---|---|
| `medido` | leitura informada pelo usuário ou pelo aparelho |
| `tabela_bcct` | consulta às tabelas da BCCT |
| `calculado_bcct` | conta da BCCT sobre leituras e tabelas (SH, SC, ΔT, CTOA) |
| `suposto` | valor de cenário ou de desenho, sem fonte; nenhuma grandeza usa hoje |

O modelo **copia** esses números do estado do circuito; não recalcula nada. No modo de cenário, sem leituras, a lista é vazia.

## 6. Limites conhecidos

- As sub-peças de cada compressor seguem o desenho atual e o texto do catálogo, **não** documentação de fabricante: nomes a confirmar.
- Fora do modelo por ora (entram como peças novas): ventiladores, aletas, bandeja, válvulas de serviço e o caminho interno de lubrificação do compressor.
- Padrão de fluxo vale para o trocador inteiro; as zonas por posição ficam para a 2B.6 e a 2B.7.
- Ligações mecânicas e movimentos não fazem parte deste modelo.
- A integração com C++ ainda não foi feita: o esquema é o contrato, mas nenhum leitor nativo existe.
