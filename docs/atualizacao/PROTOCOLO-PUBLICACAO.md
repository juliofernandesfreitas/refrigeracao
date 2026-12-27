# Protocolo de publicação e atualização

Escopo: app Android de campo e distribuição OTA. Não altera BCCT, simulador nem relógio. A publicação depende de autorização expressa do proprietário.

## Barreiras obrigatórias antes da publicação

1. Identificar commit, canal, versão Android (versionCode, versionName) e identidade do bundle web; não deduzir a versão executada do histórico.
2. Rodar npm test, npm run build, testes Android aplicáveis e conferir APK real: pacote, versão, assinatura e SHA-256.
3. Distinguir atualização exclusivamente web de mudança nativa (incluindo dependências de plugins e ferramentas de compilação). Bloquear OTA quando incompatível ou impossível confirmar.
4. Conferir que os artefatos e metadados remotos apontam para o mesmo release compatível; não anunciar um APK antes da existência e verificação do artefato. Não ignorar falha do canal oficial.
5. Testar instalação sobre versão anterior, preservação dos dados, execução pós-instalação, falha de rede e instalação cancelada. Testar ao menos uma novidade visível da entrega.
6. Registrar resultados e limitações. Sem teste no S25 Ultra, registrar explicitamente como não verificado. Não declarar problema resolvido apenas por CI verde.
7. Só registrar o número definitivo em novidades.ts depois de identificada a montagem autorizada; não inventar o próximo número.

## Auditoria inicial de 26/12/2026

Base: d5bb16b7a7607f1cc494c0d183f0c24202786a6a. Release apk-200 e manifesto OTA existem; não se verificou instalação no celular. O relatório anterior está em docs/simulador-vulkan/33-RELATORIO-ATUALIZACAO-E-ABERTURA.md.

Nesta primeira correção, a decisão OTA consulta a identidade do APK físico e bloqueia download/troca quando incompatível ou desconhecida, inclusive se a versão web já corresponde ao remoto. O APK anterior ao atualizador deve ser atualizado manualmente. O histórico não é alterado nesta branch até a versão ser definida.

Pendências: sincronização transacional dos canais e identidade exata da Release que corresponde ao manifesto, política para checksum ausente e confirmação pós-instalação; validar todo o fluxo em emulador e no S25 Ultra. A barreira de publicação acima ainda não está integralmente automatizada. Nenhuma publicação de APK é autorizada por este documento.

Validação inicial: 8 cenários da função de decisão executados via Node com remoção de tipos TypeScript. A suíte Vitest completa e build não foram executados neste ambiente (checkout remoto indisponível por erro de certificado). Não substituir esses controles pelo teste isolado.
