# PET-AD-004 · umidade da adega, Câmara fria 3D e exportação de PDF

Autorizado pela Coordenação Geral sobre a versão 0.1.232. Publicação única, só com autorização.

## Feito

1. **Balanço de umidade** por dia, sem folga de segurança, com SHR ou capacidades informadas e estimativas típicas identificadas. Fórmulas em `docs/teoria/carga-termica/03-adegas-selecao-equipamentos.md`, §1.2. A carga térmica não mudou.
2. **Câmara fria 3D** fora da tabela de altitude: consultar o fabricante (`docs/camara-fria-3d.md`).
3. **PDF:** dois consumidores do gerador (`src/core/diagramas/exportar.ts`, sem mudança neste pacote): relatório da adega e diagramas elétricos.

## Auditoria dos PDFs (no Chromium, com o código do app)

- 222 diagramas (15 controladores, todas as tensões, potências e montagens) e 3 relatórios: `pypdf` estrito, `pdfinfo` e `pdftoppm` sem erro; folhas A4, imagem dentro da margem e sem distorção.
- Diagramas: 1 folha cada, pelo menos 421 dpi. **Legibilidade no papel:** a folha reduz o desenho (1600 px de largura) para 0,34 pt por px, e os rótulos de 11 px saem com 3,8 pt. Legíveis com zoom, pequenos impressos em A4. Já era assim antes; não alterado.

## Verificação científica independente

`verificar_umidade.py` refaz os valores do app com PsychroLib e CoolProp e confere unidades (Pint) e identidades do SHR (SymPy). **Ainda não rodado:** as bibliotecas estão só na estação de engenharia, e o acesso a ela foi bloqueado na sessão em que o script foi escrito.

## Limites e pendências

- O balanço não conta paredes, piso, barricas, drenos nem umidificador (P6).
- Na Câmara fria 3D, as cidades atuais não chegam a 2.134 m: o caso foi testado na conta e na tela com a altitude trocada só no teste.
- Não testado em celular real.
