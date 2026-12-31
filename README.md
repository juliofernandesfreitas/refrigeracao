# Refrigeração

App de campo para diagnóstico de sistemas de refrigeração e ar-condicionado, feito para rodar no celular Android, inclusive sem internet (app web instalável).

## Versão 0.1: diagnóstico

- **Diagnóstico:** superaquecimento (total, do evaporador e da linha), sub-resfriamento, CTOA, approach, DTD, queda de temperatura do ar, superaquecimento de descarga e corrente. Classifica cada leitura pela faixa do tipo de sistema e aponta até três causas prováveis pela matriz de falhas, com o que conferir em cada uma.
- **Modos do diagnóstico:** Instrumentação (só medir), diagnóstico manual (roda ao tocar em Diagnosticar) e automático (padrão). Fora do automático o motor de hipóteses nem roda; medições, Bluetooth, gravação e alarmes não mudam. Ver [docs/modos-do-diagnostico.md](docs/modos-do-diagnostico.md).
- **Alicate (Aparelhos › Alicate):** leitura ao vivo do OWON CMS061 pelo Bluetooth, com as sete teclas do iMeter e a corrente AC no Diagnóstico. Protocolo em `src/bluetooth/cms061.ts`; projeto em `docs/superpowers/specs/2026-12-24-alicate-cms061-design.md`.
- **Tabela P×T:** conversão pressão ↔ temperatura para 26 fluidos, com bolha e orvalho nas misturas e correção de altitude.
- **Pressão estática:** teste de não condensáveis.
- **Equalizar:** casamento entre compressor, condensador, evaporador e expansão (ficha dentro de Diagnóstico). Usa as leituras do Diagnóstico mais o ar de retorno e o do condensador, e, se informadas, as capacidades de catálogo. Aponta evaporador pequeno ou grande, condensador com rejeição insuficiente ou excessiva, expansão subalimentada ou inundada, razão de compressão e envelope do compressor, com os ajustes sugeridos. Regras em `src/core/equalizacao.ts`; limiares a confirmar em `LIMITES`.
- **Faixas:** todas as faixas de referência podem ser editadas no celular.
- **Controladores (Consulta):** funções, faixas, padrões de fábrica e ligação dos bornes por marca e modelo. Um JSON por modelo em `assets/controladores/<marca>/<modelo>.json`, conferido por `assets/controladores/controlador.schema.json` e por `validarControlador()` (`src/core/controladores/catalogo.ts`) nos testes. Para incluir um modelo, basta criar o arquivo. Os modelos marcados `"status": "a_conferir"` mostram um aviso no app até serem conferidos com o manual (aí passam a `"conferido"`, com `versaoManual`). As variantes TC-900E Log/2HP/EL Power e MT-512E Log/Faston/MT-512G foram cadastradas sem o manual próprio, como cópia do modelo-base da família (TC-900E Power e MT-512E 2HP).
- **Gerador de Parâmetros (Controladores › Gerar):** texto livre em português e/ou atalhos de aplicação → tabela de parâmetros nos códigos exatos do modelo, como checklist, com justificativa e origem de cada valor (informado, calculado ou assumido). Sem internet e sem IA: intérprete por regras (`src/core/controladores/gerador/interpretar.ts`), regras de engenharia (`regras.ts`, perfis e `LIMITES`) e mapeamento pelo `papel` de cada parâmetro no JSON do modelo (`mapear.ts`), que arredonda no passo e nunca sai da faixa da ficha. Os presets ficam no celular (`src/ui/presets.ts`), ligados à ficha do equipamento, e entram na cópia de dados.

A base técnica é a especificação aprovada pelo Júlio, apoiada no material "Termodinâmica e Diagnóstico em Refrigeração".

## Base científica

O conhecimento técnico do app é organizado na **Base de Conhecimento Científico e Técnico (BCCT)**, em [`docs/bcct/`](docs/bcct/README.md): diretriz (versões 1 e 2, e a aprovação da segunda revisão), auditoria, taxonomia científica (58 disciplinas, sem limite), estados do conhecimento, planos de pesquisa (Programa A e Programa B), arquitetura e o relatório da segunda revisão. Nesta etapa, a BCCT está em revisão científica e arquitetural, com a Fase 1 de execução autorizada (registro científico, piloto, taxonomia e bancada de validação, uma etapa por vez): nenhuma funcionalidade nova e nenhuma mudança de cálculo. O registro legível por máquina fica em [`bcct/`](bcct/README.md), com as primeiras entradas reais (piloto da etapa K, nenhuma autorizada para uso operacional) e um compilador que confere o registro inteiro e roda os casos de verificação e validação, reforçado na etapa K+ e na complementação final dela com testes adversariais. As fichas de teoria e as regras em uso estão em [`docs/teoria/`](docs/teoria/README.md). Orientação permanente para quem trabalha no repositório: [`CLAUDE.md`](CLAUDE.md).

## Como funciona por dentro

- `tools/gerar_tabelas.py` gera `src/data/saturacao.json` com o CoolProp (pressão absoluta em kPa de −50 a 70 °C, bolha e orvalho). Rodar com `npm run tabelas` (precisa de `pip install CoolProp`).
- `src/core/` tem os cálculos, sem interface: `saturacao.ts`, `unidades.ts`, `perfis.ts` e `diagnostico.ts`.
- `src/ui/` tem as telas (Preact).
- `tests/` confere as tabelas contra a tabela do material de referência (diferença menor que 0,35 K) e os cenários de falha.

## Histórico de atualizações

Em cada publicação do aplicativo no GitHub, registre a versão do APK, a data e o que mudou em português. Inclua a nota no mesmo pull request da alteração, em `src/ui/novidades.ts`, para que ela apareça em **Mais › Histórico de versões**. Use o mesmo resumo na descrição da publicação no GitHub e confira o número da montagem em APK Android.

## Comandos

```bash
npm install
npm test          # testes
npm run dev       # servidor local
npm run build     # gera dist/ para publicar
```

## Fora desta versão

R-438A (o CoolProp não tem o par binário R-32/isopentano), CO₂ transcrítico, carga térmica (etapas 2 e 3).
