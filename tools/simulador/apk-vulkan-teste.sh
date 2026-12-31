#!/usr/bin/env bash
# Monta o APK experimental "Refrigeração Vulkan" (instala ao lado do app principal e atualiza por cima de si).
# Uso: ANDROID_HOME=... VULKAN_TESTE_CHAVE_ARQUIVO=/fora/do/repo/chave.keystore VULKAN_TESTE_CHAVE_SENHA=... \
#      tools/simulador/apk-vulkan-teste.sh <parte, ex.: V0.2-Parte1> [opções extras do gradlew]
# A chave é sempre a mesma e fica com o proprietário: com outra, o Android recusa a atualização.
set -euo pipefail

parte="${1:?informe a parte, ex.: V0.2-Parte1}"
shift
: "${ANDROID_HOME:?defina ANDROID_HOME}"
: "${VULKAN_TESTE_CHAVE_ARQUIVO:?chave do app experimental (fora do repositório)}"
: "${VULKAN_TESTE_CHAVE_SENHA:?senha da chave}"
[ -f "$VULKAN_TESTE_CHAVE_ARQUIVO" ] || { echo "chave não encontrada: $VULKAN_TESTE_CHAVE_ARQUIVO"; exit 1; }
VULKAN_TESTE_CHAVE_ARQUIVO="$(realpath "$VULKAN_TESTE_CHAVE_ARQUIVO")"
export VULKAN_TESTE_CHAVE_ARQUIVO

raiz="$(cd "$(dirname "$0")/../.." && pwd)"
export APK_VULKAN_TESTE=true
# Sempre crescente (ano, mês, dia, hora UTC); o nome 0.2.N deixa o app reconhecer os recursos do APK.
export VERSAO_CODIGO="${VERSAO_CODIGO:-$(date -u +%y%m%d%H)}"
export VERSAO_NOME="0.2.${VERSAO_CODIGO}"

cd "$raiz"
npm run android
(cd android && LANG=C.UTF-8 ./gradlew "$@" assembleRelease)
mkdir -p dist-apk
saida="dist-apk/Refrigeração-Vulkan-${parte}-TESTE.apk"
cp android/app/build/outputs/apk/release/app-release.apk "$saida"
tools/simulador/auditar-apk.sh "$saida"
echo "$raiz/$saida (versionCode $VERSAO_CODIGO)"
