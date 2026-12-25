# Observatório · diferenças entre versões

> Gerado por `tools/bcct/observatorio.ts` (`npm run bcct:gerar`) a partir do registro científico (`bcct/`), do compilador e das tabelas dos documentos de governança. **Não editar à mão** (BCCT-10 §7.5). Data de referência: 2026-12-25.

Comparação entre instantâneos consecutivos do registro, dos documentos e dos testes (I-21; BCCT-10 §7.3, relatório 3). Os instantâneos antigos são medições gravadas em [`historico.json`](historico.json); o último é o registro atual.

- **J** (2026-12-09): Etapa J: esquemas JSON e validador do registro, sem entradas. Procedência: commit 0a85d93; registro sem compilador (contagem de arquivos); documentos do commit; testes medidos no worktree.
- **K** (2026-12-10): Etapa K: piloto com entradas reais e compilador. Procedência: commit 5ab7803; registro compilado pelo compilador do commit; documentos do commit; testes medidos no worktree.
- **K+** (2026-12-10): Etapa K+: consolidação depois da auditoria externa. Procedência: commit be76973; registro compilado pelo compilador do commit; documentos do commit; testes medidos no worktree.
- **K+ final** (2026-12-13): Complementação final da K+: domínios, procedência, identidade das grandezas. Procedência: commit 1530c7c; registro compilado pelo compilador do commit; documentos do commit; testes medidos no worktree.
- **L** (2026-12-17): Etapa L: correções AF, taxonomia no registro e Observatório. Procedência: commit dc8cc5e; instantâneo que o próprio gerador gravou em observatorio.json nesse commit, copiado em 2026-12-25 (RSV-0079); registro compilado e documentos lidos na geração; testes: medição de 2026-12-17 (docs/bcct/observatorio/medicao-testes.json).
- **R** (2026-12-25): Etapa R em andamento: branch de integração, com a main do app incorporada na Fase 0. Procedência: registro compilado e documentos lidos na geração; testes: medição de 2026-12-25 (docs/bcct/observatorio/medicao-testes.json).

## J → K

Entradas criadas (27): CAU-0001, CAU-0002, CAU-0003, CAU-0004, CAU-0005, CPT-0001, CST-0001, CV-0001, CV-0002, CV-0003, CV-0004, EQ-0001, EQ-0002, GRZ-0001, GRZ-0002, GRZ-0003, GRZ-0004, GRZ-0005, GRZ-0010, GRZ-0011, GRZ-0012, MOD-0001, OPO-0001, PRP-0001, RIN-0001, +15 fonte, +1 opo.

Entradas retiradas (0): —.

Nenhuma entrada mudou de estado.

Contagens dos documentos que mudaram:

- oportunidades: {"registrada":18} → {"analisada":1,"registrada":17}

Testes: total 903 → 950; bcct 65 → 112; arquivos 74 → 76.

## K → K+

Entradas criadas (0): —.

Entradas retiradas (0): —.

| Entrada | Eixo | Antes | Depois |
|---|---|---|---|
| MOD-0001 | uso | U1 | U0 |

As contagens dos documentos não mudaram.

Testes: total 950 → 1018; bcct 112 → 180; adversariais 0 → 68; arquivos 76 → 77.

## K+ → K+ final

Entradas criadas (0): —.

Entradas retiradas (0): —.

Nenhuma entrada mudou de estado.

As contagens dos documentos não mudaram.

Testes: total 1018 → 1063; bcct 180 → 225; adversariais 68 → 112; arquivos 77 → 78.

## K+ final → L

Entradas criadas (1): +58 tx.

Entradas retiradas (0): —.

Nenhuma entrada mudou de estado.

As contagens dos documentos não mudaram.

Testes: total 1063 → 1136; bcct 225 → 298; adversariais 112 → 132; arquivos 78 → 82.

## L → R

Entradas criadas (13): GRZ-0013, GRZ-0014, GRZ-0015, GRZ-0016, GRZ-0017, GRZ-0018, GRZ-0019, GRZ-0020, GRZ-0021, GRZ-0022, GRZ-0023, GRZ-0024, +10 fonte.

Entradas retiradas (0): —.

Nenhuma entrada mudou de estado.

Contagens dos documentos que mudaram:

- achados: 26 → 27

Testes: total 1136 → 1814; bcct 298 → 706; arquivos 82 → 116.

