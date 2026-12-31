# 37 — Ao vivo (manifold) no Vulkan

2026-12-28. O proprietário pediu para ligar o simulador Vulkan às leituras ao vivo do manifold, retomando o que estava adiado desde 2026-12-25. Respondeu "Quero implantar" à opção A abaixo, em branch e sem publicar.

## Abordagens

| Abordagem | Troca | Escolha |
|---|---|---|
| A. Na página: números do manifold em cima, desenho em Vulkan embaixo | Só telas; usa o quadro do APK 0.1.205 ([`36`](./36-VULKAN-NA-PAGINA.md)) | **esta** |
| B. Também em tela cheia, com os números sobre o desenho | Exige mudar a parte nativa e APK novo | depois, se o proprietário quiser |

Não depende dos motores científicos: SH, SC e o cenário já vêm da BCCT, que não mudou.

## Como funciona

- **Onde:** Consulta › Simulador › Ao vivo (manifold), com Vulkan escolhido em Ajustes. Com Canvas 2D escolhido, tudo fica como antes.
- **Máquinas com desenho** (`motivoSemDesenho`, em `aoVivoVulkan.ts`): perfis de câmara e refrigeração com VET e tanque de líquido, compressor alternativo e R134a, R404A, R448A, R449A ou R452A. Nas outras, Canvas 2D com o motivo escrito.
- **Números:** mudam a cada leitura. O desenho depende só do cenário e da máquina, então a cena só é montada e enviada quando um deles muda.
- **Troca de cenário** (`firmarCenario`): o desenho e o texto do cenário mudam quando as leituras passam 5 s sem voltar ao cenário mostrado. É escolha de tela, sem valor técnico. Alternar entre duas condições novas não prende o desenho na antiga; um buraco maior que 6 s recomeça a contagem. Trocar de máquina ou fluido entra na hora.
- **Queda do sinal:** o app percebe em 6 a 8 s (vigia que já existia). O desenho para, os números viram "sem leitura" e aparece a hora da última leitura, até o manifold voltar ou as tentativas acabarem.
- **Ilustrativo:** giro do compressor, bolhas e velocidade do fluido. O manifold não mede rotação nem vazão.

## Verificado

- `npm test`, `npm run build` e HTML offline.
- No navegador, com o manifold de teste e a parte nativa simulada: abrir em Vulkan, números a cada leitura sem reenviar a cena, troca após 5 s, queda e volta do sinal, ar-condicionado em Canvas 2D com o motivo, e Canvas 2D escolhido como antes.

## Não verificado (conferir no aparelho)

- Manifold real com o desenho em Vulkan ao mesmo tempo: fluidez, calor e bateria.
- Queda e volta do Bluetooth com o quadro aberto.
- Se 5 s é um tempo bom em campo.
