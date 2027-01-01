# F2-RB-3 · Ajustes da tabela de sentidos

**Para:** sessão separada do Claude Code, cega. **De:** integração. **Base:** a entrega do Antigravity, `1b680c4` (PR #175), ainda não integrada.

> **Quem executa (decisão do Júlio, 2026-12-31).** O Antigravity não foi incumbido desta tarefa; a versão anterior deste arquivo dizia o contrário, por erro da integração. Executa uma sessão do Claude Code **sem o histórico da sessão integradora e sem acesso ao diagnóstico do app**. A integradora leu o diagnóstico e não edita a tabela.
>
> **Condição para começar.** O isolamento é técnico, e não só uma instrução: a sessão não pode ter o repositório, terminal, internet, GitHub nem outras conversas. Recebe um pacote com a tabela v1, esta tarefa, o esquema e as regras do contrato C3 e o texto das fontes. O pacote é montado por script e registrado com hash. Sem isso garantido, a tabela não é editada. Pacote e manifesto em [`pacotes/F2-RB-3-v3.1`](../pacotes/F2-RB-3-v3.1/README.md). Autorizada só a fase 1, desde 2027-01-01. A sessão **não recebe este arquivo**, que aponta linhas e origens: recebe a [fase 1](../../../../tools/bcct/sessao-cega/f2-rb-3-v3/TAREFA-1.md) e a [fase 2](../../../../tools/bcct/sessao-cega/f2-rb-3-v3/TAREFA-2.md).

## O que foi conferido

- **192 de 192** magnitudes da VET refeitas a partir do PDF do NISTIR 7350: valor, sinal e página conferem.
- **22 de 22** valores da máquina sem falha conferem com a p. 94, e as conversões com o NIST SP 811.
- Os hashes dos PDFs das sete fontes novas e do JCGM 101 conferem. Trechos lidos: SP 1087 (Tabelas 5.1, 5.2 e 5.8), Du et al. (pp. 11 a 16 e 23 a 25) e Hu e Yuill (§3.6). Nas fontes do item 8, só foi conferido que os temas citados estão no texto.
- Os 14 `it.fails` novos falham pelo motivo declarado. São defeitos da R-A, que os corrige.
- Só há arquivos da R-B no PR. As duas falhas da suíte são as previstas para a integração.

Quem conferiu foi outra IA: não é validação científica nem muda R0.

## O que corrigir na tabela

| Nº | Problema | Evidência | O que se pede |
|---|---|---|---|
| T1 | “Aumenta” ou “diminui” sem limite que separe efeito de ruído, em pressão de sucção, pressão de descarga, queda de pressão na linha de líquido e potência do compressor (48 linhas) | A Tabela 3.1 do NISTIR 7350 não dá incerteza para essas grandezas. Exemplos: potência −1,6 W em 1757,7 W; sucção +758 Pa em 1 077 788 Pa. Na mesma falha, a temperatura de evaporação está como `sem-mudanca` | Dar sentido só quando a variação passar de um limite com fonte. Ver “Como tratar” |
| T2 | “Não foi encontrada inversão de sentido” onde há, no próprio NISTIR 7350, Condição #05: 17 linhas, todas dessas quatro grandezas | Sobrecarga, p. 149: sucção +758 Pa a 20 % e −1172 Pa a 30 %. Obstrução do condensador, p. 114: linha de líquido −7998 Pa a 35 % e +15 031 Pa a 50 % | Refazer a busca de evidência contrária também dentro da fonte principal, em todas as severidades, e corrigir a nota |
| T3 | Três linhas de orifício fixo atribuídas a sistemas em que a falha não foi ensaiada: restrição (superaquecimento e subresfriamento) e vazamento do compressor (superaquecimento) | Du et al., Tabela 2, p. 23: os sistemas III a V não têm ensaio de CVL nem de LL. A Tabela 4 (Du) e a 5.1(a) (SP 1087) repetem a mesma origem, Breuker e Braun (1998) | Corrigir `equipamento` e `fluido` (não supor R-410A) e dizer que as duas citações são uma só origem, secundária. Hu e Yuill ensaiaram LL em orifício fixo: se sustentar o sentido, citar |
| T4 | Severidades deixadas de fora sem dizer | A Condição #05 tem 28 ensaios com falha; a tabela usa 12. Falta, por exemplo, o vazamento de 38,2 % (p. 106) e todos os níveis baixos | Incluir os 16 ou declarar em `limitacoes` o critério de escolha. Os níveis baixos importam: é neles que o sentido some ou muda |
| T5 | Critério de limite desigual | Em DTD e CTOA a incerteza das duas parcelas foi combinada; em capacidade, vazão e COP foi usada a de uma medição só, embora a variação seja a diferença entre dois ensaios | Usar um critério só, ou justificar a diferença |

As 17 linhas de T2 (falha, indicador, severidade):

- sobrecarga: sucção a 20 % e a 30 %;
- vazão de ar no condensador: sucção e linha de líquido, a 35 % e a 50 %;
- vazão de ar no evaporador: descarga e potência, a 20,7 % e a 30,8 %;
- restrição: sucção, descarga e potência, a 20,2 % e a 31,9 %;
- não condensáveis: linha de líquido a 20 %.

Várias dessas inversões são tão pequenas que devem ser ruído. É o mesmo problema de T1.

## Como tratar T1

A 0.3 não tem como dizer “medido, mas a fonte não dá limite de ruído”; vai para a 0.4. Até lá, por ordem de preferência:

1. limite publicado para a grandeza, com fonte e página;
2. para as pressões, o limite da temperatura de saturação (SP 1087, Tabela 5.8) convertido para pressão, com a conta e a fonte da conversão escritas;
3. sem limite: retirar o sentido e a magnitude (`sem-evidencia`, com a nota).

Não use porcentagem escolhida por conveniência.

## Observação, sem pedido

Na p. 157, o ensaio de não condensáveis a 10 % está rotulado como Condição #08, mas as temperaturas impressas (79,5 °F interna, 81,8 °F externa) são as da #05. Se incluir esse nível, registre a dúvida.

## Dois cuidados (acrescentados em 2026-12-31)

- **Não mude o texto de `condicoes.extras`** nas linhas da VET: o gerador ainda compara a redação, e qualquer diferença em relação ao documento da máquina sem falha descarta os casos (achado I4-3).
- Na revisão, item 3, corrija o resultado de `propagarGUM` no exemplo 9.3 do JCGM 101: é 0,0539 mg (Tabela 6, GUF1), como no seu teste, e não 0,075 mg.

Os 14 achados no código da R-A esperam [decisão do Júlio](../revisoes/F2-achados-na-r-a-para-decisao.md). Não altere os `it.fails` agora.

## Entrega

A sessão cega devolve os arquivos; a integradora os publica sem mudar o conteúdo, com o registro da sessão, e devolve os erros do validador para a própria sessão corrigir.


- Tabela na **versão 2**, em arquivo novo, com `substitui` apontando a v1. A v1 não é apagada.
- Uma seção “Ajustes F2-RB-3” na revisão `F2-fila-por-r-b.md`, com o resultado de cada T.
- Push em `bcct/r-b-oraculos`, no mesmo PR #175.
- O campo `autor` da v2 declara a ferramenta real e a sessão cega.
- Continuam valendo os limites da [F2-RB-2](F2-rb-2-fila-acumulada.md), inclusive **não consultar o diagnóstico do app** até esta entrega.
