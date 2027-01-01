# PET-AD-004 · umidade da adega, Câmara fria 3D e exportação de PDF

Autorizado pela Coordenação Geral sobre a versão 0.1.232. Publicação única, só com autorização.

A publicação deste pacote será a 0.1.234: a 0.1.233 saiu com o relatório de visita.

## Feito

1. **Balanço de umidade** por dia, sem folga de segurança, com SHR ou capacidades informadas e estimativas típicas identificadas. Fórmulas em `docs/teoria/carga-termica/03-adegas-selecao-equipamentos.md`, §1.2. A carga térmica não mudou.
2. **Câmara fria 3D** fora da tabela de altitude: consultar o fabricante (`docs/camara-fria-3d.md`).
3. **PDF:** três consumidores do gerador (`src/core/diagramas/exportar.ts`, sem mudança neste pacote): relatório da adega, diagramas elétricos e relatório técnico de visita (entrou na `main` com o PR 220, durante este pacote).

## Auditoria dos PDFs (no Chromium, com o código do app)

- 222 diagramas (15 controladores, todas as tensões, potências e montagens) e 3 relatórios: `pypdf` estrito, `pdfinfo` e `pdftoppm` sem erro; folhas A4, imagem dentro da margem e sem distorção.
- Relatório de visita: 12 variações (modelos A e C, três marcas d'água, texto curto e longo), 48 folhas A4, sem erro de leitura, margem ou proporção. Com texto longo, passa para mais folhas.
- Diagramas: 1 folha cada, pelo menos 421 dpi. **Legibilidade no papel:** a folha reduz o desenho (1600 px de largura) para 0,34 pt por px, e os rótulos de 11 px saem com 3,8 pt. Legíveis com zoom, pequenos impressos em A4. Já era assim antes; não alterado.

## Verificação científica independente

`verificar_umidade.py` rodou na estação de engenharia em 2027-01-01 (Python 3.14, sem instalar nada): **tudo dentro da tolerância**, em 4 casos (padrão, sala úmida, sala seca e 1.061 m).

| Conferência | Maior diferença | Tolerância |
|---|---|---|
| Umidade absoluta, app × PsychroLib | 0,000% | 1% |
| Umidade absoluta, app × CoolProp | 0,465% | 1% |
| Volume específico, app × PsychroLib e CoolProp | 0,043% | 0,5% |
| Água do ar por dia, app × PsychroLib | 0,000% | 2% |
| Água do ar por dia, app × CoolProp | 0,525% | 2% |
| Água das pessoas e água tirada (Pint) | 0,000% | 1e-9 |
| Identidades do SHR (SymPy) | exatas | exatas |

- A coincidência com a PsychroLib é esperada, porque app e biblioteca seguem a formulação ASHRAE. A comparação mais independente é a com a CoolProp.
- `h_fg` de 2450 kJ/kg contra a água saturada (CoolProp, só informativo): +1,59% a 5 °C, +0,82% a 13 °C e -0,34% a 25 °C.
- **Não coberto:** a vazão de ar que entra, o calor das pessoas e o calor sensível do dia são dados de entrada tirados do app; o script não os recalcula.

## Limites e pendências

- O balanço não conta paredes, piso, barricas, drenos nem umidificador (P6).
- Na Câmara fria 3D, as cidades atuais não chegam a 2.134 m: o caso foi testado na conta e na tela com a altitude trocada só no teste.
- Não testado em celular real.
